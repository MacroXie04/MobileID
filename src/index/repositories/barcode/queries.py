from __future__ import annotations

from typing import Optional

from boto3.dynamodb.conditions import Attr, Key

from core.dynamodb.runtime.client import query_all
from .base import (
    DASHBOARD_SHARED_BARCODE_LIMIT,
    SHARED_DYNAMIC_QUERY_PAGE_SIZE,
    _table,
)
from .shared import _query_shared_dynamic_barcodes


class BarcodeQueries:
    @staticmethod
    def get_by_uuid(user_id: int, barcode_uuid: str) -> Optional[dict]:
        resp = _table().get_item(
            Key={"user_id": str(user_id), "barcode_uuid": str(barcode_uuid)}
        )
        return resp.get("Item")

    @staticmethod
    def get_by_barcode_value(barcode_value: str) -> Optional[dict]:
        resp = _table().query(
            IndexName="BarcodeValueIndex",
            KeyConditionExpression=Key("barcode").eq(barcode_value),
            Limit=1,
        )
        items = resp.get("Items", [])
        return items[0] if items else None

    @staticmethod
    def barcode_exists(barcode_value: str) -> bool:
        resp = _table().query(
            IndexName="BarcodeValueIndex",
            KeyConditionExpression=Key("barcode").eq(barcode_value),
            Select="COUNT",
            Limit=1,
        )
        return resp.get("Count", 0) > 0

    @staticmethod
    def get_user_barcodes(user_id: int) -> list[dict]:
        items = query_all(
            _table(),
            KeyConditionExpression=Key("user_id").eq(str(user_id)),
            ScanIndexForward=False,
        )
        items.sort(key=lambda x: x.get("time_created", ""), reverse=True)
        return items

    @staticmethod
    def get_user_barcodes_by_type(user_id: int, barcode_type: str) -> list[dict]:
        return query_all(
            _table(),
            KeyConditionExpression=Key("user_id").eq(str(user_id)),
            FilterExpression=Attr("barcode_type").eq(barcode_type),
        )

    @staticmethod
    def get_shared_dynamic_barcodes(
        exclude_user_id: int = None,
        limit: int = None,
        page_size: int = None,
    ) -> list[dict]:
        return _query_shared_dynamic_barcodes(
            exclude_user_id=exclude_user_id,
            limit=limit,
            page_size=page_size,
        )

    @staticmethod
    def get_dashboard_barcodes(
        user_id: int,
        shared_limit: int = DASHBOARD_SHARED_BARCODE_LIMIT,
        shared_page_size: int = SHARED_DYNAMIC_QUERY_PAGE_SIZE,
    ) -> list[dict]:
        own = query_all(
            _table(), KeyConditionExpression=Key("user_id").eq(str(user_id))
        )
        shared = BarcodeQueries.get_shared_dynamic_barcodes(
            exclude_user_id=user_id,
            limit=shared_limit,
            page_size=shared_page_size,
        )
        seen = set()
        merged = []
        for item in own + shared:
            key = (item["user_id"], item["barcode_uuid"])
            if key not in seen:
                seen.add(key)
                merged.append(item)
        merged.sort(key=lambda x: x.get("time_created", ""), reverse=True)
        return merged

    @staticmethod
    def get_pull_candidates(
        gender_setting: str,
        exclude_user_id: int,
        cooldown_cutoff: str,
        limit: int = None,
        page_size: int = None,
    ) -> list[dict]:
        return _query_shared_dynamic_barcodes(
            exclude_user_id=exclude_user_id,
            gender_setting=gender_setting,
            cooldown_cutoff=cooldown_cutoff,
            limit=limit,
            page_size=page_size,
        )
