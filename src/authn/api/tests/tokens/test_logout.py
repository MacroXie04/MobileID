from django.core.cache import cache


from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase

from authn.api.tests.tokens.helpers import User

from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
)

from rest_framework_simplejwt.tokens import RefreshToken


class LogoutViewTest(APITestCase):
    def setUp(self):
        super().setUp()
        self.client = APIClient()
        cache.clear()
        self.user = User.objects.create_user(username="bye", password="pw")

    def test_logout_clears_auth_cookies(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["refresh_token"] = str(refresh)
        self.client.cookies["access_token"] = str(refresh.access_token)

        url = reverse("authn:api_logout")
        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Cleared cookies have an empty value with max-age 0.
        self.assertEqual(response.cookies["access_token"].value, "")
        self.assertEqual(response.cookies["refresh_token"].value, "")

    def test_logout_blacklists_refresh_token_when_present(self):
        refresh = RefreshToken.for_user(self.user)
        # Authenticate the request via the access_token cookie; logout is an
        # authenticated endpoint.
        self.client.cookies["access_token"] = str(refresh.access_token)
        self.client.cookies["refresh_token"] = str(refresh)

        url = reverse("authn:api_logout")
        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            BlacklistedToken.objects.filter(token__jti=refresh["jti"]).exists()
        )

    def test_logout_without_refresh_cookie_still_succeeds(self):
        refresh = RefreshToken.for_user(self.user)
        self.client.cookies["access_token"] = str(refresh.access_token)

        url = reverse("authn:api_logout")
        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["message"], "Logged out")
