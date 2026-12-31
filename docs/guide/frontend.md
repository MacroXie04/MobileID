## Frontend

The frontend uses Vue 3, Vite, TypeScript, Vue Router, Material Web components,
Axios, Vitest, and Playwright.

Frontend routes:

- `/login`: login screen.
- `/register`: registration screen.
- `/privacy` and `/privacy.html`: privacy page.
- `/pending`: pending activation page for authenticated users who are not active.
- `/`: authenticated MobileID home page.
- `/dashboard`: authenticated barcode dashboard.
- Any unknown route redirects to `/`.

Feature aliases are configured in `pages/config/build/path-aliases.json` and consumed by
Vite, TypeScript, and ESLint:

- `@` -> `pages/src`
- `@app` -> `pages/src/app`
- `@auth` -> `pages/src/features/auth`
- `@barcode` -> `pages/src/features/barcode`
- `@dashboard` -> `pages/src/features/dashboard`
- `@home` -> `pages/src/features/home`
- `@mobile-id` -> `pages/src/features/mobile-id`
- `@profile` -> `pages/src/features/profile`
- `@shared` -> `pages/src/shared`

Frontend API behavior:

- `pages/src/shared/config/config.ts` resolves the API base URL.
- Local development defaults to `http://localhost:8000` when the frontend runs
  on localhost.
- Production builds throw if `VITE_API_BASE_URL` is missing.
- Axios sends credentials and maps Django's `csrftoken` cookie to the
  `X-CSRFToken` header.
- Authenticated API calls can refresh the JWT session and retry requests.
