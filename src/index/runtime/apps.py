from django.apps import AppConfig


class IndexConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "index"

    def ready(self):
        from index.models import records  # noqa: F401
