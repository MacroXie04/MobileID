from django.contrib.auth.models import User

from django.test import TestCase

from index.repositories.facades import BarcodeRepository

from index.services.barcode.engine.constants import BARCODE_IDENTIFICATION

from index.services.barcode.engine.identification import (
    _create_identification_barcode,
)

from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin

_counter = {"n": 0}


def _fresh_value() -> str:
    """Generate a unique 28-digit value for test fixtures."""
    _counter["n"] += 1
    return str(_counter["n"]).rjust(28, "0")


class CreateIdentificationBarcodeTest(DynamoDBCleanupMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="rotator", password="pw")

    def test_creates_new_barcode_when_user_has_none(self):
        new_bc = _create_identification_barcode(self.user)

        self.assertEqual(new_bc["barcode_type"], BARCODE_IDENTIFICATION)
        # Repository stores the raw value under the "barcode" attribute name.
        self.assertEqual(len(new_bc["barcode"]), 28)

        all_user = BarcodeRepository.get_user_barcodes_by_type(
            self.user.id, BARCODE_IDENTIFICATION
        )
        self.assertEqual(len(all_user), 1)
        self.assertEqual(all_user[0]["barcode_uuid"], new_bc["barcode_uuid"])

    def test_rotates_existing_barcode_and_preserves_usage(self):
        first = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1" * 28,
            barcode_type=BARCODE_IDENTIFICATION,
            owner_username=self.user.username,
        )
        BarcodeRepository.update(
            user_id=first["user_id"],
            barcode_uuid=first["barcode_uuid"],
            total_usage=7,
            total_usage_limit=99,
            daily_usage_limit=3,
        )

        new_bc = _create_identification_barcode(self.user)

        remaining = BarcodeRepository.get_user_barcodes_by_type(
            self.user.id, BARCODE_IDENTIFICATION
        )
        self.assertEqual(len(remaining), 1)
        self.assertEqual(remaining[0]["barcode_uuid"], new_bc["barcode_uuid"])
        self.assertNotEqual(remaining[0]["barcode_uuid"], first["barcode_uuid"])
        self.assertEqual(int(remaining[0]["total_usage"]), 7)
        self.assertEqual(int(remaining[0]["total_usage_limit"]), 99)
        self.assertEqual(int(remaining[0]["daily_usage_limit"]), 3)

    def test_deletes_all_prior_identification_barcodes(self):
        for _ in range(3):
            BarcodeRepository.create(
                user_id=self.user.id,
                barcode_value=_fresh_value(),
                barcode_type=BARCODE_IDENTIFICATION,
                owner_username=self.user.username,
            )

        new_bc = _create_identification_barcode(self.user)

        remaining = BarcodeRepository.get_user_barcodes_by_type(
            self.user.id, BARCODE_IDENTIFICATION
        )
        self.assertEqual(len(remaining), 1)
        self.assertEqual(remaining[0]["barcode_uuid"], new_bc["barcode_uuid"])
