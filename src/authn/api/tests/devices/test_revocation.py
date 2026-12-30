from datetime import timedelta

from django.contrib.auth.models import User

from django.test import override_settings

from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase

from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
)


from authn.repositories.facades import SecurityRepository

from authn.api.tests.devices.helpers import _DeviceTestMixin


@override_settings(THROTTLES_ENABLED=False)
class DeviceRevocationTests(_DeviceTestMixin, APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(username="revuser", password="pass123")
        cls.other_user = User.objects.create_user(
            username="otheruser", password="pass123"
        )

    def setUp(self):
        self.client = APIClient()

    def test_revoke_device_unauthenticated_returns_401(self):
        url = reverse("authn:api_device_revoke", args=[999])
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_revoke_device_success(self):
        refresh1, _ = self._create_session(self.user)
        _, token2 = self._create_session(self.user, time_offset=timedelta(minutes=-10))

        self._auth_with_session(self.client, refresh1)
        url = reverse("authn:api_device_revoke", args=[token2.id])
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(BlacklistedToken.objects.filter(token=token2).exists())
        # Verify session access token blacklist entry was created in DynamoDB
        session_ts = int(token2.created_at.timestamp())
        session_key = f"session_{self.user.id}_{session_ts}"
        self.assertTrue(SecurityRepository.is_blacklisted(session_key))

    def test_revoke_device_prevents_revoking_current_session(self):
        refresh, token = self._create_session(self.user)
        self._auth_with_session(self.client, refresh)

        url = reverse("authn:api_device_revoke", args=[token.id])
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Cannot revoke current", response.data["error"])

    def test_revoke_device_not_found_returns_404(self):
        refresh, _ = self._create_session(self.user)
        self._auth_with_session(self.client, refresh)

        url = reverse("authn:api_device_revoke", args=[99999])
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_revoke_device_other_users_token_returns_404(self):
        refresh_mine, _ = self._create_session(self.user)
        _, other_token = self._create_session(
            self.other_user, time_offset=timedelta(minutes=-10)
        )

        self._auth_with_session(self.client, refresh_mine)
        url = reverse("authn:api_device_revoke", args=[other_token.id])
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_revoke_device_already_revoked_returns_400(self):
        refresh1, _ = self._create_session(self.user)
        _, token2 = self._create_session(self.user, time_offset=timedelta(minutes=-10))

        BlacklistedToken.objects.create(token=token2)

        self._auth_with_session(self.client, refresh1)
        url = reverse("authn:api_device_revoke", args=[token2.id])
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("already revoked", response.data["error"])

    def test_revoke_device_via_post_method(self):
        refresh1, _ = self._create_session(self.user)
        _, token2 = self._create_session(self.user, time_offset=timedelta(minutes=-10))

        self._auth_with_session(self.client, refresh1)
        url = reverse("authn:api_device_revoke", args=[token2.id])
        response = self.client.post(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
