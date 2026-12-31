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
pip install -r requirements/dev.txt
cp config/env.example local/.env
python bootstrap/manage.py migrate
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

The included Compose file starts Django, Postgres, and DynamoDB Local:

```bash
docker compose up --build
```

Useful follow-up commands:

```bash
docker compose logs -f backend
docker compose exec backend python bootstrap/manage.py createsuperuser
docker compose down
```

Compose exposes:

- Backend: `http://localhost:8000`
- Postgres: `localhost:5432`
- DynamoDB Local: `http://localhost:8001`
