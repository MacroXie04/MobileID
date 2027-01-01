## Local Development

### Prerequisites

- Python 3.12 or newer.
- Node.js 20.
- Yarn 1.x, currently pinned by `pages/package.json` to Yarn 1.22.22.
- Docker Desktop if you want the full local backend stack.

### Backend Setup

```bash
cd src
python -m venv .venv
source .venv/bin/activate
python -m pip install --no-deps -r requirements/dev.txt
cp config/env.example local/.env
python bootstrap/manage.py migrate
```

### Python Dependency Locks

The `.in` files contain direct dependency ranges. The generated `.txt` files pin
all direct and transitive dependencies for Python 3.12. The `--no-deps` install
option ensures pip uses only these locked packages.

After editing an `.in` file, regenerate both lockfiles with uv and pip-tools
7.7.0. Run the base compile first so shared package versions stay aligned:

```bash
cd src/requirements
uvx --python 3.12 --from pip-tools==7.7.0 \
  pip-compile --annotation-style=line --strip-extras --output-file=base.txt base.in
uvx --python 3.12 --from pip-tools==7.7.0 \
  pip-compile --annotation-style=line --strip-extras --output-file=dev.txt dev.in
```

If you are running against DynamoDB Local outside Docker, set this in `src/.env`:

```bash
DYNAMODB_ENDPOINT_URL=http://localhost:8001
AWS_ACCESS_KEY_ID=local
AWS_SECRET_ACCESS_KEY=local
```

Then create the tables:

```bash
python bootstrap/manage.py create_dynamodb_tables
```

Run the API:

```bash
python bootstrap/manage.py runserver
```

The backend listens at `http://localhost:8000`.

### Frontend Setup

```bash
cd pages
yarn install
yarn dev
```

The SPA listens at `http://localhost:5173`.

### Full Docker Stack

The included Compose file starts Django, Postgres, and DynamoDB Local. On the
first start, build the backend and run setup as separate one-off commands:

```bash
docker compose build backend
docker compose run --rm backend python bootstrap/manage.py migrate --noinput
docker compose run --rm backend python bootstrap/manage.py create_dynamodb_tables
docker compose up
```

Optionally create or update a local administrator with another one-off command:

```bash
docker compose run --rm \
  -e DJANGO_SUPERUSER_USERNAME=admin \
  -e DJANGO_SUPERUSER_EMAIL=admin@example.com \
  -e DJANGO_SUPERUSER_PASSWORD=local-admin-password \
  backend python bootstrap/manage.py initadmin
```

Later starts only need `docker compose up --build`. Useful follow-up commands:

```bash
docker compose logs -f backend
docker compose down
```

Compose exposes:

- Backend: `http://localhost:8000`
- Postgres: `localhost:5432`
- DynamoDB Local: `http://localhost:8001`
