param(
  [ValidateSet("global", "project")]
  [string]$Scope = "global",
  [string]$Target = ".",
  [switch]$RestoreConfig
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$nodeArgs = @((Join-Path $root "scripts\install.mjs"), "--uninstall", "--scope", $Scope, "--target", $Target)
if ($RestoreConfig) { $nodeArgs += "--restore-config" }

& node @nodeArgs
exit $LASTEXITCODE
