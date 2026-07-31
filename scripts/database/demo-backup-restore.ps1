$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$backupPath = Join-Path $repoRoot "backups\week2-restore-demo.dump"
$targetEmail = "student424@example.test"

Push-Location $repoRoot
try {
  $before = (docker compose exec -T database psql -U erp_user -d erp_db -tAc "SELECT count(*) FROM academic.students WHERE lower(email) = lower('$targetEmail');").Trim()
  if ($LASTEXITCODE -ne 0) { throw "Could not read the original student" }
  if ($before -ne "1") { throw "Expected the demo student to exist before backup; found $before" }

  & (Join-Path $PSScriptRoot "backup.ps1") -BackupPath $backupPath

  docker compose exec -T database psql -U erp_user -d erp_db -v ON_ERROR_STOP=1 -c "DELETE FROM academic.students WHERE lower(email) = lower('$targetEmail');"
  if ($LASTEXITCODE -ne 0) { throw "Intentional deletion failed" }

  $afterDelete = (docker compose exec -T database psql -U erp_user -d erp_db -tAc "SELECT count(*) FROM academic.students WHERE lower(email) = lower('$targetEmail');").Trim()
  if ($afterDelete -ne "0") { throw "The intentional deletion was not visible" }
  Write-Host "Intentional deletion confirmed: count = 0"

  & (Join-Path $PSScriptRoot "restore.ps1") -BackupPath $backupPath

  $afterRestore = (docker compose exec -T database psql -U erp_user -d erp_db -tAc "SELECT count(*) FROM academic.students WHERE lower(email) = lower('$targetEmail');").Trim()
  if ($LASTEXITCODE -ne 0) { throw "Could not verify restored data" }
  if ($afterRestore -ne "1") { throw "Restore verification failed; found $afterRestore rows" }

  Write-Host "Restore verified: $targetEmail exists again (count = 1)."
} finally {
  Pop-Location
}
