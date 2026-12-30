"""Public table-creation API; implementations are grouped by domain."""

from django.conf import settings

from ..table_definitions.admin import create_admin_audit_table, create_admin_otp_table
from ..table_definitions.auth import (
    create_auth_security_table,
    create_user_profiles_table,
    create_users_table,
    create_webauthn_credentials_table,
)
from ..table_definitions.barcodes import (
    create_barcodes_table,
    create_transactions_table,
    create_user_settings_table,
)


def create_all_tables(wait=True):
    """Create every missing DynamoDB table and return the created names."""
    creators = [
        ("barcodes", create_barcodes_table),
        ("transactions", create_transactions_table),
        ("user_settings", create_user_settings_table),
        ("auth_security", create_auth_security_table),
        ("users", create_users_table),
        ("user_profiles", create_user_profiles_table),
        ("webauthn_credentials", create_webauthn_credentials_table),
        ("admin_audit", create_admin_audit_table),
        ("admin_otp", create_admin_otp_table),
    ]
    return [
        settings.DYNAMODB_TABLES[name]
        for name, creator in creators
        if creator(wait=wait)
    ]


__all__ = [
    "create_all_tables",
    "create_admin_audit_table",
    "create_admin_otp_table",
    "create_auth_security_table",
    "create_barcodes_table",
    "create_transactions_table",
    "create_user_profiles_table",
    "create_user_settings_table",
    "create_users_table",
    "create_webauthn_credentials_table",
]
