$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

Push-Location $repoRoot
try {
  Write-Host "Student email search plan:"
  docker compose exec -T database psql -U erp_user -d erp_db -c "EXPLAIN (ANALYZE, BUFFERS) SELECT id, registration_number, email FROM academic.students WHERE lower(email) = lower('student42@example.test');"
  if ($LASTEXITCODE -ne 0) { throw "Student index demonstration failed" }

  Write-Host "Employee email search plan:"
  docker compose exec -T database psql -U erp_user -d erp_db -c "EXPLAIN (ANALYZE, BUFFERS) SELECT id, employee_number, email FROM hr.employees WHERE lower(email) = lower('employee42@example.test');"
  if ($LASTEXITCODE -ne 0) { throw "Employee index demonstration failed" }
} finally {
  Pop-Location
}
