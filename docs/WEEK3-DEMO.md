# Week 3 Demo - Microservices and API Gateway

Week 3 adds one front door for the ERP: the API Gateway. The gateway receives
the browser or client request, checks the route, applies the rate limit, verifies
JWTs for protected routes, and forwards the request to the correct internal
service.

## Services

| Service | Docker network port | Public host port | Purpose |
| --- | --- | --- | --- |
| `api-gateway` | `8080` | `8080` | Public entry point for all client API requests |
| `auth-service` | `3000` | Not exposed | Registers users, logs them in, and verifies `/me` |
| `academic-service` | `3010` | Not exposed | Serves Academic module students and courses |

## Start the stack

```powershell
docker compose down -v
docker compose up --build
```

Use `http://localhost:8080` for the Week 3 demo.

## Register and log in through the Gateway

```powershell
$baseUrl = "http://localhost:8080"

Invoke-RestMethod "$baseUrl/api/v1/auth/register" -Method Post -ContentType "application/json" -Body (@{
  name = "Sam Student"
  email = "student@example.test"
  password = "SecurePass!2026"
  role = "student"
} | ConvertTo-Json)

$login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType "application/json" -Body (@{
  email = "student@example.test"
  password = "SecurePass!2026"
} | ConvertTo-Json)

$token = $login.token
```

## Show routing to the Academic service

```powershell
Invoke-RestMethod "$baseUrl/api/v1/academic/students?q=sam" -Headers @{
  Authorization = "Bearer $token"
}
```

The response includes `handledBy: academic-service`, proving that the Gateway
accepted the request first and forwarded it to the Academic service.

## Show the login check

```powershell
Invoke-RestMethod "$baseUrl/api/v1/academic/students"
```

Without the JWT, the Gateway returns `401` before forwarding the request.

## Show the rate limit

```powershell
1..11 | ForEach-Object {
  try {
    Invoke-RestMethod "$baseUrl/health" -Headers @{ "x-forwarded-for" = "198.51.100.50" }
  } catch {
    $_.Exception.Response.StatusCode.value__
  }
}
```

The first 10 requests are allowed in the 1-minute window. The 11th request
returns `429`.

## Oral explanation

The Gateway uses the URL prefix to choose the service:

- `/api/v1/auth/...` forwards to the authentication service.
- `/api/v1/academic/...` forwards to the Academic service.

For protected routes, the Gateway reads the `Authorization: Bearer <token>`
header, verifies the JWT signature and expiry using the shared `JWT_SECRET`, and
only then forwards the request. It also passes the verified user id, email, and
role to the module service in internal headers.

The rate limit stores a small in-memory counter per client address. If one
client sends more than 10 requests inside 60 seconds, the Gateway returns `429
Rate limit exceeded` and includes `Retry-After`.
