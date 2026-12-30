from django.http import HttpResponse

from django.test import RequestFactory, SimpleTestCase, override_settings

from core.middleware.modules.admin_security import (
    AdminAvailabilityMiddleware,
    AdminIPWhitelistMiddleware,
    AdminSessionExpiryMiddleware,
    _get_client_ip,
)


def _ok_response(_request):
    return HttpResponse("ok")


class GetClientIPTest(SimpleTestCase):
    def test_uses_x_forwarded_for_first_entry(self):
        request = RequestFactory().get(
            "/", HTTP_X_FORWARDED_FOR="203.0.113.5, 10.0.0.1"
        )
        self.assertEqual(_get_client_ip(request), "203.0.113.5")

    def test_strips_whitespace_from_forwarded_entry(self):
        request = RequestFactory().get("/", HTTP_X_FORWARDED_FOR="   198.51.100.1  ")
        self.assertEqual(_get_client_ip(request), "198.51.100.1")

    def test_falls_back_to_remote_addr(self):
        request = RequestFactory().get("/", REMOTE_ADDR="127.0.0.1")
        self.assertEqual(_get_client_ip(request), "127.0.0.1")

    def test_returns_empty_string_when_nothing_available(self):
        request = RequestFactory().get("/")
        # Django's RequestFactory sets REMOTE_ADDR to 127.0.0.1 by default;
        # clear it explicitly to exercise the empty fallback.
        request.META.pop("REMOTE_ADDR", None)
        self.assertEqual(_get_client_ip(request), "")


@override_settings(ADMIN_URL_PATH="admin", ADMIN_ALLOWED_IPS=["10.0.0.5"])
class AdminIPWhitelistMiddlewareTest(SimpleTestCase):
    def _middleware(self):
        return AdminIPWhitelistMiddleware(_ok_response)

    def test_allows_non_admin_paths_regardless_of_ip(self):
        mw = self._middleware()
        response = mw(RequestFactory().get("/health/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 200)

    def test_blocks_admin_path_from_non_whitelisted_ip(self):
        mw = self._middleware()
        response = mw(RequestFactory().get("/admin/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 403)
        self.assertIn(b"not authorized", response.content)

    def test_allows_admin_path_from_whitelisted_ip(self):
        mw = self._middleware()
        response = mw(RequestFactory().get("/admin/", REMOTE_ADDR="10.0.0.5"))
        self.assertEqual(response.status_code, 200)

    def test_uses_forwarded_header_when_present(self):
        mw = self._middleware()
        response = mw(
            RequestFactory().get(
                "/admin/",
                REMOTE_ADDR="1.2.3.4",
                HTTP_X_FORWARDED_FOR="10.0.0.5, 1.2.3.4",
            )
        )
        self.assertEqual(response.status_code, 200)

    def test_blocks_nested_admin_paths(self):
        mw = self._middleware()
        response = mw(RequestFactory().get("/admin/login/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 403)


@override_settings(ADMIN_URL_PATH="admin", ADMIN_ALLOWED_IPS=[])
class AdminIPWhitelistMiddlewareEmptyListTest(SimpleTestCase):
    def test_empty_whitelist_allows_all_ips(self):
        """With no IPs configured, the middleware permits everything (dev mode)."""
        mw = AdminIPWhitelistMiddleware(_ok_response)
        response = mw(RequestFactory().get("/admin/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 200)


@override_settings(ADMIN_URL_PATH="admin")
class AdminAvailabilityMiddlewareTest(SimpleTestCase):
    @override_settings(PERSISTENCE_MODE="dynamodb")
    def test_returns_503_for_admin_in_dynamodb_mode(self):
        mw = AdminAvailabilityMiddleware(_ok_response)
        response = mw(RequestFactory().get("/admin/"))
        self.assertEqual(response.status_code, 503)
        self.assertIn("no-store", response["Cache-Control"])

    @override_settings(PERSISTENCE_MODE="dynamodb")
    def test_passes_through_non_admin_paths_in_dynamodb_mode(self):
        mw = AdminAvailabilityMiddleware(_ok_response)
        response = mw(RequestFactory().get("/health/"))
        self.assertEqual(response.status_code, 200)

    @override_settings(PERSISTENCE_MODE="relational")
    def test_passes_through_admin_in_relational_mode(self):
        mw = AdminAvailabilityMiddleware(_ok_response)
        response = mw(RequestFactory().get("/admin/"))
        self.assertEqual(response.status_code, 200)

    @override_settings(PERSISTENCE_MODE="hybrid")
    def test_passes_through_admin_in_hybrid_mode(self):
        mw = AdminAvailabilityMiddleware(_ok_response)
        response = mw(RequestFactory().get("/admin/"))
        self.assertEqual(response.status_code, 200)


@override_settings(ADMIN_URL_PATH="admin", ADMIN_SESSION_COOKIE_AGE=1800)
class AdminSessionExpiryMiddlewareTest(SimpleTestCase):
    class _FakeSession:
        def __init__(self):
            self.expiry = None

        def set_expiry(self, value):
            self.expiry = value

    def test_sets_shorter_expiry_on_admin_paths(self):
        request = RequestFactory().get("/admin/some-view/")
        request.session = self._FakeSession()
        mw = AdminSessionExpiryMiddleware(_ok_response)
        mw(request)
        self.assertEqual(request.session.expiry, 1800)

    def test_ignores_non_admin_paths(self):
        request = RequestFactory().get("/health/")
        request.session = self._FakeSession()
        mw = AdminSessionExpiryMiddleware(_ok_response)
        mw(request)
        self.assertIsNone(request.session.expiry)

    def test_tolerates_request_without_session(self):
        """The middleware must not blow up if SessionMiddleware hasn't run yet."""
        request = RequestFactory().get("/admin/")
        mw = AdminSessionExpiryMiddleware(_ok_response)
        response = mw(request)
        self.assertEqual(response.status_code, 200)
