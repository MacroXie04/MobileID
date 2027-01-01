# Contributing to MobileID

Thank you for contributing. Follow the [Code of Conduct](CODE_OF_CONDUCT.md) and
keep each change focused on a backend, frontend, documentation, or infrastructure
concern.

## Development Setup

Use Python 3.12+, Node.js 20, Yarn 1.22.22, and optionally Docker Desktop.
Detailed instructions are in [Local development](docs/guide/local-development.md).

```bash
cd src
python -m venv .venv
source .venv/bin/activate
python -m pip install --no-deps -r requirements/dev.txt
cp config/env.example local/.env
python bootstrap/manage.py migrate
python bootstrap/manage.py runserver
```

In another terminal:

```bash
cd pages
yarn install
yarn dev
```

## Project Conventions

Read [Coding and change conventions](docs/development/conventions.md) before
moving code or changing public interfaces. Keep feature-specific frontend code in
its feature directory and cross-cutting code in `shared/`. Preserve public feature
entrypoints and configured aliases.

Every first-party text file must be at most 200 lines, every directory must
contain at most 8 direct files, and a directory cannot mix direct files with
subdirectories. The repository root, `pages/`, and `pages/public/` are the three
tool-entry exceptions. Check all three rules with:

```bash
python3 scripts/check_structure.py
```

## Making Changes

1. Create a focused branch from `main`.
2. Use a short, imperative commit subject.
3. Add or update tests for behavior changes.
4. Keep generated migrations and lockfiles consistent with their tools.
5. Update documentation when commands, paths, or behavior change.

## Required Local Checks

Backend:

```bash
cd src
black --check .
ruff check .
flake8 --config config/flake8.ini .
python bootstrap/manage.py makemigrations --check --dry-run
COVERAGE_FILE=local/.coverage coverage run bootstrap/manage.py test -v 2
COVERAGE_FILE=local/.coverage coverage report --fail-under=70
```

Frontend:

```bash
cd pages
yarn prettier --check .
yarn lint
yarn typecheck
yarn test:unit
yarn test:e2e:ci
yarn build
```

Playwright browsers require the one-time setup `npx playwright install --with-deps`.
See [Testing and quality](docs/development/testing.md) for focused test commands.

## Pull Requests

Include a concise summary, affected areas, linked issues, screenshots for UI
changes, and the exact checks run locally. Describe intentional migration changes
explicitly. Respond to review feedback with focused commits and request another
review when ready.

CI runs linting, migration checks, backend and frontend tests, production builds,
dependency scans, CodeQL, and container scanning. See [CI and security](docs/development/ci.md).

## Security and Questions

Follow [SECURITY.md](SECURITY.md) for vulnerabilities instead of opening a public
issue. Use project discussions for questions and the [documentation index](docs/index/README.md)
for architecture, API, configuration, and operations guidance.
