from index.repositories.facades import BarcodeRepository, TransactionRepository


from index.services.facades.usage_limit import UsageLimitService


from index.services.tests.usage_limit_base import UsageLimitTestBase


class UsageLimitServiceTest(UsageLimitTestBase):

    def test_check_daily_limit_no_record_or_zero_limit(self):
        # Default daily_usage_limit is 0
        allowed, msg = UsageLimitService.check_daily_limit(self.barcode)
        self.assertTrue(allowed)
        self.assertIsNone(msg)

    def test_check_daily_limit_enforced(self):
        # Set daily limit to 2
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=2,
        )
        # No transactions yet
        allowed, msg = UsageLimitService.check_daily_limit(barcode)
        self.assertTrue(allowed)
        # Create two transactions for today
        TransactionRepository.create(
            user_id=self.user.id,
            barcode_uuid=barcode["barcode_uuid"],
        )
        TransactionRepository.create(
            user_id=self.user.id,
            barcode_uuid=barcode["barcode_uuid"],
        )
        allowed, msg = UsageLimitService.check_daily_limit(barcode)
        self.assertFalse(allowed)
        self.assertIn("Daily usage limit of 2", msg)

    def test_check_daily_limit_boundary_exactly_at_limit(self):
        """Exactly at limit (3 transactions, limit=3) should be blocked."""
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=3,
        )
        for _ in range(3):
            TransactionRepository.create(
                user_id=self.user.id,
                barcode_uuid=barcode["barcode_uuid"],
            )
        allowed, msg = UsageLimitService.check_daily_limit(barcode)
        self.assertFalse(allowed)
        self.assertIn("3", msg)

    def test_check_daily_limit_one_below_limit(self):
        """One below limit (2 transactions, limit=3) should be allowed."""
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=3,
        )
        for _ in range(2):
            TransactionRepository.create(
                user_id=self.user.id,
                barcode_uuid=barcode["barcode_uuid"],
            )
        allowed, msg = UsageLimitService.check_daily_limit(barcode)
        self.assertTrue(allowed)
        self.assertIsNone(msg)

    def test_check_all_limits_daily_blocks_before_total(self):
        """When daily limit is hit but total is not, daily error is returned."""
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=1,
            total_usage_limit=100,
        )
        TransactionRepository.create(
            user_id=self.user.id,
            barcode_uuid=barcode["barcode_uuid"],
        )
        allowed, msg = UsageLimitService.check_all_limits(barcode)
        self.assertFalse(allowed)
        self.assertIn("Daily", msg)

    def test_check_all_limits_total_blocks_when_daily_ok(self):
        """When daily is ok but total is hit, total error is returned."""
        barcode = BarcodeRepository.update(
            user_id=self.barcode["user_id"],
            barcode_uuid=self.barcode["barcode_uuid"],
            daily_usage_limit=0,  # no daily limit
            total_usage_limit=5,
            total_usage=5,
        )
        allowed, msg = UsageLimitService.check_all_limits(barcode)
        self.assertFalse(allowed)
        self.assertIn("Total", msg)
