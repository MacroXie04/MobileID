from django.contrib.auth.models import User

from django.test import TestCase

from index.repositories.facades import BarcodeRepository


from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin as DynamoDBTestMixin


class UsageLimitTestBase(DynamoDBTestMixin, TestCase):

    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(
            username="limituser", password="testpass123"
        )
        self.barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="limit-123456",
            barcode_type="Others",
            owner_username=self.user.username,
        )
