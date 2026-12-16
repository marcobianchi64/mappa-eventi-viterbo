param(
  [ValidateSet("utilities", "collect", "full")]
  [string]$Component = "full"
)

$here = Split-Path -Parent $MyInvocation.MyCommand.Path

function Write-Stamp([string]$fileName) {
  $path = Join-Path $here $fileName
  (Get-Date).ToUniversalTime().ToString("o") | Set-Content -Path $path -Encoding UTF8
}

switch ($Component) {
  "utilities" { Write-Stamp ".last-atlas-sync-utilities" }
  "collect" { Write-Stamp ".last-atlas-sync-collect" }
  "full" {
    Write-Stamp ".last-atlas-sync-utilities"
    Write-Stamp ".last-atlas-sync-collect"
  }
}