from __future__ import annotations

import uuid
from decimal import Decimal

from boto3.dynamodb.conditions import Attr

from .base import (
    _acquire_unique_barcode_lock,
    _now_iso,
    _release_unique_barcode_lock,
    _table,
)
from .queries import BarcodeQueries


class BarcodeWrites(BarcodeQueries):
    @staticmethod
    def create(
        user_id: int,
        barcode_value: str,
        barcode_type: str = "Others",
        barcode_uuid: str = None,
        owner_username: str = None,
        share_with_others: bool = False,
        profile_name: str = None,
        profile_info_id: str = None,
        profile_avatar: str = None,
        profile_gender: str = None,
        time_created: str = None,
    ) -> dict:
        bc_uuid = barcode_uuid or str(uuid.uuid4())
        item = {
            "user_id": str(user_id),
            "barcode_uuid": bc_uuid,
            "barcode": barcode_value,
            "barcode_type": barcode_type,
            "share_with_others": share_with_others,
            "time_created": time_created or _now_iso(),
            "total_usage": 0,
            "total_usage_limit": 0,
            "daily_usage_limit": 0,
        }
        optional = {
            "owner_username": owner_username,
            "profile_name": profile_name,
            "profile_info_id": profile_info_id,
            "profile_avatar": profile_avatar,
            "profile_gender": profile_gender,
        }
        item.update({key: value for key, value in optional.items() if value})

        _acquire_unique_barcode_lock(barcode_value)
        try:
            _table().put_item(
                Item=item, ConditionExpression=Attr("user_id").not_exists()
            )
        except Exception:
            _release_unique_barcode_lock(barcode_value)
            raise
        return item

    @staticmethod
    def update(user_id: int, barcode_uuid: str, **updates) -> dict:
        expr_parts = []
        expr_names = {}
        expr_values = {}
        for i, (key, value) in enumerate(updates.items()):
            alias = f"#k{i}"
            val_alias = f":v{i}"
            expr_parts.append(f"{alias} = {val_alias}")
            expr_names[alias] = key
            expr_values[val_alias] = value
        if not expr_parts:
            return {}
        resp = _table().update_item(
            Key={"user_id": str(user_id), "barcode_uuid": str(barcode_uuid)},
            UpdateExpression="SET " + ", ".join(expr_parts),
            ExpressionAttributeNames=expr_names,
            ExpressionAttributeValues=expr_values,
            ReturnValues="ALL_NEW",
        )
        return resp.get("Attributes", {})

    @staticmethod
    def delete(user_id: int, barcode_uuid: str) -> bool:
        existing = BarcodeWrites.get_by_uuid(user_id, barcode_uuid)
        _table().delete_item(
            Key={"user_id": str(user_id), "barcode_uuid": str(barcode_uuid)}
        )
        if existing and existing.get("barcode"):
            _release_unique_barcode_lock(existing["barcode"])
        return True

    @staticmethod
    def increment_usage(user_id: int, barcode_uuid: str) -> None:
        _table().update_item(
            Key={"user_id": str(user_id), "barcode_uuid": str(barcode_uuid)},
            UpdateExpression="SET total_usage = total_usage + :inc, last_used = :now",
            ExpressionAttributeValues={":inc": Decimal("1"), ":now": _now_iso()},
        )
