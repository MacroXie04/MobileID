"""
Custom Django test runner that sets up moto-mocked DynamoDB for all tests.
"""

import importlib
from pathlib import Path

from django.test.runner import DiscoverRunner


class DynamoDBTestRunner(DiscoverRunner):
    """Test runner that wraps all tests with moto DynamoDB mocking."""

    def _add_path(self, suite, source_root, path):
        test_files = [path] if path.is_file() else sorted(path.rglob("test_*.py"))
        for test_file in test_files:
            relative = test_file.relative_to(source_root)
            if set(relative.parts) & {".venv", "local", "__pycache__"}:
                continue
            module_name = ".".join(relative.with_suffix("").parts)
            module = importlib.import_module(module_name)
            suite.addTests(self.test_loader.loadTestsFromModule(module))

    def build_suite(self, test_labels, **kwargs):
        suite = self.test_suite()
        source_root = Path(__file__).resolve().parents[2]
        for label in test_labels or ["."]:
            path = source_root / label
            if set(path.relative_to(source_root).parts) & {
                ".venv",
                "local",
                "__pycache__",
            }:
                continue
            if path.is_dir():
                self._add_path(suite, source_root, path)
            elif path.is_file():
                self._add_path(suite, source_root, path)
            else:
                suite.addTests(super().build_suite([label], **kwargs))
        suite.addTests(kwargs.get("extra_tests") or [])
        return suite

    def setup_test_environment(self, **kwargs):
        super().setup_test_environment(**kwargs)

        import os

        os.environ.setdefault("AWS_DEFAULT_REGION", "us-west-2")
        os.environ.setdefault("AWS_ACCESS_KEY_ID", "testing")
        os.environ.setdefault("AWS_SECRET_ACCESS_KEY", "testing")

        from moto import mock_aws

        self._mock_aws = mock_aws()
        self._mock_aws.start()

        # Reset client cache so connections go through moto
        from core.dynamodb.runtime.client import reset

        reset()

        # Create all DynamoDB tables
        from core.dynamodb.runtime.tables import create_all_tables

        create_all_tables(wait=True)

    def teardown_test_environment(self, **kwargs):
        self._mock_aws.stop()

        from core.dynamodb.runtime.client import reset

        reset()

        super().teardown_test_environment(**kwargs)
