from unittest.mock import patch


from index.repositories.facades import (
    BarcodeRepository,
    SettingsRepository,
)

from index.services.barcode.engine import generate_barcode


from index.services.barcode.tests.pull.base import BarcodePullTestBase


class BarcodePullSelectionTest(BarcodePullTestBase):

    def test_pull_basic_candidate(self):
        """Test pulling a valid candidate (Male, Shareable)"""
        with patch(
            "index.services.barcode.engine.generator._timestamp",
            return_value="20230101000000",
        ):
            result = generate_barcode(self.school_user)

        self.assertEqual(result["status"], "success")
        # Should pick bc_male or bc_owned.
        valid_barcodes = []
        if "male_shareable" in result["barcode"]:
            valid_barcodes.append("male_shareable")
        if "male_owned" in result["barcode"]:
            valid_barcodes.append("male_owned")

        self.assertTrue(len(valid_barcodes) > 0, f"Got {result['barcode']}")

        # Check settings updated
        settings = SettingsRepository.get(self.school_user.id)
        active_uuid = settings.get("active_barcode_uuid")
        active_barcode = BarcodeRepository.get_by_uuid(self.school_user.id, active_uuid)
        if not active_barcode:
            # Could be a shared barcode from another user
            shared = BarcodeRepository.get_shared_dynamic_barcodes()
            active_barcode = next(
                (b for b in shared if b["barcode_uuid"] == active_uuid), None
            )
        self.assertIsNotNone(active_barcode)
        self.assertIn(
            active_barcode["barcode"],
            ["male_shareable", "male_owned"],
        )

    def test_pull_wrong_gender(self):
        """Test that female barcode is not pulled"""
        # Delete other candidates to isolate
        BarcodeRepository.delete(
            user_id=self.bc_male["user_id"],
            barcode_uuid=self.bc_male["barcode_uuid"],
        )
        BarcodeRepository.delete(
            user_id=self.bc_owned["user_id"],
            barcode_uuid=self.bc_owned["barcode_uuid"],
        )

        result = generate_barcode(self.school_user)
        # Should fail as no candidates
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["message"], "No barcode selected.")
