from datetime import timedelta

from unittest.mock import patch

from django.contrib.auth.models import User


from django.utils import timezone

from index.repositories.facades import (
    BarcodeRepository,
    TransactionRepository,
)

from index.services.barcode.engine import generate_barcode


from index.services.barcode.tests.pull.base import BarcodePullTestBase


class BarcodePullHistoryTest(BarcodePullTestBase):

    def test_pull_exclude_recently_used_global(self):
        """Test that barcode used by others < 5 mins ago is excluded"""
        # Mark bc_male as used 2 mins ago by setting last_used
        recent_time = (timezone.now() - timedelta(minutes=2)).isoformat()
        BarcodeRepository.update(
            user_id=self.bc_male["user_id"],
            barcode_uuid=self.bc_male["barcode_uuid"],
            last_used=recent_time,
        )

        # Create another valid shared candidate that hasn't been used
        owner_alt = User.objects.create_user("owner_alt")
        BarcodeRepository.create(
            user_id=owner_alt.id,
            barcode_value="male_alt_shareable",
            barcode_type="DynamicBarcode",
            owner_username=owner_alt.username,
            share_with_others=True,
            profile_gender="Male",
        )

        with patch(
            "index.services.barcode.engine.generator._timestamp",
            return_value="20230101000000",
        ):
            result = generate_barcode(self.school_user)

        self.assertEqual(result["status"], "success")
        self.assertIn("male_alt_shareable", result["barcode"])
        self.assertNotIn("male_shareable", result["barcode"])

    def test_pull_sticky_user_history(self):
        """Test that user gets same barcode if used < 10 mins ago, even if globally used recently"""  # noqa: E501
        now = timezone.now()

        # User used bc_male 8 mins ago
        old_time = (now - timedelta(minutes=8)).isoformat()
        TransactionRepository.create(
            user_id=self.school_user.id,
            barcode_uuid=self.bc_male["barcode_uuid"],
            barcode_value=self.bc_male["barcode"],
            time_created=old_time,
        )

        # Also mark it as used globally 2 mins ago (which would normally exclude it)
        recent_time = (now - timedelta(minutes=2)).isoformat()
        BarcodeRepository.update(
            user_id=self.bc_male["user_id"],
            barcode_uuid=self.bc_male["barcode_uuid"],
            last_used=recent_time,
        )

        with patch(
            "index.services.barcode.engine.generator._timestamp",
            return_value="20230101000000",
        ):
            result = generate_barcode(self.school_user)

        self.assertEqual(result["status"], "success")
        # Should be sticky
        self.assertIn("male_shareable", result["barcode"])

    def test_pull_sticky_expired(self):
        """Test that stickiness expires after 10 mins"""
        now = timezone.now()

        # Create another valid shared candidate
        owner_alt = User.objects.create_user("owner_alt2")
        BarcodeRepository.create(
            user_id=owner_alt.id,
            barcode_value="male_alt2_shareable",
            barcode_type="DynamicBarcode",
            owner_username=owner_alt.username,
            share_with_others=True,
            profile_gender="Male",
        )

        # User used bc_male 12 mins ago
        old_time = (now - timedelta(minutes=12)).isoformat()
        TransactionRepository.create(
            user_id=self.school_user.id,
            barcode_uuid=self.bc_male["barcode_uuid"],
            barcode_value=self.bc_male["barcode"],
            time_created=old_time,
        )

        # And it's used globally 2 mins ago (so should be excluded)
        recent_time = (now - timedelta(minutes=2)).isoformat()
        BarcodeRepository.update(
            user_id=self.bc_male["user_id"],
            barcode_uuid=self.bc_male["barcode_uuid"],
            last_used=recent_time,
        )

        # bc_male excluded (recently used), bc_alt2 should be picked
        with patch(
            "index.services.barcode.engine.generator._timestamp",
            return_value="20230101000000",
        ):
            result = generate_barcode(self.school_user)

        self.assertEqual(result["status"], "success")
        self.assertIn("male_alt2_shareable", result["barcode"])
