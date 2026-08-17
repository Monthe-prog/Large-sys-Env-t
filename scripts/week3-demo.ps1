$ErrorActionPreference = "Stop"

$BaseUrl = $env:GATEWAY_BASE_URL
if (-not $BaseUrl) {
  $BaseUrl = "http://localhost:8080"
}

function Invoke-Json {
  param (
    [string] $Method,
    [string] $Path,
    [object] $Body,
    [string] $Token
  )

  $Headers = @{}
  if ($Token) {
    $Headers.Authorization = "Bearer $Token"
  }

  $JsonBody = $null
  if ($null -ne $Body) {
    $JsonBody = $Body | ConvertTo-Json
  }

  Invoke-RestMethod "$BaseUrl$Path" -Method $Method -ContentType "application/json" -Headers $Headers -Body $JsonBody
}

Write-Host "Registering student through the API Gateway..."
try {
  Invoke-Json -Method "Post" -Path "/api/v1/auth/register" -Body @{
    name = "Sam Student"
    email = "student@example.test"
    password = "SecurePass!2026"
    role = "student"
  } | Out-Null
} catch {
  if ($_.Exception.Response.StatusCode.value__ -ne 409) {
    throw
  }
}

Write-Host "Logging in through the API Gateway..."
$Login = Invoke-Json -Method "Post" -Path "/api/v1/auth/login" -Body @{
  email = "student@example.test"
  password = "SecurePass!2026"
}
$Token = $Login.token

Write-Host "Calling Academic module through the Gateway..."
$Students = Invoke-Json -Method "Get" -Path "/api/v1/academic/students?q=sam" -Token $Token
$Students | ConvertTo-Json -Depth 6

Write-Host "Calling Academic module without a token to show the Gateway login check..."
try {
  Invoke-Json -Method "Get" -Path "/api/v1/academic/students"
} catch {
  Write-Host "Expected protected route status:" $_.Exception.Response.StatusCode.value__
}

Write-Host "Triggering the 10 requests per minute rate limit..."
1..11 | ForEach-Object {
  try {
    Invoke-RestMethod "$BaseUrl/health" -Headers @{ "x-forwarded-for" = "198.51.100.50" } | Out-Null
    Write-Host "Request $_ allowed"
  } catch {
    Write-Host "Request $_ blocked with status" $_.Exception.Response.StatusCode.value__
  }
}
