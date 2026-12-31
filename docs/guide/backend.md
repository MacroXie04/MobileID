## Backend

The backend is organized by Django app:

- `core`: project settings, URL routing, health probes, middleware, logging,
  DynamoDB client/table creation, and management commands.
- `authn`: registration, cookie JWT login/refresh/logout, profile APIs, avatar
  APIs, device/session management, throttling, and security repositories.
- `index`: barcode dashboard APIs, barcode generation, dynamic barcode import,
  DynamoDB repositories, serializers, usage-limit logic, transfer parsing, and
  transaction services.

Default local settings are provided by `core.settings.modules.dev`. Production settings
are in `core.settings.modules.prod` and enforce required security configuration.

Backend dependencies:

- Django 5.2
- Django REST framework
- Simple JWT with token blacklist support
- django-cors-headers
- boto3 for DynamoDB
- Pillow for avatar validation/processing
- dj-database-url, mysqlclient, psycopg2-binary for database portability
- gunicorn and whitenoise for production serving

Management commands:

- `python bootstrap/manage.py create_dynamodb_tables`: create required DynamoDB tables,
  GSIs, and TTL configuration.
- `python bootstrap/manage.py initadmin`: create or update a superuser from
  `DJANGO_SUPERUSER_USERNAME`, `DJANGO_SUPERUSER_EMAIL`, and
  `DJANGO_SUPERUSER_PASSWORD`.
