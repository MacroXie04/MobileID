from types import SimpleNamespace

from django.contrib.auth.models import User

from django.test import RequestFactory, TestCase

from rest_framework_simplejwt.tokens import RefreshToken

from authn.api.webauthn.views.devices.utils import (
    _get_current_refresh_token_jti,
    _get_current_session_iat,
)


def _make_request(data=None, cookies=None, auth=None):
    """Build a lightweight DRF-like request for the utils under test."""
    request = RequestFactory().post("/")
    request.data = data if data is not None else {}
    if cookies:
        request.COOKIES.update(cookies)
    request.auth = auth
    return request


class GetCurrentSessionIatTest(TestCase):
    def test_returns_iat_when_present_in_auth(self):
        request = _make_request(auth={"iat": 1700000000, "jti": "abc"})

        self.assertEqual(_get_current_session_iat(request), 1700000000)

    def test_returns_none_when_no_auth(self):
        request = _make_request(auth=None)

        self.assertIsNone(_get_current_session_iat(request))

    def test_returns_none_when_iat_missing_from_auth(self):
        request = _make_request(auth={"jti": "abc"})

        self.assertIsNone(_get_current_session_iat(request))

    def test_returns_none_when_request_has_no_auth_attribute(self):
        request = SimpleNamespace()  # no `.auth`

        self.assertIsNone(_get_current_session_iat(request))


class GetCurrentRefreshTokenJtiTest(TestCase):
    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="jti", password="pw")

    def test_uses_body_current_jti_when_provided(self):
        request = _make_request(data={"current_jti": "from-body"})

        self.assertEqual(_get_current_refresh_token_jti(request), "from-body")

    def test_falls_back_to_refresh_cookie(self):
        refresh = RefreshToken.for_user(self.user)
        request = _make_request(cookies={"refresh_token": str(refresh)})

        jti = _get_current_refresh_token_jti(request)
        self.assertEqual(jti, refresh["jti"])

    def test_body_takes_priority_over_cookie(self):
        refresh = RefreshToken.for_user(self.user)
        request = _make_request(
            data={"current_jti": "body-wins"},
            cookies={"refresh_token": str(refresh)},
        )

        self.assertEqual(_get_current_refresh_token_jti(request), "body-wins")

    def test_returns_none_when_nothing_provided(self):
        request = _make_request()

        self.assertIsNone(_get_current_refresh_token_jti(request))

    def test_returns_none_when_body_current_jti_empty_string(self):
        refresh = RefreshToken.for_user(self.user)
        request = _make_request(
            data={"current_jti": ""},
            cookies={"refresh_token": str(refresh)},
        )

        # Empty string should not win over the cookie fallback.
        self.assertEqual(_get_current_refresh_token_jti(request), refresh["jti"])

    def test_returns_none_when_body_current_jti_not_a_string(self):
        request = _make_request(data={"current_jti": 12345})

        self.assertIsNone(_get_current_refresh_token_jti(request))

    def test_returns_none_when_cookie_is_malformed(self):
        request = _make_request(cookies={"refresh_token": "not-a-jwt"})

        self.assertIsNone(_get_current_refresh_token_jti(request))
