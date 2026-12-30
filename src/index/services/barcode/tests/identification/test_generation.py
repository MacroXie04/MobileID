from unittest.mock import patch


from django.test import TestCase

from index.repositories.facades import BarcodeRepository


from index.services.barcode.engine.identification import (
    generate_unique_identification_barcode,
)

from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin


class GenerateUniqueIdentificationBarcodeTest(DynamoDBCleanupMixin, TestCase):
    def test_returns_28_digit_string(self):
        code = generate_unique_identification_barcode()

        self.assertEqual(len(code), 28)
        self.assertTrue(code.isdigit())

    def test_retries_on_collision_then_returns_unique(self):
        # First two attempts collide, third succeeds.
        seen = {"count": 0}

        real_exists = BarcodeRepository.barcode_exists

        def _flaky(code):
            if seen["count"] < 2:
                seen["count"] += 1
                return True
            return real_exists(code)

        with patch.object(BarcodeRepository, "barcode_exists", side_effect=_flaky):
            code = generate_unique_identification_barcode(max_attempts=5)

        self.assertEqual(len(code), 28)
        self.assertEqual(seen["count"], 2)  # only the colliding attempts counted

    def test_raises_runtime_error_after_max_attempts(self):
        with patch.object(BarcodeRepository, "barcode_exists", return_value=True):
            with self.assertRaises(RuntimeError) as cm:
                generate_unique_identification_barcode(max_attempts=3)

        self.assertIn("after 3 attempts", str(cm.exception))
