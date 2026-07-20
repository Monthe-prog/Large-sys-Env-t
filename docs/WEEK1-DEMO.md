# Week 1 examiner guide

## 1. Start from a clean container

```bash
docker compose down --remove-orphans
docker compose up --build
```

In another terminal, run `scripts/demo.ps1` on Windows. The script creates an
Admin and a Student, logs both users in, and calls routes with their JWTs.

The user store is intentionally in memory for Week 1. Starting a fresh
container therefore starts with no users and makes the registration flow easy
to demonstrate. A later database exercise can replace `src/store.js` without
changing the authentication API.

## 2. Explain password protection

The service never stores the submitted password. During registration,
the pinned `bcryptjs` implementation generates a random salt and applies bcrypt
with 12 cost rounds. Only
the resulting one-way hash is stored. During login, bcrypt compares the
submitted password with that stored hash. The original password cannot be
recovered from the hash, and identical passwords normally produce different
hashes because their salts are different.

## 3. Explain how the JWT proves identity

After a successful login, the server creates a JWT containing the user's ID,
name, email, and role. It signs the token with the server's secret and adds an
expiry. On a protected request, the middleware checks the signature and expiry.
Any change to the token makes verification fail. A valid token therefore proves
that this server issued those identity claims, provided the signing secret
remains private.

A JWT is signed, not encrypted. Do not place passwords or other secrets inside
its payload.

## 4. Demonstrate role-based access

- Both Admin and Student can access `/api/dashboard`.
- Only Admin can access `/api/admin`; Student receives HTTP `403 Forbidden`.

Authentication answers "who are you?" with the verified JWT. Authorization
answers "are you allowed to do this?" with the role middleware.

## 5. Suggested live rule change

If the examiner says, "only Admins should see the dashboard," open
`services/auth-service/src/routes/portal.routes.js` and change:

```js
authorize('admin', 'student')
```

to:

```js
authorize('admin')
```

Restart the service. The Admin token will still receive HTTP `200`, while the
Student token will now receive HTTP `403`.
