# Large System Environment - Week 1

This repository contains the Week 1 authentication service for the team's ERP
project. It supports user registration, bcrypt password hashing, Admin and
Student roles, JWT login, and role-based route protection.

## Start with Docker (one command)

```bash
docker compose up --build
```

The service will be available at `http://localhost:3000`. Verify it with:

```bash
curl http://localhost:3000/health
```

The Docker Compose secret is deliberately suitable only for a classroom demo.
Use a long, random secret supplied through deployment configuration in a real
environment.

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
rule is actively demonstrated by this work on `feature/week-1-authentication`.
