from django.conf import settings

from .barcodes import _create
from .common import _attribute, _enable_ttl, _gsi, _key


def create_auth_security_table(wait=True):
    created = _create(
        "auth_security",
        [_key("pk", "HASH"), _key("sk", "RANGE")],
        [
            _attribute("pk"),
            _attribute("sk"),
            _attribute("entity_type"),
            _attribute("created_at"),
        ],
        [
            _gsi(
                "EntityTypeIndex",
                [_key("entity_type", "HASH"), _key("created_at", "RANGE")],
            )
        ],
        wait,
    )
    if created:
        _enable_ttl(settings.DYNAMODB_TABLES["auth_security"], "expires_at")
    return created


def create_users_table(wait=True):
    return _create(
        "users",
        [_key("user_id", "HASH")],
        [_attribute("user_id"), _attribute("username"), _attribute("created_at")],
        [
            _gsi("UsernameIndex", [_key("username", "HASH")]),
            _gsi("CreatedAtIndex", [_key("created_at", "HASH")]),
        ],
        wait,
    )


def create_user_profiles_table(wait=True):
    return _create(
        "user_profiles",
        [_key("user_id", "HASH")],
        [_attribute("user_id"), _attribute("information_id")],
        [_gsi("InformationIdIndex", [_key("information_id", "HASH")])],
        wait,
    )


def create_webauthn_credentials_table(wait=True):
    return _create(
        "webauthn_credentials",
        [_key("user_id", "HASH"), _key("credential_id", "RANGE")],
        [
            _attribute("user_id"),
            _attribute("credential_id"),
            _attribute("created_at"),
        ],
        [
            _gsi("CredentialIdIndex", [_key("credential_id", "HASH")]),
            _gsi("CreatedAtIndex", [_key("created_at", "HASH")]),
        ],
        wait,
    )
