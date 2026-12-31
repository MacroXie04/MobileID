from datetime import timedelta
from decimal import Decimal
from typing import Optional

from boto3.dynamodb.conditions import Attr
from django.utils import timezone

from .base import _now_iso, _table


class FailedLoginOperations:
    @staticmethod
    def get_failed_attempt(username: str) -> Optional[dict]:
        resp = _table().get_item(Key={"pk": f"FAILED#{username}", "sk": "ATTEMPT"})
        return resp.get("Item")

    @staticmethod
    def increment_failed_attempt(
        username: str,
        ip_address: str = None,
        max_attempts: int = 5,
        lockout_duration: timedelta = None,
    ) -> dict:
        now = _now_iso()
        lockout_duration = lockout_duration or timedelta(minutes=30)
        try:
            resp = _table().update_item(
                Key={"pk": f"FAILED#{username}", "sk": "ATTEMPT"},
                UpdateExpression=(
                    "SET attempt_count = attempt_count + :inc, "
                    "last_attempt = :now, ip_address = :ip"
                ),
                ConditionExpression=Attr("pk").exists(),
                ExpressionAttributeValues={
                    ":inc": Decimal("1"),
                    ":now": now,
                    ":ip": ip_address or "",
                },
                ReturnValues="ALL_NEW",
            )
            item = resp.get("Attributes", {})
        except _table().meta.client.exceptions.ConditionalCheckFailedException:
            item = {
                "pk": f"FAILED#{username}",
                "sk": "ATTEMPT",
                "entity_type": "failed_attempt",
                "username": username,
                "ip_address": ip_address or "",
                "attempt_count": Decimal("1"),
                "last_attempt": now,
                "created_at": now,
            }
            _table().put_item(Item=item)

        count = int(item.get("attempt_count", 0))
        if count >= max_attempts and not item.get("locked_until"):
            locked_until = (timezone.now() + lockout_duration).isoformat()
            _table().update_item(
                Key={"pk": f"FAILED#{username}", "sk": "ATTEMPT"},
                UpdateExpression="SET locked_until = :lu",
                ExpressionAttributeValues={":lu": locked_until},
            )
            item["locked_until"] = locked_until
        return item

    @staticmethod
    def reset_failed_attempts(username: str, ip_address: str = None) -> None:
        now = _now_iso()
        _table().put_item(
            Item={
                "pk": f"FAILED#{username}",
                "sk": "ATTEMPT",
                "entity_type": "failed_attempt",
                "username": username,
                "ip_address": ip_address or "",
                "attempt_count": Decimal("0"),
                "last_attempt": now,
                "created_at": now,
            }
        )

    @staticmethod
    def is_account_locked(username: str) -> bool:
        item = FailedLoginOperations.get_failed_attempt(username)
        if not item or not item.get("locked_until"):
            return False
        return item["locked_until"] > _now_iso()
