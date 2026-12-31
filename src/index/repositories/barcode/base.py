from __future__ import annotations

from boto3.dynamodb.conditions import Attr
from django.utils import timezone

from core.dynamodb.runtime.client import get_table

SHARED_DYNAMIC_QUERY_PAGE_SIZE = 50
DASHBOARD_SHARED_BARCODE_LIMIT = 100
PULL_CANDIDATE_LIMIT = 25
UNIQUE_BARCODE_USER_ID = "__barcode_unique__"


class DuplicateBarcodeError(ValueError):
    """Raised when a barcode value already has a uniqueness lock."""


def _now_iso() -> str:
    return timezone.now().isoformat()


def _table():
    return get_table("barcodes")


def _unique_lock_key(barcode_value: str) -> dict:
    return {"user_id": UNIQUE_BARCODE_USER_ID, "barcode_uuid": str(barcode_value)}


def _acquire_unique_barcode_lock(barcode_value: str) -> None:
    try:
        _table().put_item(
            Item={**_unique_lock_key(barcode_value), "created_at": _now_iso()},
            ConditionExpression=Attr("user_id").not_exists(),
        )
    except _table().meta.client.exceptions.ConditionalCheckFailedException as exc:
        raise DuplicateBarcodeError("This barcode already exists") from exc


def _release_unique_barcode_lock(barcode_value: str) -> None:
    _table().delete_item(Key=_unique_lock_key(barcode_value))
