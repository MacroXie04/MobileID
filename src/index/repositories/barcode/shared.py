from boto3.dynamodb.conditions import Attr, Key

from .base import _table


def _shared_dynamic_item_matches(
    item: dict,
    *,
    exclude_user_id: int = None,
    gender_setting: str = None,
    cooldown_cutoff: str = None,
) -> bool:
    if not item.get("share_with_others", False):
        return False
    if exclude_user_id is not None and item.get("user_id") == str(exclude_user_id):
        return False
    if gender_setting is not None and item.get("profile_gender") != gender_setting:
        return False
    last_used = item.get("last_used")
    if cooldown_cutoff is not None and last_used and last_used >= cooldown_cutoff:
        return False
    return True


def _query_shared_dynamic_barcodes(
    *,
    exclude_user_id: int = None,
    gender_setting: str = None,
    cooldown_cutoff: str = None,
    limit: int = None,
    page_size: int = None,
) -> list[dict]:
    """Query shared records and stop after enough post-filter matches."""
    if limit is not None and limit <= 0:
        return []

    filter_expr = Attr("share_with_others").eq(True)
    if exclude_user_id is not None:
        filter_expr = filter_expr & Attr("user_id").ne(str(exclude_user_id))
    if gender_setting is not None:
        filter_expr = filter_expr & Attr("profile_gender").eq(gender_setting)
    if cooldown_cutoff is not None:
        filter_expr = filter_expr & (
            Attr("last_used").not_exists() | Attr("last_used").lt(cooldown_cutoff)
        )

    query_kwargs = {
        "IndexName": "SharedBarcodeTypeIndex",
        "KeyConditionExpression": Key("barcode_type").eq("DynamicBarcode"),
        "FilterExpression": filter_expr,
        "ScanIndexForward": False,
    }
    if page_size:
        query_kwargs["Limit"] = page_size

    table = _table()
    items = []
    while True:
        resp = table.query(**query_kwargs)
        for item in resp.get("Items", []):
            if not _shared_dynamic_item_matches(
                item,
                exclude_user_id=exclude_user_id,
                gender_setting=gender_setting,
                cooldown_cutoff=cooldown_cutoff,
            ):
                continue
            items.append(item)
            if limit is not None and len(items) >= limit:
                return items
        last_key = resp.get("LastEvaluatedKey")
        if not last_key:
            return items
        query_kwargs["ExclusiveStartKey"] = last_key
