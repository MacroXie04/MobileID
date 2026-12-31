from __future__ import annotations

from typing import Optional

from boto3.dynamodb.conditions import Attr, Key

from core.dynamodb.runtime.client import query_all, query_limited
from .base import TransactionWrites, _table


class TransactionQueries(TransactionWrites):
    @staticmethod
    def for_user(
        user_id: int,
        since: str = None,
        until: str = None,
        limit: int = None,
    ) -> list[dict]:
        condition = Key("sk").begins_with("TXN#")
        if since and until:
            condition = Key("sk").between(f"TXN#{since}", f"TXN#{until}")
        elif since:
            condition = Key("sk").gte(f"TXN#{since}")
        elif until:
            condition = Key("sk").lte(f"TXN#{until}")
        kwargs = {
            "KeyConditionExpression": Key("user_id").eq(str(user_id)) & condition,
            "ScanIndexForward": False,
        }
        if limit:
            return query_limited(_table(), limit, **kwargs)
        return query_all(_table(), **kwargs)

    @staticmethod
    def for_barcode(
        barcode_uuid: str,
        since: str = None,
        until: str = None,
        limit: int = None,
    ) -> list[dict]:
        key_expr = Key("barcode_uuid").eq(str(barcode_uuid))
        if since and until:
            key_expr &= Key("time_created").between(since, until)
        elif since:
            key_expr &= Key("time_created").gte(since)
        elif until:
            key_expr &= Key("time_created").lt(until)
        kwargs = {
            "IndexName": "BarcodeTransactionIndex",
            "KeyConditionExpression": key_expr,
            "ScanIndexForward": False,
        }
        if limit:
            return query_limited(_table(), limit, **kwargs)
        return query_all(_table(), **kwargs)

    @staticmethod
    def count_for_barcode_since(barcode_uuid: str, since: str) -> int:
        query_kwargs = {
            "IndexName": "BarcodeTransactionIndex",
            "KeyConditionExpression": (
                Key("barcode_uuid").eq(str(barcode_uuid))
                & Key("time_created").gte(since)
            ),
            "Select": "COUNT",
        }
        total = 0
        while True:
            resp = _table().query(**query_kwargs)
            total += resp.get("Count", 0)
            last_key = resp.get("LastEvaluatedKey")
            if not last_key:
                return total
            query_kwargs["ExclusiveStartKey"] = last_key

    @staticmethod
    def recent_user_barcode_usage(user_id: int, barcode_uuid: str, since: str) -> bool:
        query_kwargs = {
            "KeyConditionExpression": (
                Key("user_id").eq(str(user_id)) & Key("sk").gte(f"TXN#{since}")
            ),
            "FilterExpression": Attr("barcode_uuid").eq(str(barcode_uuid)),
            "ProjectionExpression": "barcode_uuid",
            "ScanIndexForward": False,
        }
        while True:
            resp = _table().query(**query_kwargs)
            if resp.get("Count", 0) > 0:
                return True
            last_key = resp.get("LastEvaluatedKey")
            if not last_key:
                return False
            query_kwargs["ExclusiveStartKey"] = last_key

    @staticmethod
    def recent_user_usage(user_id: int, since: str) -> Optional[dict]:
        resp = _table().query(
            KeyConditionExpression=(
                Key("user_id").eq(str(user_id)) & Key("sk").gte(f"TXN#{since}")
            ),
            Limit=1,
            ScanIndexForward=False,
        )
        items = resp.get("Items", [])
        return items[0] if items else None
