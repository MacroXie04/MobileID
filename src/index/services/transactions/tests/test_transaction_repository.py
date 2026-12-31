from datetime import timedelta


from django.utils import timezone

from index.repositories.facades import TransactionRepository


from index.services.transactions.tests.query_base import TransactionQueryTestBase


class TransactionRepositoryLimitTests(TransactionQueryTestBase):

    def test_for_user_limit_bounds_result(self):
        now = timezone.now()
        for i in range(5):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))

        results = TransactionRepository.for_user(self.user.id, limit=3)
        self.assertEqual(len(results), 3)
        # Ordering preserved (most recent first)
        times = [r["time_created"] for r in results]
        self.assertEqual(times, sorted(times, reverse=True))

    def test_for_user_no_limit_returns_all(self):
        now = timezone.now()
        for i in range(5):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))

        results = TransactionRepository.for_user(self.user.id)
        self.assertEqual(len(results), 5)

    def test_for_barcode_limit_bounds_result(self):
        now = timezone.now()
        for i in range(5):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))

        results = TransactionRepository.for_barcode(
            self.barcode1["barcode_uuid"], limit=2
        )
        self.assertEqual(len(results), 2)
        times = [r["time_created"] for r in results]
        self.assertEqual(times, sorted(times, reverse=True))

    def test_for_barcode_no_limit_returns_all(self):
        now = timezone.now()
        for i in range(5):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))

        results = TransactionRepository.for_barcode(self.barcode1["barcode_uuid"])
        self.assertEqual(len(results), 5)
