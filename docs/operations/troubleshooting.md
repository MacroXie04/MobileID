## Troubleshooting

### Frontend production build fails with missing API base URL

Set `VITE_API_BASE_URL`:

```bash
cd pages
VITE_API_BASE_URL=https://api.example.com yarn build
```

### Browser login works locally but authenticated writes fail

Check that the CSRF cookie is present and that unsafe requests send
`X-CSRFToken`. The shared API client calls `/authn/csrf/` before unsafe methods.
Also verify `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and cookie SameSite
settings for the frontend/backend origin relationship.

### User can log in but sees the pending page

New registrations are inactive. Activate the Django user through the admin or
another admin workflow. Auth deliberately allows inactive users to authenticate
so the frontend can show the pending activation screen.

### Barcode generation returns "No barcode selected."

The user has no active barcode in `UserSettings`, and pull settings did not
select a shared barcode. Use the dashboard to create/select a barcode or enable
pull settings with matching shared dynamic barcode candidates.

### Dashboard is slow

Inspect DynamoDB latency and throttling. The shared dynamic barcode path is
bounded through `SHARED_DYNAMIC_QUERY_PAGE_SIZE`, `DASHBOARD_SHARED_BARCODE_LIMIT`,
and `PULL_CANDIDATE_LIMIT` in `src/index/repositories/barcode_repo.py`.

### `/readyz/` returns 503

Readiness checks SQL, DynamoDB, and cache dependencies. Confirm database
connectivity, DynamoDB table existence/IAM permissions, and cache configuration.
Do not send production traffic to an instance returning 503 from `/readyz/`.

### Production startup exits when `PERSISTENCE_MODE=dynamodb`

That mode is intentionally blocked. The current auth, profile, session, token,
and device-management flows still require SQL. Use `PERSISTENCE_MODE=hybrid`.
