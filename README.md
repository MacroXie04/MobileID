# MobileID

MobileID is a Django and Vue monorepo for mobile identification, barcode generation,
profile management, and device-aware authentication workflows.

The backend is a Django REST API in `src/`. The frontend is a Vue 3, Vite, and
TypeScript single-page app in `pages/`. SQL stores users, sessions, profiles, and
authentication state; DynamoDB stores barcodes, transactions, settings, and
security-support data.

## Documentation

- [Documentation index](docs/index/README.md)
- [Architecture](docs/guide/architecture.md)
- [Local development](docs/guide/local-development.md)
- [API reference](docs/reference/api.md)
- [Configuration](docs/reference/configuration.md)
- [Testing and quality](docs/development/testing.md)
- [Deployment and operations](docs/operations/runbook.md)
- [Contributing](CONTRIBUTING.md)

## Quick Start

Backend prerequisites are Python 3.12+ and the locked dependencies in
`src/requirements/dev.txt`.

```bash
cd src
python -m venv .venv
source .venv/bin/activate
python -m pip install --no-deps -r requirements/dev.txt
cp config/env.example local/.env
python bootstrap/manage.py migrate
python bootstrap/manage.py create_dynamodb_tables
python bootstrap/manage.py runserver
```

Frontend prerequisites are Node.js 20 and Yarn 1.22.22.

```bash
cd pages
yarn install
yarn dev
```

The API listens on `http://localhost:8000`; the SPA listens on
`http://localhost:5173`. For the first full Docker startup, build the backend and
run database setup as separate one-off commands. Compose starts the required
dependencies for each `run` command:

```bash
docker compose build backend
docker compose run --rm backend python bootstrap/manage.py migrate --noinput
docker compose run --rm backend python bootstrap/manage.py create_dynamodb_tables
docker compose up
```

To create or update a local administrator, provide all three credentials to a
separate one-off command. Use local-only values in this example:

```bash
docker compose run --rm \
  -e DJANGO_SUPERUSER_USERNAME=admin \
  -e DJANGO_SUPERUSER_EMAIL=admin@example.com \
  -e DJANGO_SUPERUSER_PASSWORD=local-admin-password \
  backend python bootstrap/manage.py initadmin
```

Later starts only need `docker compose up --build`. Production migrations and
administrator initialization are explicit release operations; see the
[runbook](docs/operations/runbook.md#deploy). Application instances default to
`RUN_DATABASE_MIGRATIONS=false` and `RUN_INITADMIN=false`.

## Verification

```bash
python3 scripts/check_structure.py

cd src
black --check .
ruff check .
flake8 --config config/flake8.ini .
COVERAGE_FILE=local/.coverage coverage run bootstrap/manage.py test -v 2
COVERAGE_FILE=local/.coverage coverage report --fail-under=70

cd ../pages
yarn prettier --check .
yarn lint
yarn typecheck
yarn test:unit
yarn test:e2e:ci
yarn build
```

## Repository Constraints

First-party source, configuration, tests, and documentation must satisfy all
three structural rules:

- Every text file is at most 200 lines.
- Every directory contains at most 8 direct files.
- A directory cannot contain both direct files and subdirectories.

The third rule makes parent directories pure grouping nodes and leaf directories
the only file containers. The repository root, `pages/`, and `pages/public/`
retain their tool-required entry files.

Run `python3 scripts/check_structure.py` before submitting changes. The checker
reports the exact files and directories that violate these limits and documents
the narrow exclusions for local state, binary assets, and generated artifacts.

## License

This project is proprietary software. All rights reserved.
