import logging
from datetime import datetime

from authn.runtime.session_revocation import SESSION_REVOCATION_MATCH_WINDOW_SECONDS
from .base import _now_iso, _table, _to_epoch

logger = logging.getLogger(__name__)

_BATCH_GET_MAX_ATTEMPTS = 3


class BlacklistOperations:
    @staticmethod
    def is_blacklisted(jti: str) -> bool:
        resp = _table().get_item(
            Key={"pk": f"JTI#{jti}", "sk": "BLACKLIST"},
            ProjectionExpression="pk",
        )
        return "Item" in resp

    @staticmethod
    def blacklist_token(jti: str, user_id: int, expires_at: datetime) -> None:
        _table().put_item(
            Item={
                "pk": f"JTI#{jti}",
                "sk": "BLACKLIST",
                "entity_type": "blacklist",
                "jti": jti,
                "user_id": str(user_id),
                "created_at": _now_iso(),
                "expires_at": _to_epoch(expires_at),
            }
        )

    @staticmethod
    def check_session_revocation(
        user_id: int,
        token_iat: int,
        window: int = SESSION_REVOCATION_MATCH_WINDOW_SECONDS,
    ) -> bool:
        from django.conf import settings

        from core.dynamodb.runtime.client import get_resource

        possible_jtis = [
            f"session_{user_id}_{timestamp}"
            for timestamp in range(token_iat - window, token_iat + window + 1)
        ]
        table_name = settings.DYNAMODB_TABLES["auth_security"]
        keys = [{"pk": f"JTI#{jti}", "sk": "BLACKLIST"} for jti in possible_jtis]
        request_items = {table_name: {"Keys": keys, "ProjectionExpression": "pk"}}
        resource = get_resource()
        for _ in range(_BATCH_GET_MAX_ATTEMPTS):
            resp = resource.batch_get_item(RequestItems=request_items)
            if resp.get("Responses", {}).get(table_name, []):
                return True
            unprocessed = resp.get("UnprocessedKeys", {})
            if not unprocessed.get(table_name, {}).get("Keys"):
                return False
            request_items = unprocessed

        logger.warning(
            "Session revocation check has unprocessed keys after %d attempts; "
            "failing closed",
            _BATCH_GET_MAX_ATTEMPTS,
        )
        return True

    @staticmethod
    def blacklist_session(user_id: int, session_key: str, expires_at: datetime) -> None:
        BlacklistOperations.blacklist_token(session_key, user_id, expires_at)
