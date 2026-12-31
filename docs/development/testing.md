## Testing And Quality

Backend checks from `src/`:

```bash
python bootstrap/manage.py makemigrations --check --dry-run
COVERAGE_FILE=local/.coverage coverage run bootstrap/manage.py test -v 2
COVERAGE_FILE=local/.coverage coverage report --fail-under=70
black --check .
flake8 --config config/flake8.ini .
ruff check .
bandit -r authn core index -x '*/tests/*,*/migrations/*' -ll
```

Frontend checks from `pages/`:

```bash
yarn lint
yarn typecheck
yarn test:unit
yarn test:e2e:ci
yarn build
```

Useful focused commands:

```bash
cd pages
yarn test:unit --run src/features/auth/api/authApi.spec.ts
yarn test:e2e:preview
```

Testing locations:

- Backend Django tests live under `src/**/tests/` and selected service packages.
- Barcode service tests live under `src/index/services/**/tests/`.
- Frontend unit tests use `*.spec.ts` and `*.spec.js` under `pages/src`.
- Playwright E2E specs live under `pages/tests/e2e`.
