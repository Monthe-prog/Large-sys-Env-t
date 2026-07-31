param(
  [Parameter(Mandatory = $true)]
  [string]$BackupPath
)

$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$resolvedBackup = (Resolve-Path -LiteralPath $BackupPath).Path

Push-Location $repoRoot
try {
  docker compose cp $resolvedBackup database:/tmp/erp_db.dump
  if ($LASTEXITCODE -ne 0) { throw "Could not copy the backup into the container" }

  docker compose exec -T database sh -c 'dropdb --if-exists --force -U "$POSTGRES_USER" "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB" && pg_restore --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB" /tmp/erp_db.dump'
  if ($LASTEXITCODE -ne 0) { throw "Database restore failed" }

  docker compose exec -T database rm -f /tmp/erp_db.dump
  if ($LASTEXITCODE -ne 0) { throw "Could not remove the temporary container backup" }
} finally {
  Pop-Location
}

Write-Host "Database restored from: $resolvedBackup"
