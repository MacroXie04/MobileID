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

Backend prerequisites are Python 3.12+ and the dependencies in
`src/requirements/dev.txt`.

```bash
cd src
python -m venv .venv
source .venv/bin/activate
pip install -r requirements/dev.txt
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
`http://localhost:5173`. To start Django, PostgreSQL, and DynamoDB Local together:

```bash
docker compose up --build
```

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
