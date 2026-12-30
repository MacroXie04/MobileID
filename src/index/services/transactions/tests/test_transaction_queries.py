from datetime import timedelta

from unittest.mock import MagicMock, patch


from django.utils import timezone

from index.repositories.facades import TransactionRepository


from index.services.facades.transaction_queries import TransactionQueryMixin


from index.services.transactions.tests.query_base import TransactionQueryTestBase


class TransactionQueryFilterTests(TransactionQueryTestBase):

    @patch("index.repositories.transactions.queries._table")
    def test_count_for_barcode_since_accumulates_all_pages(self, mock_table_factory):
        table = MagicMock()
        mock_table_factory.return_value = table
        table.query.side_effect = [
            {"Count": 100, "LastEvaluatedKey": {"page": 1}},
            {"Count": 7},
        ]

        count = TransactionRepository.count_for_barcode_since("bc", "2026-01-01")

        self.assertEqual(count, 107)
        self.assertEqual(table.query.call_count, 2)
        self.assertEqual(
            table.query.call_args_list[1].kwargs["ExclusiveStartKey"], {"page": 1}
        )

    @patch("index.repositories.transactions.queries._table")
    def test_recent_user_barcode_usage_keeps_paging_until_match(
        self, mock_table_factory
    ):
        table = MagicMock()
        mock_table_factory.return_value = table
        table.query.side_effect = [
            {"Count": 0, "LastEvaluatedKey": {"page": 1}},
            {"Count": 1, "Items": [{"barcode_uuid": "bc"}]},
        ]

        exists = TransactionRepository.recent_user_barcode_usage(
            self.user.id, "bc", "2026-01-01"
        )

        self.assertTrue(exists)
        self.assertEqual(table.query.call_count, 2)

    def test_for_user_returns_ordered_transactions(self):
        now = timezone.now()
        tx1 = self._create_tx(self.user, self.barcode1, now - timedelta(hours=2))
        tx2 = self._create_tx(self.user, self.barcode1, now - timedelta(hours=1))
        # Other user's transaction should not appear
        self._create_tx(self.user2, self.barcode2, now)

        results = TransactionQueryMixin.for_user(self.user)
        self.assertEqual(len(results), 2)
        # Most recent first
        self.assertEqual(results[0]["sk"], tx2["sk"])
        self.assertEqual(results[1]["sk"], tx1["sk"])

    def test_for_user_with_since_filter(self):
        now = timezone.now()
        self._create_tx(self.user, self.barcode1, now - timedelta(days=2))
        tx_recent = self._create_tx(self.user, self.barcode1, now - timedelta(hours=1))

        results = TransactionQueryMixin.for_user(
            self.user, since=now - timedelta(days=1)
        )
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["sk"], tx_recent["sk"])

    def test_for_user_with_until_filter(self):
        now = timezone.now()
        tx_old = self._create_tx(self.user, self.barcode1, now - timedelta(days=2))
        self._create_tx(self.user, self.barcode1, now - timedelta(hours=1))

        results = TransactionQueryMixin.for_user(
            self.user, until=now - timedelta(days=1)
        )
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["sk"], tx_old["sk"])

    def test_for_barcode_returns_filtered_transactions(self):
        now = timezone.now()
        tx1 = self._create_tx(self.user, self.barcode1, now)
        self._create_tx(self.user, self.barcode2, now)

        results = TransactionQueryMixin.for_barcode(self.barcode1["barcode_uuid"])
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["sk"], tx1["sk"])
