from django.contrib.auth.models import User


from django.test import Client, TestCase, override_settings

from django.urls import reverse

from core.models.records import AdminAuditLog


class AdminAuditLogTest(TestCase):
    """Test admin audit logging"""

    def test_admin_audit_log_created_on_post_action(self):
        """Test that admin audit log is created on POST actions"""
        # Clear existing logs
        AdminAuditLog.objects.all().delete()

        # Create staff user
        staff_user = User.objects.create_user(
            username="staff4",
            password="test123",
            is_staff=True,
            is_superuser=True,
        )
        client = Client(REMOTE_ADDR="127.0.0.1")
        client.force_login(staff_user)

        # Perform a POST action (like changing a user)
        # First create a test user to modify
        test_user = User.objects.create_user(username="testuser", password="test123")

        # POST to change the user (this should create an audit log)
        change_url = reverse("admin:auth_user_change", args=[test_user.id])
        response = client.post(
            change_url,
            {
                "username": "testuser",
                "email": "test@example.com",
                "is_active": "on",
                "_save": "Save",
            },
        )
        # Should redirect on success
        self.assertIn(response.status_code, [200, 302])

        # Check that audit log was created for the POST action
        logs = AdminAuditLog.objects.filter(
            user=staff_user, action=AdminAuditLog.CHANGE
        )
        self.assertGreaterEqual(logs.count(), 1)

    @override_settings(ADMIN_ALLOWED_IPS=[])
    def test_admin_audit_log_includes_ip_and_user_agent(self):
        """Test that admin audit log includes IP address and user agent"""
        # Clear existing logs
        AdminAuditLog.objects.all().delete()

        # Create staff user
        staff_user = User.objects.create_user(
            username="staff5",
            password="test123",
            is_staff=True,
            is_superuser=True,
        )
        client = Client(REMOTE_ADDR="192.168.1.100", HTTP_USER_AGENT="TestAgent/1.0")
        client.force_login(staff_user)

        # Perform a POST action to trigger audit logging
        test_user = User.objects.create_user(username="testuser2", password="test123")
        change_url = reverse("admin:auth_user_change", args=[test_user.id])
        client.post(
            change_url,
            {
                "username": "testuser2",
                "email": "test2@example.com",
                "is_active": "on",
                "_save": "Save",
            },
        )

        # Check audit log
        log = AdminAuditLog.objects.filter(user=staff_user).first()
        self.assertIsNotNone(log)
        self.assertEqual(log.ip_address, "192.168.1.100")
        self.assertIn("TestAgent", log.user_agent)
