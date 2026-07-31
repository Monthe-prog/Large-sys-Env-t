# Large System Environment - Weeks 1 and 2

This repository contains the Week 1 authentication service for the team's ERP
project. It includes the Week 1 authentication service and the Week 2
PostgreSQL database for the Academic, Finance, and HR modules.

## Start with Docker (one command)

```bash
docker compose up --build
```

The authentication service will be available at `http://localhost:3000`, and
PostgreSQL will be available at `localhost:5432`. Verify the service with:

```bash
curl http://localhost:3000/health
```

The Docker Compose secret is deliberately suitable only for a classroom demo.
Use a long, random secret supplied through deployment configuration in a real
environment.

The classroom database credentials are `erp_user` /
`week-2-demo-password-change-me` for database `erp_db`. Replace them with
secret-managed values outside the classroom demonstration.

## Run locally

```bash
cd services/auth-service
```

Copy `.env.example` to `.env`, replace the example secret, and run:

```bash
npm start
```

No package download is required. The pinned `bcryptjs` implementation is kept
in `vendor/` with its license so the service can be demonstrated offline.

Run the automated tests with:

```bash
npm test
```

## Examiner demonstration

After starting the container, Windows users can run:

```powershell
.\scripts\demo.ps1
```

The script registers and logs in as both roles, verifies their JWTs against a
shared dashboard, and demonstrates that the Student role cannot access the
Admin-only endpoint. See [docs/WEEK1-DEMO.md](docs/WEEK1-DEMO.md) for the oral
explanation and suggested live rule change.

For Week 2, first start the stack and then run:

```powershell
.\scripts\database\search-index.ps1
.\scripts\database\demo-backup-restore.ps1
```

The ERDs and oral explanation are linked from
[`docs/WEEK2-DEMO.md`](docs/WEEK2-DEMO.md). The backup demonstration creates a
dump, deliberately deletes a student, restores the dump, and verifies that the
student exists again.

Run the Week 2 structural tests without Docker with:

```powershell
py -m unittest discover database\tests -v
```

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Container health check |
| `POST` | `/api/auth/register` | Public | Register with name, email, password, and role |
| `POST` | `/api/auth/login` | Public | Log in and receive a signed JWT |
| `GET` | `/api/auth/me` | JWT | Read the identity represented by the token |
| `GET` | `/api/dashboard` | Admin or Student | Demonstrate shared authenticated access |
| `GET` | `/api/admin` | Admin only | Demonstrate role-based authorization |

The accepted role values are `admin` and `student`.

## Repository workflow

Read [BRANCHING.md](BRANCHING.md) before contributing. The agreed branch naming
rule is actively demonstrated by the Week 1 and Week 2 feature branches.
