from django.contrib.auth.models import User

from django.urls import reverse

from index.repositories.facades import BarcodeRepository, SettingsRepository

from rest_framework import status

from index.api.tests.test_api_dashboard_base import BarcodeDashboardTestBase


class BarcodeDashboardWriteTest(BarcodeDashboardTestBase):

    def test_dashboard_post_update_settings(self):
        """Test updating barcode settings"""
        self._authenticate_user(self.user)

        barcode = BarcodeRepository.create(
            user_id=self.user.id,
            barcode_value="12345678901234",
            barcode_type="DynamicBarcode",
            owner_username=self.user.username,
        )

        url = reverse("index:api_barcode_dashboard")
        data = {
            "barcode": barcode["barcode_uuid"],
            "associate_user_profile_with_barcode": False,
        }

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "success")

        # Check settings were updated
        settings = SettingsRepository.get(self.user.id)
        self.assertEqual(settings["active_barcode_uuid"], barcode["barcode_uuid"])
        self.assertEqual(settings["active_barcode_owner_id"], str(self.user.id))

    def test_dashboard_post_shared_barcode_stores_owner_metadata(self):
        """Selecting a shared barcode stores the owning user for direct lookup."""
        self._authenticate_user(self.user)
        owner = User.objects.create_user(username="shared-owner", password="pass123")
        shared = BarcodeRepository.create(
            user_id=owner.id,
            barcode_value="sharedselect1234",
            barcode_type="DynamicBarcode",
            owner_username=owner.username,
            share_with_others=True,
        )

        url = reverse("index:api_barcode_dashboard")
        response = self.client.post(
            url,
            {"barcode": shared["barcode_uuid"]},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        settings = SettingsRepository.get(self.user.id)
        self.assertEqual(settings["active_barcode_uuid"], shared["barcode_uuid"])
        self.assertEqual(settings["active_barcode_owner_id"], str(owner.id))

    def test_dashboard_put_create_barcode(self):
        """Test creating new barcode"""
        self._authenticate_user(self.user)

        url = reverse("index:api_barcode_dashboard")
        data = {"barcode": "newbarcode123456789"}

        response = self.client.put(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "success")

        # Check barcode was created in DynamoDB
        barcode = BarcodeRepository.get_by_barcode_value("newbarcode123456789")
        self.assertIsNotNone(barcode)
        self.assertEqual(barcode["user_id"], str(self.user.id))
        self.assertEqual(barcode["barcode_type"], "Others")

    def test_dashboard_put_create_dynamic_barcode(self):
        """Test creating dynamic barcode (28 digits)"""
        self._authenticate_user(self.user)

        url = reverse("index:api_barcode_dashboard")
        data = {"barcode": "1234567890123456789012345678"}  # 28 digits

        response = self.client.put(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # Check barcode was created as dynamic with last 14 digits
        barcodes = BarcodeRepository.get_user_barcodes_by_type(
            self.user.id, "DynamicBarcode"
        )
        self.assertTrue(len(barcodes) > 0)
        barcode = barcodes[0]
        self.assertEqual(barcode["barcode"], "56789012345678")  # Last 14 digits
