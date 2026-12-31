from unittest.mock import patch


from django.test import TestCase


from index.repositories.facades import TransactionRepository


class TransactionRepositoryRoutingTests(TestCase):
    """
    Verify the bounded path uses query_limited and unbounded path uses
    query_all — guards against accidentally routing unlimited reads through
    the bounded helper (which would cap them at max_items).
    """

    def test_for_user_with_limit_routes_through_query_limited(self):
        with patch(
            "index.repositories.transactions.queries.query_limited",
            return_value=[],
        ) as mock_limited, patch(
            "index.repositories.transactions.queries.query_all",
            return_value=[],
        ) as mock_all:
            TransactionRepository.for_user(user_id=1, limit=5)

        mock_limited.assert_called_once()
        self.assertEqual(mock_limited.call_args.args[1], 5)
        mock_all.assert_not_called()

    def test_for_user_without_limit_routes_through_query_all(self):
        with patch(
            "index.repositories.transactions.queries.query_limited",
            return_value=[],
        ) as mock_limited, patch(
            "index.repositories.transactions.queries.query_all",
            return_value=[],
        ) as mock_all:
            TransactionRepository.for_user(user_id=1)

        mock_all.assert_called_once()
        mock_limited.assert_not_called()

    def test_for_barcode_with_limit_routes_through_query_limited(self):
        with patch(
            "index.repositories.transactions.queries.query_limited",
            return_value=[],
        ) as mock_limited, patch(
            "index.repositories.transactions.queries.query_all",
            return_value=[],
        ) as mock_all:
            TransactionRepository.for_barcode(barcode_uuid="bc", limit=3)

        mock_limited.assert_called_once()
        self.assertEqual(mock_limited.call_args.args[1], 3)
        mock_all.assert_not_called()

    def test_for_barcode_without_limit_routes_through_query_all(self):
        with patch(
            "index.repositories.transactions.queries.query_limited",
            return_value=[],
        ) as mock_limited, patch(
            "index.repositories.transactions.queries.query_all",
            return_value=[],
        ) as mock_all:
            TransactionRepository.for_barcode(barcode_uuid="bc")

        mock_all.assert_called_once()
        mock_limited.assert_not_called()
