from datetime import timedelta

from django.test import TestCase

from django.utils import timezone

from authn.repositories.facades import SecurityRepository

from index.tests.dynamodb_cleanup import DynamoDBCleanupMixin


class BlacklistOperationsTests(DynamoDBCleanupMixin, TestCase):
    def test_is_blacklisted_returns_false_for_unknown_jti(self):
        self.assertFalse(SecurityRepository.is_blacklisted("nonexistent-jti"))

    def test_is_blacklisted_returns_true_after_blacklist(self):
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token(
            "jti-abc-123", user_id=42, expires_at=expires
        )
        self.assertTrue(SecurityRepository.is_blacklisted("jti-abc-123"))

    def test_blacklist_token_is_idempotent(self):
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token("jti-dup", user_id=1, expires_at=expires)
        SecurityRepository.blacklist_token("jti-dup", user_id=1, expires_at=expires)
        self.assertTrue(SecurityRepository.is_blacklisted("jti-dup"))

    def test_blacklist_session_uses_session_key_as_jti(self):
        """blacklist_session delegates to blacklist_token with the session key."""
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_session(
            user_id=7, session_key="session_7_1700000000", expires_at=expires
        )
        self.assertTrue(SecurityRepository.is_blacklisted("session_7_1700000000"))


class SessionRevocationTests(DynamoDBCleanupMixin, TestCase):
    """check_session_revocation scans a narrow window of JTIs around token iat."""

    def test_returns_false_when_no_sessions_blacklisted(self):
        self.assertFalse(
            SecurityRepository.check_session_revocation(user_id=1, token_iat=1700000000)
        )

    def test_returns_true_when_exact_iat_session_blacklisted(self):
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token(
            "session_1_1700000000", user_id=1, expires_at=expires
        )
        self.assertTrue(
            SecurityRepository.check_session_revocation(user_id=1, token_iat=1700000000)
        )

    def test_returns_true_when_session_within_window(self):
        """A session blacklisted at iat-1 should still match when checking iat."""
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token(
            "session_1_1699999999", user_id=1, expires_at=expires
        )
        self.assertTrue(
            SecurityRepository.check_session_revocation(user_id=1, token_iat=1700000000)
        )

    def test_returns_false_when_session_outside_window(self):
        """A session far from the iat is not considered the same session."""
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token(
            "session_1_1700001000", user_id=1, expires_at=expires
        )
        self.assertFalse(
            SecurityRepository.check_session_revocation(
                user_id=1, token_iat=1700000000, window=2
            )
        )

    def test_different_user_does_not_match(self):
        """Session keys are namespaced by user_id."""
        expires = timezone.now() + timedelta(hours=1)
        SecurityRepository.blacklist_token(
            "session_1_1700000000", user_id=1, expires_at=expires
        )
        self.assertFalse(
            SecurityRepository.check_session_revocation(user_id=2, token_iat=1700000000)
        )
