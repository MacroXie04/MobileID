from django.core.cache import cache

from django.http import HttpResponse

from django.test import RequestFactory, SimpleTestCase, TestCase, override_settings

from core.middleware.modules.admin_security import (
    AdminLoginThrottleMiddleware,
)


def _ok_response(_request):
    return HttpResponse("ok")


class AdminLoginThrottleParseRateTest(SimpleTestCase):
    """_parse_rate handles "5/15min" specially and other standard suffixes."""

    def setUp(self):
        self.mw = AdminLoginThrottleMiddleware(_ok_response)

    def test_parses_fifteen_minute_special_case(self):
        self.assertEqual(self.mw._parse_rate("5/15min"), (5, 900))

    def test_parses_minute_suffix(self):
        self.assertEqual(self.mw._parse_rate("10/1min"), (10, 60))
        self.assertEqual(self.mw._parse_rate("10/5min"), (10, 300))

    def test_parses_hour_suffix(self):
        self.assertEqual(self.mw._parse_rate("100/1hour"), (100, 3600))
        self.assertEqual(self.mw._parse_rate("50/2hour"), (50, 7200))

    def test_parses_day_suffix(self):
        self.assertEqual(self.mw._parse_rate("1000/1day"), (1000, 86400))

    def test_parses_raw_seconds_when_no_suffix(self):
        self.assertEqual(self.mw._parse_rate("5/30"), (5, 30))

    def test_returns_none_tuple_for_empty_string(self):
        self.assertEqual(self.mw._parse_rate(""), (None, None))

    def test_returns_none_tuple_for_none(self):
        self.assertEqual(self.mw._parse_rate(None), (None, None))

    def test_returns_none_tuple_for_malformed_rate(self):
        self.assertEqual(self.mw._parse_rate("not-a-rate"), (None, None))
        self.assertEqual(self.mw._parse_rate("abc/min"), (None, None))


@override_settings(
    ADMIN_URL_PATH="admin",
    REST_FRAMEWORK={"DEFAULT_THROTTLE_RATES": {"admin_login": "2/15min"}},
)
class AdminLoginThrottleMiddlewareTest(TestCase):
    """Cache-backed behavior, so use TestCase (not SimpleTestCase) for isolation."""

    def setUp(self):
        cache.clear()

    def tearDown(self):
        cache.clear()

    def test_allows_non_post_admin_login(self):
        mw = AdminLoginThrottleMiddleware(_ok_response)
        response = mw(RequestFactory().get("/admin/login/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 200)

    def test_allows_post_to_non_login_path(self):
        mw = AdminLoginThrottleMiddleware(_ok_response)
        response = mw(RequestFactory().post("/admin/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 200)

    def test_allows_under_threshold(self):
        mw = AdminLoginThrottleMiddleware(_ok_response)
        for _ in range(2):
            response = mw(RequestFactory().post("/admin/login/", REMOTE_ADDR="1.2.3.4"))
            self.assertEqual(response.status_code, 200)

    def test_throttles_when_threshold_exceeded(self):
        mw = AdminLoginThrottleMiddleware(_ok_response)
        for _ in range(2):
            mw(RequestFactory().post("/admin/login/", REMOTE_ADDR="1.2.3.4"))
        response = mw(RequestFactory().post("/admin/login/", REMOTE_ADDR="1.2.3.4"))
        self.assertEqual(response.status_code, 429)

    def test_throttle_is_per_ip(self):
        mw = AdminLoginThrottleMiddleware(_ok_response)
        # Exhaust first IP
        for _ in range(2):
            mw(RequestFactory().post("/admin/login/", REMOTE_ADDR="1.2.3.4"))
        # A different IP should still be allowed
        response = mw(RequestFactory().post("/admin/login/", REMOTE_ADDR="5.6.7.8"))
        self.assertEqual(response.status_code, 200)

    def test_missing_client_ip_is_not_throttled(self):
        """Without an IP we can't key the counter, so the request passes."""
        mw = AdminLoginThrottleMiddleware(_ok_response)
        request = RequestFactory().post("/admin/login/")
        request.META.pop("REMOTE_ADDR", None)
        response = mw(request)
        self.assertEqual(response.status_code, 200)
