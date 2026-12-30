## Deployment

See [runbook.md](runbook.md) for the production deploy, rollback, and
incident checklist.

Backend deployment basics:

1. Use `DJANGO_SETTINGS_MODULE=core.settings.modules.prod`.
2. Set a real `SECRET_KEY`.
3. Set explicit `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and
   `CSRF_TRUSTED_ORIGINS`.
4. Set a non-default `ADMIN_URL_PATH`.
5. Configure SQL through `DATABASE_URL`, `DATABASE_URL_*`, or discrete DB
   variables.
6. Configure DynamoDB region, table prefix, and IAM permissions.
7. Use `PERSISTENCE_MODE=hybrid`.
8. Run migrations before shifting traffic.
9. Create or verify DynamoDB tables.
10. Gate rollout on `/readyz/`.

Backend container notes:

- `src/Dockerfile` builds a Python 3.12 slim runtime image.
- The runtime runs as a non-root `app` user.
- `src/run.sh` can run migrations, initialize an admin user, optionally create
  DynamoDB tables, and start Gunicorn on port `8080`.
- `CREATE_DYNAMODB_TABLES=true` makes `run.sh` call
  `python bootstrap/manage.py create_dynamodb_tables`.
- `RUN_DATABASE_MIGRATIONS=false` skips runtime migrations.
- `RUN_INITADMIN=false` skips superuser bootstrapping.

Frontend deployment basics:

1. Use `pages/` as the deploy root.
2. Install with Yarn.
3. Set `VITE_API_BASE_URL` to the public backend API origin.
4. Build with `yarn build`.
5. Serve `pages/dist`.
6. Preserve SPA rewrites to `index.html`.

Vercel-specific config lives in `pages/vercel.json`.
