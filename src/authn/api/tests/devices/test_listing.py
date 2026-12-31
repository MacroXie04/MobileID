from datetime import timedelta

from django.contrib.auth.models import User

from django.test import override_settings

from django.urls import reverse

from rest_framework import status

from rest_framework.test import APIClient, APITestCase

from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
)


from authn.api.tests.devices.helpers import _DeviceTestMixin


@override_settings(THROTTLES_ENABLED=False)
class DeviceListingTests(_DeviceTestMixin, APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(username="devuser", password="pass123")
        cls.url = reverse("authn:api_devices_list")

    def setUp(self):
        self.client = APIClient()

    def test_list_devices_unauthenticated_returns_401(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_devices_returns_current_session(self):
        refresh, _ = self._create_session(self.user)
        self._auth_with_session(self.client, refresh)

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(response.data["count"], 1)

        current_devices = [d for d in response.data["devices"] if d["is_current"]]
        self.assertEqual(len(current_devices), 1)

    def test_list_devices_multiple_sessions(self):
        # Current session (no offset - iat matches the JWT)
        refresh1, _ = self._create_session(
            self.user,
            user_agent="Chrome/100 (Macintosh; Mac OS X)",
        )
        # Other sessions with shifted timestamps so they don't match current iat
        self._create_session(
            self.user,
            user_agent="Safari/17 (iPhone; CPU iPhone OS 17_0)",
            time_offset=timedelta(minutes=-10),
        )
        self._create_session(
            self.user,
            user_agent="Firefox/120 (X11; Linux x86_64)",
            time_offset=timedelta(minutes=-20),
        )

        self._auth_with_session(self.client, refresh1)

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 3)

        # Verify all expected fields are present
        device = response.data["devices"][0]
        expected_fields = {
            "id",
            "jti",
            "device_name",
            "browser",
            "os",
            "device_type",
            "ip_address",
            "user_agent",
            "created_at",
            "expires_at",
            "last_active",
            "is_current",
        }
        self.assertTrue(expected_fields.issubset(set(device.keys())))

    def test_list_devices_excludes_blacklisted_tokens(self):
        refresh1, _ = self._create_session(self.user)
        refresh2, token2 = self._create_session(
            self.user, time_offset=timedelta(minutes=-10)
        )

        # Blacklist the second session's refresh token
        BlacklistedToken.objects.create(token=token2)

        self._auth_with_session(self.client, refresh1)
        response = self.client.get(self.url)

        jtis = [d["jti"] for d in response.data["devices"]]
        self.assertNotIn(str(refresh2["jti"]), jtis)

    def test_list_devices_marks_current_session_correctly(self):
        refresh1, _ = self._create_session(self.user)
        self._create_session(self.user, time_offset=timedelta(minutes=-10))
        self._create_session(self.user, time_offset=timedelta(minutes=-20))

        self._auth_with_session(self.client, refresh1)
        response = self.client.get(self.url)

        current_devices = [d for d in response.data["devices"] if d["is_current"]]
        non_current = [d for d in response.data["devices"] if not d["is_current"]]
        self.assertEqual(len(current_devices), 1)
        self.assertEqual(len(non_current), 2)

    def test_list_devices_parses_user_agent(self):
        refresh, _ = self._create_session(
            self.user,
            user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        )
        self._auth_with_session(self.client, refresh)

        response = self.client.get(self.url)
        device = response.data["devices"][0]
        self.assertEqual(device["browser"], "Chrome")
        self.assertEqual(device["os"], "macOS")
        self.assertEqual(device["device_type"], "desktop")
