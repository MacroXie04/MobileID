from django.conf import settings

from core.dynamodb.runtime.client import get_resource


def _table_exists(table_name):
    resource = get_resource()
    try:
        resource.Table(table_name).load()
        return True
    except resource.meta.client.exceptions.ResourceNotFoundException:
        return False


def _wait_for_table(table_name):
    get_resource().Table(table_name).wait_until_exists()


def _base_create_kwargs(table_name, key_schema, attribute_definitions):
    kwargs = {
        "TableName": table_name,
        "KeySchema": key_schema,
        "AttributeDefinitions": attribute_definitions,
        "BillingMode": settings.DYNAMODB_BILLING_MODE,
        "TableClass": settings.DYNAMODB_TABLE_CLASS,
    }
    if settings.DYNAMODB_BILLING_MODE != "PAY_PER_REQUEST":
        kwargs["ProvisionedThroughput"] = {
            "ReadCapacityUnits": settings.DYNAMODB_READ_CAPACITY_UNITS,
            "WriteCapacityUnits": settings.DYNAMODB_WRITE_CAPACITY_UNITS,
        }
    return kwargs


def _gsi(index_name, key_schema):
    gsi = {
        "IndexName": index_name,
        "KeySchema": key_schema,
        "Projection": {"ProjectionType": "ALL"},
    }
    if settings.DYNAMODB_BILLING_MODE != "PAY_PER_REQUEST":
        gsi["ProvisionedThroughput"] = {
            "ReadCapacityUnits": settings.DYNAMODB_READ_CAPACITY_UNITS,
            "WriteCapacityUnits": settings.DYNAMODB_WRITE_CAPACITY_UNITS,
        }
    return gsi


def _enable_ttl(table_name, attribute_name):
    get_resource().meta.client.update_time_to_live(
        TableName=table_name,
        TimeToLiveSpecification={"Enabled": True, "AttributeName": attribute_name},
    )


def _attribute(name, attribute_type="S"):
    return {"AttributeName": name, "AttributeType": attribute_type}


def _key(name, key_type):
    return {"AttributeName": name, "KeyType": key_type}
