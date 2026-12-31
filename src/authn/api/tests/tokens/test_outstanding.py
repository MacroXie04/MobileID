from rest_framework.test import APITestCase

from authn.api.tests.tokens.helpers import User

from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
)

from rest_framework_simplejwt.tokens import RefreshToken

from authn.api.webauthn.views.handlers.tokens import _ensure_outstanding_token


class EnsureOutstandingTokenTest(APITestCase):
    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="outst", password="pw")

    def test_inserts_row_for_new_jti(self):
        refresh = RefreshToken.for_user(self.user)
        OutstandingToken.objects.filter(jti=refresh["jti"]).delete()

        _ensure_outstanding_token(str(refresh))

        self.assertTrue(OutstandingToken.objects.filter(jti=refresh["jti"]).exists())

    def test_is_idempotent_when_jti_already_tracked(self):
        refresh = RefreshToken.for_user(self.user)
        before = OutstandingToken.objects.filter(jti=refresh["jti"]).count()

        _ensure_outstanding_token(str(refresh))
        _ensure_outstanding_token(str(refresh))

        after = OutstandingToken.objects.filter(jti=refresh["jti"]).count()
        # RefreshToken.for_user may already record the jti; either way it
        # must not duplicate.
        self.assertEqual(after, max(before, 1))

    def test_swallows_errors_on_malformed_token(self):
        # Must not raise — the production code catches and logs.
        try:
            _ensure_outstanding_token("definitely-not-a-token")
        except Exception as exc:  # pragma: no cover - test failure path
            self.fail(f"_ensure_outstanding_token raised: {exc!r}")
