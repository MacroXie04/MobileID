## Configuration

Use `src/config/env.example` as the backend template. Never commit real secrets.

Backend core variables:

| Variable                 | Purpose                                                                 |
| ------------------------ | ----------------------------------------------------------------------- |
| `DEBUG`                  | Enables Django debug mode in development.                               |
| `ENVIRONMENT`            | Environment label such as `development` or `production`.                |
| `DJANGO_SETTINGS_MODULE` | Use `core.settings.modules.dev` locally and `core.settings.modules.prod` in production. |
| `SECRET_KEY`             | Django signing key. Required and must be unique in production.          |
| `TIME_ZONE`              | Server timezone. Defaults to `America/Los_Angeles`.                     |
| `BACKEND_ORIGIN`         | Public backend origin for CSRF and CORS trust.                          |
| `ALLOWED_HOSTS`          | Comma-separated backend hostnames. Required in production.              |
| `CORS_ALLOWED_ORIGINS`   | Comma-separated SPA origins allowed to send credentialed requests.      |
| `CSRF_TRUSTED_ORIGINS`   | Comma-separated origins trusted by Django CSRF.                         |
| `ADMIN_URL_PATH`         | Django admin path. Production must not use `admin`.                     |
| `ADMIN_ALLOWED_IPS`      | Optional comma-separated admin IP allowlist.                            |

Database variables:

| Variable                                                               | Purpose                                                             |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `DB_PROFILE`                                                           | Selects `local`, `gcp`, `aws`, or a custom profile.                 |
| `DATABASE_URL`                                                         | Generic database URL fallback.                                      |
| `DATABASE_URL_LOCAL`                                                   | Local database URL for `DB_PROFILE=local`.                          |
| `DATABASE_URL_GCP`                                                     | GCP database URL for `DB_PROFILE=gcp`.                              |
| `DATABASE_URL_AWS`                                                     | AWS database URL for `DB_PROFILE=aws`.                              |
| `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | Legacy discrete database configuration fallback.                    |
| `DB_CONN_MAX_AGE`                                                      | Persistent connection lifetime in seconds.                          |
| `DB_SSL_MODE`                                                          | Optional SSL mode: empty, `require`, `verify-ca`, or `verify-full`. |
| `DB_SSL_DISABLE_VERIFY`                                                | Optional SSL certificate verification bypass.                       |
| `INSTANCE_CONNECTION_NAME`, `CLOUDSQL_UNIX_SOCKET`                     | Cloud SQL socket configuration.                                     |

DynamoDB variables:

| Variable                                     | Purpose                                                            |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `PERSISTENCE_MODE`                           | Current supported runtime mode is `hybrid`.                        |
| `DYNAMODB_REGION`                            | AWS region for DynamoDB.                                           |
| `DYNAMODB_TABLE_PREFIX`                      | Prefix for table names, default `MobileID-`.                       |
| `DYNAMODB_ENDPOINT_URL`                      | Set for DynamoDB Local; leave empty for AWS.                       |
| `DYNAMODB_BILLING_MODE`                      | Defaults to `PAY_PER_REQUEST`.                                     |
| `DYNAMODB_TABLE_CLASS`                       | Defaults to `STANDARD`.                                            |
| `DYNAMODB_CONNECT_TIMEOUT_SECONDS`           | Botocore connect timeout.                                          |
| `DYNAMODB_READ_TIMEOUT_SECONDS`              | Botocore read timeout.                                             |
| `DYNAMODB_MAX_ATTEMPTS`                      | Botocore retry attempts.                                           |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Optional local/static credentials. Prefer IAM roles in production. |

Auth and security variables:

| Variable                                          | Purpose                                                                         |
| ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `MAX_FAILED_LOGIN_ATTEMPTS`                       | Failed login attempts before lockout.                                           |
| `ACCOUNT_LOCKOUT_DURATION`                        | Account lockout duration in minutes.                                            |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES`               | Access token lifetime.                                                          |
| `JWT_REFRESH_TOKEN_LIFETIME_DAYS`                 | Refresh token lifetime.                                                         |
| `AUTH_EXPOSE_TOKENS_IN_BODY`                      | When false, JWTs are only sent as HttpOnly cookies.                             |
| `DISABLE_THROTTLES`                               | Disables DRF throttles when true. Production defaults to enabled.               |
| `CACHE_BACKEND`, `CACHE_LOCATION`                 | Django cache backend and location. Use shared cache in multi-worker production. |
| `SESSION_COOKIE_SAMESITE`, `CSRF_COOKIE_SAMESITE` | Cookie SameSite settings.                                                       |
| `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`     | Cookie secure flags.                                                            |
| `CSP_DEFAULT_POLICY`                              | Backend Content Security Policy header.                                         |
| `PERMISSIONS_POLICY`                              | Browser permissions policy header.                                              |

Frontend variables:

| Variable                | Purpose                                                   |
| ----------------------- | --------------------------------------------------------- |
| `VITE_API_BASE_URL`     | Public backend API origin for production frontend builds. |
| `VITE_API_BASE_URL_AWS` | Backward-compatible alternate backend origin variable.    |
