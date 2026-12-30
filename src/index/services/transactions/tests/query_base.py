from django.contrib.auth.models import User

from django.test import TestCase


from index.repositories.facades import BarcodeRepository, TransactionRepository


from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin as DynamoDBTestMixin


class TransactionQueryTestBase(DynamoDBTestMixin, TestCase):

    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="txreader", password="pass123")
        self.user2 = User.objects.create_user(username="txreader2", password="pass123")
        self.barcode1 = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1111111111111111",
            barcode_type="DynamicBarcode",
            owner_username=self.user.username,
        )
        self.barcode2 = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="2222222222222222",
            barcode_type="Others",
            owner_username=self.user.username,
        )

    def _create_tx(self, user, barcode, time_created=None):
        """Create a transaction, optionally with a specific timestamp."""
        when = time_created.isoformat() if time_created else None
        return TransactionRepository.create(
            user_id=user.id,
            barcode_uuid=barcode["barcode_uuid"],
            barcode_value=barcode.get("barcode"),
            time_created=when,
        )
