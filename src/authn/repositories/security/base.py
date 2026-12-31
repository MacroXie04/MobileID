from datetime import datetime

from django.utils import timezone

from core.dynamodb.runtime.client import get_table


def _now_iso() -> str:
    return timezone.now().isoformat()


def _to_epoch(dt: datetime) -> int:
    return int(dt.timestamp())


def _table():
    return get_table("auth_security")
