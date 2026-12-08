$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "== Unit tests ==" -ForegroundColor Cyan
node --test "test/*.test.mjs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n== Configuration validation ==" -ForegroundColor Cyan
node bin/hackforge.mjs validate
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n== Environment doctor ==" -ForegroundColor Cyan
node bin/hackforge.mjs doctor
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nAll HACKFORGE checks passed." -ForegroundColor Green
