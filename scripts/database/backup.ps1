param(
  [string]$BackupPath
)

$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

if (-not $BackupPath) {
  $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $BackupPath = Join-Path $repoRoot "backups\erp_db-$timestamp.dump"
}

$backupDirectory = Split-Path -Parent $BackupPath
New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null

Push-Location $repoRoot
try {
  docker compose exec -T database sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --file=/tmp/erp_db.dump'
  if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }

  docker compose cp database:/tmp/erp_db.dump $BackupPath
  if ($LASTEXITCODE -ne 0) { throw "Could not copy the backup from the container" }

  docker compose exec -T database rm -f /tmp/erp_db.dump
  if ($LASTEXITCODE -ne 0) { throw "Could not remove the temporary container backup" }
} finally {
  Pop-Location
}

Write-Host "Backup created: $BackupPath"
