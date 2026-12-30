from django.conf import settings

from .barcodes import _create
from .common import _attribute, _enable_ttl, _gsi, _key


def create_admin_audit_table(wait=True):
    return _create(
        "admin_audit",
        [_key("user_id", "HASH"), _key("timestamp", "RANGE")],
        [_attribute("user_id"), _attribute("timestamp"), _attribute("action")],
        [_gsi("ActionIndex", [_key("action", "HASH")])],
        wait,
    )


def create_admin_otp_table(wait=True):
    created = _create(
        "admin_otp",
        [_key("user_id", "HASH"), _key("otp_id", "RANGE")],
        [_attribute("user_id"), _attribute("otp_id"), _attribute("created_at")],
        [_gsi("CreatedAtIndex", [_key("created_at", "HASH")])],
        wait,
    )
    if created:
        _enable_ttl(settings.DYNAMODB_TABLES["admin_otp"], "expires_at")
    return created
