param(
  [ValidateSet("global", "project")]
  [string]$Scope = "global",
  [string]$Target = ".",
  [switch]$SetDefault,
  [switch]$Force,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$nodeArgs = @((Join-Path $root "scripts\install.mjs"), "--scope", $Scope, "--target", $Target)
if ($SetDefault) { $nodeArgs += "--set-default" }
if ($Force) { $nodeArgs += "--force" }
if ($DryRun) { $nodeArgs += "--dry-run" }

Write-Host "HACKFORGE installer" -ForegroundColor Cyan
& node @nodeArgs
exit $LASTEXITCODE
