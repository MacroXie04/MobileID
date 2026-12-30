from __future__ import annotations

from typing import Optional

from boto3.dynamodb.conditions import Attr

from core.dynamodb.runtime.client import get_table

_DEFAULTS = {
    "sk": "SETTINGS",
    "active_barcode_uuid": None,
    "associate_user_profile_with_barcode": False,
    "scanner_detection_enabled": False,
    "prefer_front_camera": True,
    "pull_setting": "Disable",
    "pull_gender_setting": "Unknow",
    "barcode_pull_gender_setting": "Unknow",
    "active_barcode_owner_id": None,
}


def _table():
    return get_table("user_settings")


class SettingsBase:
    @staticmethod
    def get(user_id: int) -> Optional[dict]:
        resp = _table().get_item(Key={"user_id": str(user_id), "sk": "SETTINGS"})
        return resp.get("Item")

    @staticmethod
    def get_or_create(user_id: int) -> dict:
        item = SettingsBase.get(user_id)
        if item:
            return item
        item = {"user_id": str(user_id), **_DEFAULTS}
        _table().put_item(
            Item={key: value for key, value in item.items() if value is not None},
            ConditionExpression=Attr("user_id").not_exists(),
        )
        return item

    @staticmethod
    def update(user_id: int, **updates) -> dict:
        if not updates:
            return SettingsBase.get_or_create(user_id)
        set_parts = []
        remove_parts = []
        names = {}
        values = {}
        for index, (key, value) in enumerate(updates.items()):
            alias = f"#k{index}"
            names[alias] = key
            if value is None:
                remove_parts.append(alias)
            else:
                value_alias = f":v{index}"
                set_parts.append(f"{alias} = {value_alias}")
                values[value_alias] = value
        expression = ""
        if set_parts:
            expression = "SET " + ", ".join(set_parts)
        if remove_parts:
            expression += (
                (" " if expression else "") + "REMOVE " + ", ".join(remove_parts)
            )
        kwargs = {
            "Key": {"user_id": str(user_id), "sk": "SETTINGS"},
            "UpdateExpression": expression,
            "ReturnValues": "ALL_NEW",
        }
        if names:
            kwargs["ExpressionAttributeNames"] = names
        if values:
            kwargs["ExpressionAttributeValues"] = values
        return _table().update_item(**kwargs).get("Attributes", {})
