"""Isolated settings for the browser-driven API test server."""

import os
from datetime import timedelta

from core.settings.modules.dev import *  # noqa: F401,F403
from core.settings.modules.dev import REST_FRAMEWORK as BASE_REST_FRAMEWORK
from core.settings.modules.dev import SIMPLE_JWT as BASE_SIMPLE_JWT

SIMPLE_JWT = {
    **BASE_SIMPLE_JWT,
    "ACCESS_TOKEN_LIFETIME": timedelta(
        seconds=int(os.getenv("E2E_ACCESS_TOKEN_SECONDS", "10"))
    ),
}
AUTH_EXPOSE_TOKENS_IN_BODY = False
THROTTLES_ENABLED = False
DISABLE_THROTTLES = True
REST_FRAMEWORK = {
    **BASE_REST_FRAMEWORK,
    "DEFAULT_THROTTLE_CLASSES": [],
    "DEFAULT_THROTTLE_RATES": {},
}
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.environ["E2E_SQLITE_PATH"],
        "TEST": {"NAME": os.environ["E2E_SQLITE_PATH"]},
    }
}
FRONTEND_ORIGIN = os.getenv("E2E_FRONTEND_ORIGIN", "http://127.0.0.1:4176")
CORS_ALLOWED_ORIGINS = [FRONTEND_ORIGIN]
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = [FRONTEND_ORIGIN]
