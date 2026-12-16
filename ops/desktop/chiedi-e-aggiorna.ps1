# Chiede conferma (se necessario) ed esegue Riprendi-Automatismi.bat
param(
  [int]$GiorniMinimi = 4,
  [switch]$Forza
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$stampFile = Join-Path $here ".last-atlas-local-sync"
$lockFile = Join-Path $here ".atlas-reminder.lock"
$bat = Join-Path $here "Riprendi-Automatismi.bat"

function Read-LastSync {
  if (-not (Test-Path $stampFile)) { return $null }
  $raw = Get-Content -Raw $stampFile -ErrorAction SilentlyContinue
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  try { return [datetime]::Parse($raw.Trim()) } catch { return $null }
}

$last = Read-LastSync
$now = Get-Date
$needsRun = $Forza.IsPresent

if (-not $needsRun -and $null -ne $last) {
  $age = $now - $last
  if ($age.TotalDays -lt $GiorniMinimi) {
    exit 0
  }
}

if (-not $needsRun) {
  Add-Type -AssemblyName System.Windows.Forms
  $msg = @"
Sono passati almeno $GiorniMinimi giorni dall'ultimo aggiornamento locale di Atlas
(farmacie, cinema ed eventi).

GitHub aggiorna da solo ogni notte, ma alcuni siti funzionano meglio dal tuo PC.

Eseguo ora? (circa 2-5 minuti, serve internet)
"@
  $ans = [System.Windows.Forms.MessageBox]::Show(
    $msg,
    "Atlas — aggiornamento consigliato",
    [System.Windows.Forms.MessageBoxButtons]::YesNo,
    [System.Windows.Forms.MessageBoxIcon]::Question
  )
  if ($ans -ne [System.Windows.Forms.DialogResult]::Yes) {
    exit 0
  }
}

if (Test-Path $lockFile) {
  $lockAge = (Get-Date) - (Get-Item $lockFile).LastWriteTime
  if ($lockAge.TotalHours -lt 2) {
    exit 0
  }
  Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
}
New-Item -ItemType File -Path $lockFile -Force | Out-Null

try {
  $env:ATLAS_NO_PAUSE = "1"
  & cmd.exe /c "`"$bat`""
  exit $LASTEXITCODE
} finally {
  Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
}