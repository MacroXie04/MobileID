from index.repositories.facades import BarcodeRepository, TransactionRepository


from index.services.facades.usage_limit import UsageLimitService


from index.services.tests.usage_limit_base import UsageLimitTestBase


class UsageLimitStatsTest(UsageLimitTestBase):

    def test_check_total_limit(self):
        # No limit allows
        allowed, msg = UsageLimitService.check_total_limit(self.barcode)
        self.assertTrue(allowed)
        # With limit not reached
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            total_usage_limit=3,
            total_usage=2,
        )
        allowed, msg = UsageLimitService.check_total_limit(barcode)
        self.assertTrue(allowed)
        # Reached
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            total_usage=3,
        )
        allowed, msg = UsageLimitService.check_total_limit(barcode)
        self.assertFalse(allowed)
        self.assertIn("Total usage limit of 3", msg)

    def test_get_usage_stats_defaults_and_values(self):
        stats = UsageLimitService.get_usage_stats(self.barcode)
        self.assertEqual(stats["daily_used"], 0)
        self.assertEqual(stats["daily_limit"], 0)
        self.assertIsNone(stats["daily_remaining"])
        # Update barcode with usage and limits
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=5,
            total_usage_limit=10,
            total_usage=7,
        )
        TransactionRepository.create(
            user_id=self.user.id,
            barcode_uuid=barcode["barcode_uuid"],
        )
        stats = UsageLimitService.get_usage_stats(barcode)
        self.assertEqual(stats["daily_used"], 1)
        self.assertEqual(stats["daily_remaining"], 4)
        self.assertEqual(stats["total_used"], 7)
        self.assertEqual(stats["total_remaining"], 3)

    def test_get_usage_stats_remaining_clamped_to_zero(self):
        """When usage exceeds limit (e.g. limit lowered), remaining should be 0."""
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=2,
            total_usage_limit=3,
            total_usage=10,  # exceeds total limit
        )
        # Create 5 transactions today (exceeds daily limit of 2)
        for _ in range(5):
            TransactionRepository.create(
                user_id=self.user.id,
                barcode_uuid=barcode["barcode_uuid"],
            )
        stats = UsageLimitService.get_usage_stats(barcode)
        self.assertEqual(stats["daily_remaining"], 0)
        self.assertEqual(stats["total_remaining"], 0)
