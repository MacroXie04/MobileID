from __future__ import annotations

import uuid

from django.utils import timezone

from core.dynamodb.runtime.client import get_table


def _now_iso() -> str:
    return timezone.now().isoformat()


def _table():
    return get_table("transactions")


def _new_item(user_id: int, data: dict) -> dict:
    now = data.get("time_created") or _now_iso()
    item = {
        "user_id": str(user_id),
        "sk": f"TXN#{now}#{uuid.uuid4()}",
        "time_created": now,
    }
    if data.get("barcode_uuid"):
        item["barcode_uuid"] = str(data["barcode_uuid"])
    if data.get("barcode_value"):
        item["barcode_value"] = data["barcode_value"]
    return item


class TransactionWrites:
    @staticmethod
    def create(
        user_id: int,
        barcode_uuid: str = None,
        barcode_value: str = None,
        time_created: str = None,
    ) -> dict:
        item = _new_item(
            user_id,
            {
                "barcode_uuid": barcode_uuid,
                "barcode_value": barcode_value,
                "time_created": time_created,
            },
        )
        _table().put_item(Item=item)
        return item

    @staticmethod
    def bulk_create(items: list[dict], batch_size: int = 25) -> list[dict]:
        created = []
        with _table().batch_writer() as batch:
            for item_data in items:
                item = _new_item(item_data["user_id"], item_data)
                batch.put_item(Item=item)
                created.append(item)
        return created
