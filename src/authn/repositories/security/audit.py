import uuid

from boto3.dynamodb.conditions import Key

from core.dynamodb.runtime.client import query_limited
from .base import _now_iso, _table


class AuditOperations:
    @staticmethod
    def create_audit_log(
        username: str,
        user_id: int = None,
        ip_address: str = None,
        user_agent: str = None,
        result: str = None,
        reason: str = None,
        success: bool = False,
    ) -> dict:
        now = _now_iso()
        log_id = str(uuid.uuid4())
        item = {
            "pk": f"AUDIT#{username}",
            "sk": f"LOG#{now}#{log_id}",
            "entity_type": "audit_log",
            "created_at": now,
            "username": username,
            "success": success,
        }
        optional = {
            "user_id": str(user_id) if user_id is not None else None,
            "ip_address": ip_address,
            "user_agent": user_agent,
            "result": result,
            "reason": reason,
        }
        item.update({key: value for key, value in optional.items() if value})
        _table().put_item(Item=item)
        return item

    @staticmethod
    def get_audit_logs_for_user(
        username: str, limit: int = 50, since: str = None
    ) -> list[dict]:
        if since:
            key_expr = Key("pk").eq(f"AUDIT#{username}") & Key("sk").gte(f"LOG#{since}")
        else:
            key_expr = Key("pk").eq(f"AUDIT#{username}") & Key("sk").begins_with("LOG#")
        return query_limited(
            _table(),
            limit,
            KeyConditionExpression=key_expr,
            ScanIndexForward=False,
        )
