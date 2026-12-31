## Architecture

The project is split into two deployable applications:

- `src/`: Django 5.2 API, Django admin, REST endpoints, SQL migrations,
  DynamoDB access helpers, backend tests, and the backend Docker image.
- `pages/`: Vue 3 SPA, Vite build pipeline, TypeScript source, Material Web UI,
  Vitest unit tests, Playwright E2E tests, and Vercel SPA rewrite config.

Important runtime boundaries:

- Browser auth uses `access_token`, `refresh_token`, and `csrftoken` cookies.
- Unsafe API methods using cookie JWT auth require CSRF validation.
- Frontend requests go through `pages/src/shared/api/client.ts` and the shared
  Axios client.
- Authenticated feature calls use the auth refresh wrapper from `@auth`.
- Production frontend builds must set `VITE_API_BASE_URL`.
- Production Django uses `core.settings.modules.prod` and must keep
  `PERSISTENCE_MODE=hybrid`; full DynamoDB-only production mode is explicitly
  blocked by the current runtime.
