from datetime import timedelta

from django.test import TestCase


from authn.repositories.facades import SecurityRepository

from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin


class FailedLoginAttemptTests(DynamoDBCleanupMixin, TestCase):
    def test_get_failed_attempt_returns_none_when_missing(self):
        self.assertIsNone(SecurityRepository.get_failed_attempt("nobody"))

    def test_increment_creates_new_record_on_first_attempt(self):
        item = SecurityRepository.increment_failed_attempt(
            "alice", ip_address="10.0.0.1"
        )
        self.assertEqual(int(item["attempt_count"]), 1)
        self.assertEqual(item["username"], "alice")
        self.assertEqual(item["ip_address"], "10.0.0.1")
        self.assertNotIn("locked_until", item)

    def test_increment_increments_existing_record(self):
        SecurityRepository.increment_failed_attempt("alice")
        SecurityRepository.increment_failed_attempt("alice")
        item = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(int(item["attempt_count"]), 2)

    def test_increment_locks_account_at_threshold(self):
        """Default max_attempts is 5. The 5th call should set locked_until."""
        for _ in range(4):
            SecurityRepository.increment_failed_attempt("alice")
        self.assertIsNone(
            SecurityRepository.get_failed_attempt("alice").get("locked_until")
        )

        SecurityRepository.increment_failed_attempt("alice")
        item = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(int(item["attempt_count"]), 5)
        self.assertIsNotNone(item.get("locked_until"))

    def test_increment_respects_custom_threshold(self):
        item = SecurityRepository.increment_failed_attempt(
            "alice", max_attempts=1, lockout_duration=timedelta(minutes=5)
        )
        self.assertIsNotNone(item.get("locked_until"))

    def test_increment_does_not_relock_already_locked_account(self):
        """Once locked, subsequent increments don't bump locked_until forward."""
        for _ in range(5):
            SecurityRepository.increment_failed_attempt("alice")
        original_locked_until = SecurityRepository.get_failed_attempt("alice")[
            "locked_until"
        ]

        SecurityRepository.increment_failed_attempt("alice")
        item = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(item["locked_until"], original_locked_until)

    def test_reset_failed_attempts_zeroes_counter(self):
        SecurityRepository.increment_failed_attempt("alice")
        SecurityRepository.increment_failed_attempt("alice")
        SecurityRepository.reset_failed_attempts("alice", ip_address="10.0.0.2")
        item = SecurityRepository.get_failed_attempt("alice")
        self.assertEqual(int(item["attempt_count"]), 0)
        self.assertEqual(item["ip_address"], "10.0.0.2")

    def test_is_account_locked_false_when_no_record(self):
        self.assertFalse(SecurityRepository.is_account_locked("ghost"))

    def test_is_account_locked_false_when_no_locked_until(self):
        SecurityRepository.increment_failed_attempt("alice")
        self.assertFalse(SecurityRepository.is_account_locked("alice"))

    def test_is_account_locked_true_when_locked_until_in_future(self):
        for _ in range(5):
            SecurityRepository.increment_failed_attempt("alice")
        self.assertTrue(SecurityRepository.is_account_locked("alice"))

    def test_is_account_locked_false_when_locked_until_in_past(self):
        """After the lockout duration passes, the account is no longer locked."""
        SecurityRepository.increment_failed_attempt(
            "alice", max_attempts=1, lockout_duration=timedelta(seconds=-10)
        )
        self.assertFalse(SecurityRepository.is_account_locked("alice"))


class LoginAuditLogTests(DynamoDBCleanupMixin, TestCase):
    def test_create_audit_log_writes_minimal_entry(self):
        item = SecurityRepository.create_audit_log(username="alice", success=True)
        self.assertEqual(item["username"], "alice")
        self.assertTrue(item["success"])
        self.assertIn("created_at", item)

    def test_create_audit_log_writes_all_fields_when_provided(self):
        item = SecurityRepository.create_audit_log(
            username="alice",
            user_id=42,
            ip_address="10.0.0.1",
            user_agent="Mozilla/5.0",
            result="success",
            reason="valid credentials",
            success=True,
        )
        self.assertEqual(item["user_id"], "42")
        self.assertEqual(item["ip_address"], "10.0.0.1")
        self.assertEqual(item["user_agent"], "Mozilla/5.0")
        self.assertEqual(item["result"], "success")
        self.assertEqual(item["reason"], "valid credentials")

    def test_create_audit_log_omits_empty_optional_fields(self):
        item = SecurityRepository.create_audit_log(username="alice", success=False)
        for omitted in ("user_id", "ip_address", "user_agent", "result", "reason"):
            self.assertNotIn(omitted, item)

    def test_get_audit_logs_returns_empty_for_unknown_user(self):
        self.assertEqual(SecurityRepository.get_audit_logs_for_user("ghost"), [])

    def test_get_audit_logs_returns_most_recent_first(self):
        SecurityRepository.create_audit_log(
            username="alice", success=True, reason="one"
        )
        SecurityRepository.create_audit_log(
            username="alice", success=True, reason="two"
        )
        SecurityRepository.create_audit_log(
            username="alice", success=True, reason="three"
        )

        logs = SecurityRepository.get_audit_logs_for_user("alice")
        self.assertEqual(len(logs), 3)
        # ScanIndexForward=False means descending by sk (LOG#<created_at>#<uuid>),
        # so the last created entry should be first.
        self.assertEqual(logs[0]["reason"], "three")
        self.assertEqual(logs[-1]["reason"], "one")

    def test_get_audit_logs_respects_limit(self):
        for i in range(5):
            SecurityRepository.create_audit_log(username="alice", reason=f"attempt-{i}")
        logs = SecurityRepository.get_audit_logs_for_user("alice", limit=2)
        self.assertEqual(len(logs), 2)

    def test_get_audit_logs_isolates_by_username(self):
        SecurityRepository.create_audit_log(username="alice", success=True)
        SecurityRepository.create_audit_log(username="bob", success=True)
        self.assertEqual(len(SecurityRepository.get_audit_logs_for_user("alice")), 1)
        self.assertEqual(len(SecurityRepository.get_audit_logs_for_user("bob")), 1)
