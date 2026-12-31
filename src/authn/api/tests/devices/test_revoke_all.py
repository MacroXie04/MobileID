from datetime import timedelta

from django.contrib.auth.models import User

from django.test import override_settings

from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase


from authn.repositories.facades import SecurityRepository

from authn.api.tests.devices.helpers import _DeviceTestMixin


@override_settings(THROTTLES_ENABLED=False)
class RevokeAllOtherDevicesTests(_DeviceTestMixin, APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(username="revokeall", password="pass123")
        cls.url = reverse("authn:api_devices_revoke_all")

    def setUp(self):
        self.client = APIClient()

    def test_revoke_all_unauthenticated_returns_401(self):
        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_revoke_all_other_devices_success(self):
        refresh1, _ = self._create_session(self.user)
        self._create_session(self.user, time_offset=timedelta(minutes=-10))
        self._create_session(self.user, time_offset=timedelta(minutes=-20))

        self._auth_with_session(self.client, refresh1)
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["revoked_count"], 2)
        self.assertTrue(response.data["success"])

    def test_revoke_all_other_devices_no_others(self):
        refresh, _ = self._create_session(self.user)
        self._auth_with_session(self.client, refresh)

        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["revoked_count"], 0)

    def test_revoke_all_creates_access_token_blacklist_entries(self):
        refresh1, _ = self._create_session(self.user)
        _, token2 = self._create_session(self.user, time_offset=timedelta(minutes=-10))
        _, token3 = self._create_session(self.user, time_offset=timedelta(minutes=-20))

        self._auth_with_session(self.client, refresh1)

        self.client.delete(self.url)

        # Verify that access token blacklist entries were created in DynamoDB
        # for the two revoked sessions (not the current one)
        session_ts_2 = int(token2.created_at.timestamp())
        session_ts_3 = int(token3.created_at.timestamp())
        session_key_2 = f"session_{self.user.id}_{session_ts_2}"
        session_key_3 = f"session_{self.user.id}_{session_ts_3}"
        self.assertTrue(SecurityRepository.is_blacklisted(session_key_2))
        self.assertTrue(SecurityRepository.is_blacklisted(session_key_3))
