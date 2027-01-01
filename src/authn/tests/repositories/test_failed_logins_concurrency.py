from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

from django.test import TestCase

from authn.repositories.facades import SecurityRepository
from core.dynamodb.runtime.client import get_table
from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin


class _SynchronizedTable:
    def __init__(self, barrier, synchronize_puts=False, synchronize_locks=False):
        self.table = get_table("auth_security")
        self.barrier = barrier
        self.synchronize_puts = synchronize_puts
        self.synchronize_locks = synchronize_locks

    def __getattr__(self, name):
        return getattr(self.table, name)

    def put_item(self, **kwargs):
        if self.synchronize_puts:
            self.barrier.wait(timeout=10)
        return self.table.put_item(**kwargs)

    def update_item(self, **kwargs):
        is_lock_update = kwargs.get("UpdateExpression") == "SET locked_until = :lu"
        if self.synchronize_locks and is_lock_update:
            self.barrier.wait(timeout=10)
        return self.table.update_item(**kwargs)


class FailedLoginConcurrencyTests(DynamoDBCleanupMixin, TestCase):
    def _run_concurrent_increments(self, attempts):
        with ThreadPoolExecutor(max_workers=attempts) as executor:
            futures = [
                executor.submit(SecurityRepository.increment_failed_attempt, "alice")
                for _ in range(attempts)
            ]
            return [future.result(timeout=15) for future in futures]

    def test_concurrent_first_attempts_preserve_every_increment(self):
        attempts = 2
        table = _SynchronizedTable(Barrier(attempts), synchronize_puts=True)

        with patch(
            "authn.repositories.security.failed_logins._table", return_value=table
        ):
            items = self._run_concurrent_increments(attempts)

        stored = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(int(stored["attempt_count"]), attempts)
        self.assertEqual(
            sorted(int(item["attempt_count"]) for item in items), [1, attempts]
        )

    def test_concurrent_threshold_increments_do_not_overwrite_lock(self):
        for _ in range(4):
            SecurityRepository.increment_failed_attempt("alice")
        attempts = 4
        table = _SynchronizedTable(Barrier(attempts), synchronize_locks=True)

        with patch(
            "authn.repositories.security.failed_logins._table", return_value=table
        ):
            items = self._run_concurrent_increments(attempts)

        stored = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(int(stored["attempt_count"]), 4 + attempts)
        self.assertIsNotNone(stored["locked_until"])
        self.assertEqual(
            {item.get("locked_until") for item in items}, {stored["locked_until"]}
        )
