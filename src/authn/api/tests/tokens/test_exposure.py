from django.core.cache import cache

from django.test import override_settings

from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase

from authn.api.tests.tokens.helpers import User


class LoginViewBodyExposureTest(APITestCase):
    def setUp(self):
        super().setUp()
        self.client = APIClient()
        cache.clear()
        self.user = User.objects.create_user(username="loginbody", password="pw12345!")

    def test_login_returns_tokens_in_body_when_flag_enabled(self):
        url = reverse("authn:api_login")
        with override_settings(AUTH_EXPOSE_TOKENS_IN_BODY=True):
            response = self.client.post(
                url, {"username": "loginbody", "password": "pw12345!"}, format="json"
            )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["message"], "Login successful")

    def test_login_hides_tokens_in_body_by_default(self):
        url = reverse("authn:api_login")
        response = self.client.post(
            url, {"username": "loginbody", "password": "pw12345!"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertIn("access_token", response.cookies)
