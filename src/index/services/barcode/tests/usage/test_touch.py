from index.repositories.facades import BarcodeRepository, TransactionRepository

from index.services.barcode.engine.usage import _touch_barcode_usage

from index.services.barcode.engine.utils import _random_digits


from index.services.barcode.tests.usage.base import BarcodeServiceTestBase


class BarcodeUsageTest(BarcodeServiceTestBase):

    def test_random_digits(self):
        """Test _random_digits helper function"""
        digits = _random_digits(10)
        self.assertEqual(len(digits), 10)
        self.assertTrue(digits.isdigit())

    def test_touch_barcode_usage_new_barcode(self):
        """Test updating usage for barcode without existing usage record"""
        barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1234567890123456",
            barcode_type="Others",
            owner_username=self.user.username,
        )

        _touch_barcode_usage(barcode)

        updated = BarcodeRepository.get_by_uuid(
            barcode["user_id"], barcode["barcode_uuid"]
        )
        self.assertEqual(int(updated["total_usage"]), 1)

    def test_touch_barcode_usage_existing_barcode(self):
        """Test updating usage for barcode with existing usage record"""
        barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1234567890123456",
            barcode_type="Others",
            owner_username=self.user.username,
        )

        # Set initial usage to 5
        BarcodeRepository.update(
            user_id=barcode["user_id"],
            barcode_uuid=barcode["barcode_uuid"],
            total_usage=5,
        )
        barcode["total_usage"] = 5

        _touch_barcode_usage(barcode)

        updated = BarcodeRepository.get_by_uuid(
            barcode["user_id"], barcode["barcode_uuid"]
        )
        self.assertEqual(int(updated["total_usage"]), 6)

    def test_touch_barcode_usage_no_request_user(self):
        """Test usage without request_user updates usage but no Transaction"""
        barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="1234567890123456",
            barcode_type="Others",
            owner_username=self.user.username,
        )

        # Usage without request_user - updates usage, no Transaction
        _touch_barcode_usage(barcode, request_user=None)

        updated = BarcodeRepository.get_by_uuid(
            barcode["user_id"], barcode["barcode_uuid"]
        )
        self.assertEqual(int(updated["total_usage"]), 1)

        txns = TransactionRepository.for_barcode(barcode["barcode_uuid"])
        self.assertEqual(len(txns), 0)

        # Second call without request_user - still updates (no 5-min check)
        _touch_barcode_usage(barcode, request_user=None)

        updated = BarcodeRepository.get_by_uuid(
            barcode["user_id"], barcode["barcode_uuid"]
        )
        self.assertEqual(int(updated["total_usage"]), 2)
