#!/usr/bin/env python3
"""Run Django against disposable SQL and moto DynamoDB test databases."""

import os
import signal
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PASSWORD = "MobileID-e2e-pass!"
USERS = ("e2e_login", "e2e_refresh", "e2e_csrf", "e2e_devices")


def seed_users():
    from authn.services.engine import create_user_profile
    from django.contrib.auth import get_user_model

    for index, username in enumerate(USERS, start=1):
        user = get_user_model().objects.create_user(
            username=username,
            password=PASSWORD,
        )
        create_user_profile(user, username, f"E2E{index:04d}", None)


def stop_server(_signum, _frame):
    raise KeyboardInterrupt


def main():
    sys.path.insert(0, str(ROOT / "src"))
    os.environ["TESTING"] = "True"
    os.environ["DJANGO_SETTINGS_MODULE"] = "e2e_settings"
    os.environ.setdefault("DYNAMODB_TABLE_PREFIX", "MobileID-E2E-")
    signal.signal(signal.SIGTERM, stop_server)

    with tempfile.TemporaryDirectory(prefix="mobileid-e2e-") as directory:
        os.environ["E2E_SQLITE_PATH"] = str(Path(directory) / "test.sqlite3")
        import django

        django.setup()
        from core.runtime.test_runner import DynamoDBTestRunner
        from django.core.management import call_command

        runner = DynamoDBTestRunner(interactive=False, verbosity=1)
        runner.setup_test_environment()
        old_config = None
        try:
            old_config = runner.setup_databases()
            seed_users()
            port = os.getenv("E2E_API_PORT", "8010")
            call_command(
                "runserver",
                f"127.0.0.1:{port}",
                use_reloader=False,
                verbosity=1,
            )
        except KeyboardInterrupt:
            pass
        finally:
            if old_config is not None:
                runner.teardown_databases(old_config)
            runner.teardown_test_environment()


if __name__ == "__main__":
    main()
