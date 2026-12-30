from datetime import timedelta


from django.utils import timezone


from index.services.facades.transaction_queries import TransactionQueryMixin


from index.services.transactions.tests.query_base import TransactionQueryTestBase


class TransactionAnalyticsTests(TransactionQueryTestBase):

    def test_top_barcodes_returns_ranked_list(self):
        now = timezone.now()
        # barcode1 used 3 times, barcode2 used 1 time
        for i in range(3):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))
        self._create_tx(self.user, self.barcode2, now)

        results = TransactionQueryMixin.top_barcodes()
        self.assertEqual(len(results), 2)
        self.assertEqual(results[0][0], self.barcode1["barcode_uuid"])
        self.assertEqual(results[0][1], 3)
        self.assertEqual(results[1][0], self.barcode2["barcode_uuid"])
        self.assertEqual(results[1][1], 1)

    def test_top_barcodes_with_limit(self):
        now = timezone.now()
        for i in range(3):
            self._create_tx(self.user, self.barcode1, now - timedelta(minutes=i))
        self._create_tx(self.user, self.barcode2, now)

        results = TransactionQueryMixin.top_barcodes(limit=1)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0][0], self.barcode1["barcode_uuid"])

    def test_usage_over_time_day_granularity(self):
        now = timezone.now()
        # Two transactions today
        self._create_tx(self.user, self.barcode1, now - timedelta(hours=1))
        self._create_tx(self.user, self.barcode1, now)

        results = TransactionQueryMixin.usage_over_time(
            granularity="day", since=now - timedelta(days=1)
        )
        self.assertGreaterEqual(len(results), 1)
        # At least one bucket with count 2
        total = sum(count for _, count in results)
        self.assertEqual(total, 2)

    def test_usage_over_time_invalid_granularity_raises(self):
        # Create at least one transaction so the scan has items to process
        now = timezone.now()
        self._create_tx(self.user, self.barcode1, now)

        with self.assertRaises(ValueError) as ctx:
            TransactionQueryMixin.usage_over_time(granularity="hour")
        self.assertIn("granularity", str(ctx.exception))

    def test_barcode_usage_stats_returns_correct_counts(self):
        now = timezone.now()
        self._create_tx(self.user, self.barcode1, now)
        self._create_tx(self.user, self.barcode1, now)
        self._create_tx(self.user, self.barcode2, now)

        stats = TransactionQueryMixin.barcode_usage_stats()
        self.assertEqual(stats["total"], 3)
        self.assertEqual(stats["with_fk"], 3)
        self.assertEqual(stats["per_barcode"][self.barcode1["barcode_uuid"]], 2)
        self.assertEqual(stats["per_barcode"][self.barcode2["barcode_uuid"]], 1)
