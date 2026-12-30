from django.conf import settings

from core.dynamodb.runtime.client import get_resource
from .common import (
    _attribute,
    _base_create_kwargs,
    _gsi,
    _key,
    _table_exists,
    _wait_for_table,
)


def _create(name, keys, attributes, indexes=None, wait=True):
    table_name = settings.DYNAMODB_TABLES[name]
    if _table_exists(table_name):
        return False
    kwargs = _base_create_kwargs(table_name, keys, attributes)
    if indexes:
        kwargs["GlobalSecondaryIndexes"] = indexes
    get_resource().create_table(**kwargs)
    if wait:
        _wait_for_table(table_name)
    return True


def create_barcodes_table(wait=True):
    return _create(
        "barcodes",
        [_key("user_id", "HASH"), _key("barcode_uuid", "RANGE")],
        [
            _attribute("user_id"),
            _attribute("barcode_uuid"),
            _attribute("barcode"),
            _attribute("barcode_type"),
            _attribute("time_created"),
        ],
        [
            _gsi("BarcodeValueIndex", [_key("barcode", "HASH")]),
            _gsi(
                "SharedBarcodeTypeIndex",
                [_key("barcode_type", "HASH"), _key("time_created", "RANGE")],
            ),
        ],
        wait,
    )


def create_transactions_table(wait=True):
    return _create(
        "transactions",
        [_key("user_id", "HASH"), _key("sk", "RANGE")],
        [
            _attribute("user_id"),
            _attribute("sk"),
            _attribute("barcode_uuid"),
            _attribute("time_created"),
        ],
        [
            _gsi(
                "BarcodeTransactionIndex",
                [_key("barcode_uuid", "HASH"), _key("time_created", "RANGE")],
            )
        ],
        wait,
    )


def create_user_settings_table(wait=True):
    return _create(
        "user_settings",
        [_key("user_id", "HASH"), _key("sk", "RANGE")],
        [_attribute("user_id"), _attribute("sk")],
        wait=wait,
    )
