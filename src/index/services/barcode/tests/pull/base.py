from django.contrib.auth.models import User

from django.test import TestCase


from index.repositories.facades import (
    BarcodeRepository,
    SettingsRepository,
)


from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin as DynamoDBTestMixin


class BarcodePullTestBase(DynamoDBTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.school_user = User.objects.create_user(
            username="schooluser", password="testpass123"
        )

        # Setup settings with pull enabled
        SettingsRepository.update(
            self.school_user.id,
            pull_setting="Enable",
            pull_gender_setting="Male",
        )

        # 1. Male, Shareable, Dynamic (Candidate)
        owner1 = User.objects.create_user("owner1")
        self.bc_male = BarcodeRepository.create(
            user_id=owner1.id,
            barcode_value="male_shareable",
            barcode_type="DynamicBarcode",
            owner_username=owner1.username,
            share_with_others=True,
            profile_gender="Male",
        )

        # 2. Female, Shareable, Dynamic (Wrong Gender)
        owner2 = User.objects.create_user("owner2")
        self.bc_female = BarcodeRepository.create(
            user_id=owner2.id,
            barcode_value="female_shareable",
            barcode_type="DynamicBarcode",
            owner_username=owner2.username,
            share_with_others=True,
            profile_gender="Female",
        )

        # 3. Male, Not Shareable (Wrong Permission)
        owner3 = User.objects.create_user("owner3")
        self.bc_private = BarcodeRepository.create(
            user_id=owner3.id,
            barcode_value="male_private",
            barcode_type="DynamicBarcode",
            owner_username=owner3.username,
            share_with_others=False,
            profile_gender="Male",
        )

        # 4. Male, Owned by user (Candidate)
        self.bc_owned = BarcodeRepository.create(
            user_id=self.school_user.id,
            barcode_value="male_owned",
            barcode_type="Others",
            owner_username=self.school_user.username,
            share_with_others=False,
            profile_gender="Male",
        )
