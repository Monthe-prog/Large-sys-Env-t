param(
  [string]$BaseUrl = "http://localhost:3000"
)

$ErrorActionPreference = "Stop"
$suffix = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()

function Invoke-JsonPost {
  param([string]$Path, [hashtable]$Body)
  Invoke-RestMethod -Method Post -Uri "$BaseUrl$Path" `
    -ContentType "application/json" -Body ($Body | ConvertTo-Json)
}

Write-Host "Checking the auth service..."
Invoke-RestMethod -Uri "$BaseUrl/health" | ConvertTo-Json

$adminEmail = "admin.$suffix@example.test"
$studentEmail = "student.$suffix@example.test"
$password = "Week1Pass!2026"

Write-Host "Registering Admin and Student..."
Invoke-JsonPost "/api/auth/register" @{
  name = "Ada Admin"; email = $adminEmail; password = $password; role = "admin"
} | ConvertTo-Json -Depth 4
Invoke-JsonPost "/api/auth/register" @{
  name = "Sam Student"; email = $studentEmail; password = $password; role = "student"
} | ConvertTo-Json -Depth 4

Write-Host "Logging in as both roles..."
$adminLogin = Invoke-JsonPost "/api/auth/login" @{
  email = $adminEmail; password = $password
}
$studentLogin = Invoke-JsonPost "/api/auth/login" @{
  email = $studentEmail; password = $password
}

$adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }
$studentHeaders = @{ Authorization = "Bearer $($studentLogin.token)" }

Write-Host "Admin dashboard result:"
Invoke-RestMethod -Uri "$BaseUrl/api/dashboard" -Headers $adminHeaders |
  ConvertTo-Json -Depth 4

Write-Host "Student dashboard result:"
Invoke-RestMethod -Uri "$BaseUrl/api/dashboard" -Headers $studentHeaders |
  ConvertTo-Json -Depth 4

Write-Host "Admin-only result for Admin:"
Invoke-RestMethod -Uri "$BaseUrl/api/admin" -Headers $adminHeaders |
  ConvertTo-Json -Depth 4

Write-Host "Admin-only result for Student (expected HTTP 403):"
try {
  Invoke-RestMethod -Uri "$BaseUrl/api/admin" -Headers $studentHeaders
  throw "Expected the Student request to be forbidden."
} catch {
  if ($_.Exception.Response.StatusCode.value__ -ne 403) { throw }
  Write-Host "403 Forbidden - Student role correctly rejected."
}

Write-Host "Week 1 authentication demo completed successfully."
