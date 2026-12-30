from django.core.cache import cache

from django.test import override_settings

from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase

from authn.api.tests.tokens.helpers import User

from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

from rest_framework_simplejwt.tokens import RefreshToken


class CookieTokenRefreshViewTest(APITestCase):
    def setUp(self):
        super().setUp()
        self.client = APIClient()
        cache.clear()
        self.user = User.objects.create_user(username="refresher", password="pw")

    def test_returns_400_when_no_refresh_in_body_or_cookie(self):
        url = reverse("authn:api_token_refresh")
        response = self.client.post(url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("required", response.data["detail"].lower())

    def test_refresh_via_body_issues_new_access_token(self):
        refresh = RefreshToken.for_user(self.user)
        url = reverse("authn:api_token_refresh")

        response = self.client.post(url, {"refresh": str(refresh)}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Tokens are set as httponly cookies; body should be empty by default.
        self.assertIn("access_token", response.cookies)
        self.assertNotIn("access", response.data)

    def test_refresh_via_cookie_issues_new_access_token(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["refresh_token"] = str(refresh)
        url = reverse("authn:api_token_refresh")

        response = self.client.post(url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access_token", response.cookies)

    def test_invalid_body_refresh_returns_400(self):
        url = reverse("authn:api_token_refresh")

        response = self.client.post(
            url, {"refresh": "definitely-not-a-token"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Invalid token.")

    def test_blacklisted_refresh_cookie_is_rejected(self):
        refresh = RefreshToken.for_user(self.user)
        # Blacklisting requires the OutstandingToken row to exist first.
        outstanding, _ = OutstandingToken.objects.get_or_create(
            jti=refresh["jti"],
            defaults={
                "user": self.user,
                "token": str(refresh),
                "created_at": refresh.current_time,
                "expires_at": refresh.current_time + refresh.lifetime,
            },
        )
        BlacklistedToken.objects.get_or_create(token=outstanding)

        self.client.cookies["refresh_token"] = str(refresh)
        url = reverse("authn:api_token_refresh")
        response = self.client.post(url, {}, format="json")

        self.assertIn(
            response.status_code,
            {status.HTTP_400_BAD_REQUEST, status.HTTP_401_UNAUTHORIZED},
        )

    @override_settings(AUTH_EXPOSE_TOKENS_IN_BODY=True)
    def test_expose_tokens_in_body_returns_tokens(self):
        refresh = RefreshToken.for_user(self.user)
        url = reverse("authn:api_token_refresh")

        response = self.client.post(url, {"refresh": str(refresh)}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
