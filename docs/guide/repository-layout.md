## Repository Layout

```text
.
|-- README.md                         # documentation entrypoint
|-- CONTRIBUTING.md                   # contribution workflow
|-- docker-compose.yml                # local Django + Postgres + DynamoDB stack
|-- scripts/check_structure.py        # file and directory limit checker
|-- docs/
|   |-- guide/                        # product, architecture, and setup
|   |-- reference/                    # API, configuration, and persistence
|   |-- development/                  # tests, CI, and conventions
|   |-- index/                        # documentation index
|   `-- operations/                   # deployment, runbook, troubleshooting
|-- pages/                            # Vue/Vite frontend
|   |-- src/
|   |   |-- app/                      # app shell, router, bootstrap
|   |   |-- features/                 # domain modules and their local tests
|   |   |-- shared/                   # shared API, components, and utilities
|   |   `-- test/                     # Vitest setup
|   |-- config/
|   |   |-- build/                    # Vite and path aliases
|   |   |-- lint/                     # ESLint boundaries and rules
|   |   |-- test/                     # Vitest and Playwright
|   |   `-- typescript/               # application, test, and Node configs
|   |-- public/vendor/                # third-party browser libraries
|   |-- tests/e2e/                    # Playwright specs
|   `-- vercel.json                   # SPA rewrite and security headers
`-- src/                              # Django backend
    |-- authn/                        # authentication, profile, devices
    |-- core/                         # settings, health, middleware, DynamoDB
    |-- index/                        # barcode APIs, repositories, services
    |-- config/                       # lint, security, environment templates
    |-- requirements/                 # dependency sources and pip-tools lockfiles
    |-- bootstrap/                    # manage.py and the runtime entrypoint
    |-- deploy/backend/               # Dockerfile and Docker ignore rules
    `-- local/                        # ignored environment, database, and coverage state
```
