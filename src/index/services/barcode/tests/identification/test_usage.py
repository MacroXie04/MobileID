from unittest.mock import patch

from django.contrib.auth.models import User

from django.test import TestCase

from index.repositories.facades import BarcodeRepository

from index.services.barcode.engine.constants import BARCODE_IDENTIFICATION

from index.services.barcode.engine.identification import (
    _carry_forward_identification_usage,
)

from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin


class CarryForwardIdentificationUsageTest(DynamoDBCleanupMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="carryuser", password="pw")
        self.new_barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="9" * 28,
            barcode_type=BARCODE_IDENTIFICATION,
            owner_username=self.user.username,
        )

    def test_is_noop_when_no_old_barcodes(self):
        with patch.object(BarcodeRepository, "update") as mock_update:
            _carry_forward_identification_usage([], self.new_barcode)

        mock_update.assert_not_called()

    def test_sums_usage_and_takes_max_limits(self):
        old = [
            {
                "total_usage": 3,
                "total_usage_limit": 100,
                "daily_usage_limit": 10,
                "last_used": "2026-04-20T10:00:00Z",
            },
            {
                "total_usage": 5,
                "total_usage_limit": 50,
                "daily_usage_limit": 20,
                "last_used": "2026-04-21T10:00:00Z",
            },
        ]

        with patch.object(BarcodeRepository, "update") as mock_update:
            _carry_forward_identification_usage(old, self.new_barcode)

        mock_update.assert_called_once()
        kwargs = mock_update.call_args.kwargs
        self.assertEqual(kwargs["user_id"], self.new_barcode["user_id"])
        self.assertEqual(kwargs["barcode_uuid"], self.new_barcode["barcode_uuid"])
        self.assertEqual(kwargs["total_usage"], 8)
        self.assertEqual(kwargs["total_usage_limit"], 100)
        self.assertEqual(kwargs["daily_usage_limit"], 20)
        self.assertEqual(kwargs["last_used"], "2026-04-21T10:00:00Z")

    def test_omits_last_used_when_no_old_barcode_has_it(self):
        old = [
            {"total_usage": 1, "total_usage_limit": 10, "daily_usage_limit": 1},
        ]

        with patch.object(BarcodeRepository, "update") as mock_update:
            _carry_forward_identification_usage(old, self.new_barcode)

        kwargs = mock_update.call_args.kwargs
        self.assertNotIn("last_used", kwargs)

    def test_handles_missing_usage_fields_as_zero(self):
        old = [{}]  # completely empty prior record

        with patch.object(BarcodeRepository, "update") as mock_update:
            _carry_forward_identification_usage(old, self.new_barcode)

        kwargs = mock_update.call_args.kwargs
        self.assertEqual(kwargs["total_usage"], 0)
        self.assertEqual(kwargs["total_usage_limit"], 0)
        self.assertEqual(kwargs["daily_usage_limit"], 0)

    def test_coerces_string_numbers(self):
        # DynamoDB returns numeric attributes as Decimal/str — the function
        # casts via int(), so string digits must also work.
        old = [
            {
                "total_usage": "2",
                "total_usage_limit": "50",
                "daily_usage_limit": "5",
            },
        ]

        with patch.object(BarcodeRepository, "update") as mock_update:
            _carry_forward_identification_usage(old, self.new_barcode)

        kwargs = mock_update.call_args.kwargs
        self.assertEqual(kwargs["total_usage"], 2)
        self.assertEqual(kwargs["total_usage_limit"], 50)
        self.assertEqual(kwargs["daily_usage_limit"], 5)
