## CI And Security

GitHub Actions workflows:

- `.github/workflows/ci.yml`: primary CI pipeline.
- `.github/workflows/codeql.yml`: CodeQL security analysis.

The primary CI workflow runs:

- Backend lint: Black, Flake8, Ruff.
- Frontend lint: Prettier and ESLint.
- Migration file guard for modified migration files.
- Django missing-migration check and migration application check.
- Django test suite with coverage threshold `70`.
- Frontend unit tests and Playwright E2E tests.
- Backend Docker image build.
- Frontend production build with `VITE_API_BASE_URL`.
- Python security scans with Bandit and Safety.
- Frontend dependency audit.
- Container image scan with Trivy.
- Required Checks summary gate.

Security controls in the application:

- HttpOnly JWT cookies by default.
- CSRF enforcement for unsafe cookie-authenticated requests.
- Token refresh rotation and blacklist after rotation.
- Access token blacklist support for immediate session revocation.
- Login, username, refresh, registration, barcode, profile, and admin throttles.
- Admin URL customization and optional admin IP allowlist.
- Admin login throttling and admin audit middleware.
- Structured JSON logging in production with request IDs.
- CSP, permissions policy, referrer policy, and content-type protections.
- Vercel frontend security headers in `pages/vercel.json`.
