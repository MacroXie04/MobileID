from django.contrib.auth.models import AnonymousUser, User

from django.test import TestCase


from index.repositories.facades import BarcodeRepository

from index.services.transactions.engine import TransactionService

from index.services.facades.transaction_writes import (
    TransactionWriteMixin,
    CreatedTransaction,
)


from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin as DynamoDBTestMixin


class TransactionWriteServiceTests(DynamoDBTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="txwriter", password="pass123")
        self.barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1234567890123456",
            barcode_type="DynamicBarcode",
            owner_username=self.user.username,
        )

    def test_create_transaction_success(self):
        tx = TransactionWriteMixin.create_transaction(
            user=self.user, barcode=self.barcode
        )
        self.assertIsNotNone(tx)
        self.assertIn("sk", tx)
        self.assertEqual(tx["user_id"], str(self.user.id))
        self.assertEqual(tx["barcode_uuid"], self.barcode["barcode_uuid"])

    def test_create_transaction_requires_barcode(self):
        with self.assertRaises(ValueError) as ctx:
            TransactionWriteMixin.create_transaction(user=self.user, barcode=None)
        self.assertIn("barcode", str(ctx.exception).lower())

    def test_create_transaction_accepts_dict_barcode(self):
        """Dict barcodes (from DynamoDB) are the primary input type."""
        tx = TransactionWriteMixin.create_transaction(
            user=self.user, barcode=self.barcode
        )
        self.assertIsNotNone(tx)
        self.assertEqual(tx["barcode_uuid"], self.barcode["barcode_uuid"])

    def test_create_transaction_rejects_invalid_user(self):
        with self.assertRaises(ValueError):
            TransactionWriteMixin.create_transaction(
                user="not-a-user", barcode=self.barcode
            )

    def test_create_transaction_rejects_anonymous_user(self):
        with self.assertRaises((PermissionError, ValueError)):
            TransactionWriteMixin.create_transaction(
                user=AnonymousUser(), barcode=self.barcode
            )

    def test_bulk_ingest_success(self):
        user2 = User.objects.create_user(username="txwriter2", password="pass123")
        barcode2 = BarcodeRepository.create(
            user_id=user2.id,
            barcode_value="9876543210123456",
            barcode_type="Others",
            owner_username=user2.username,
        )
        rows = [
            {"user": self.user, "barcode": self.barcode},
            {"user": user2, "barcode": barcode2},
        ]
        results = TransactionWriteMixin.bulk_ingest(rows)
        self.assertEqual(len(results), 2)
        self.assertIsInstance(results[0], CreatedTransaction)
        self.assertEqual(results[0].user_id, self.user.id)
        self.assertEqual(results[1].user_id, user2.id)

    def test_bulk_ingest_rejects_missing_barcode(self):
        rows = [{"user": self.user, "barcode": None}]
        with self.assertRaises(ValueError) as ctx:
            TransactionWriteMixin.bulk_ingest(rows)
        self.assertIn("Row 0", str(ctx.exception))


class TransactionServiceCompositeTests(TestCase):
    def test_service_inherits_both_mixins(self):
        self.assertTrue(hasattr(TransactionService, "create_transaction"))
        self.assertTrue(hasattr(TransactionService, "for_user"))
        self.assertTrue(hasattr(TransactionService, "top_barcodes"))
        self.assertTrue(hasattr(TransactionService, "bulk_ingest"))
