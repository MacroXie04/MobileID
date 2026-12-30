from django.contrib.auth.models import User

from django.test import TestCase


from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin as DynamoDBTestMixin


class BarcodeServiceTestBase(DynamoDBTestMixin, TestCase):
    """Base class with shared setUp for BarcodeServiceTest split."""

    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(
            username="testuser", password="testpass123"
        )
        self.school_user = User.objects.create_user(
            username="schooluser", password="testpass123"
        )
