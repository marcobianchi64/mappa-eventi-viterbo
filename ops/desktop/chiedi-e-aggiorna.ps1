# Chiede conferma (se necessario) ed esegue Riprendi-Automatismi.bat
param(
  [int]$GiorniMinimi = 4,
  [switch]$Forza
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$stampUtilities = Join-Path $here ".last-atlas-sync-utilities"
$stampCollect = Join-Path $here ".last-atlas-sync-collect"
$stampLegacy = Join-Path $here ".last-atlas-local-sync"
$lockFile = Join-Path $here ".atlas-reminder.lock"
$bat = Join-Path $here "Riprendi-Automatismi.bat"

function Read-StampFile([string]$path) {
  if (-not (Test-Path $path)) { return $null }
  $raw = Get-Content -Raw $path -ErrorAction SilentlyContinue
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  try { return [datetime]::Parse($raw.Trim()) } catch { return $null }
}

function Get-ComponentSync([string]$componentPath) {
  $dt = Read-StampFile $componentPath
  if ($null -ne $dt) { return $dt }
  return Read-StampFile $stampLegacy
}

function Test-SyncFresh([datetime]$dt) {
  if ($null -eq $dt) { return $false }
  return ((Get-Date) - $dt).TotalDays -lt $GiorniMinimi
}

$needsRun = $Forza.IsPresent

if (-not $needsRun) {
  $utilitiesAt = Get-ComponentSync $stampUtilities
  $collectAt = Get-ComponentSync $stampCollect
  if ((Test-SyncFresh $utilitiesAt) -and (Test-SyncFresh $collectAt)) {
    exit 0
  }
}

if (-not $needsRun) {
  $utilitiesAt = Get-ComponentSync $stampUtilities
  $collectAt = Get-ComponentSync $stampCollect
  $staleUtilities = -not (Test-SyncFresh $utilitiesAt)
  $staleCollect = -not (Test-SyncFresh $collectAt)
  $cosa = if ($staleUtilities -and $staleCollect) {
    "farmacie, cinema ed eventi"
  } elseif ($staleUtilities) {
    "farmacie e cinema"
  } else {
    "eventi dalle fonti automatiche"
  }

  Add-Type -AssemblyName System.Windows.Forms
  $msg = @"
Da almeno $GiorniMinimi giorni non aggiorni dal PC: $cosa.

GitHub aggiorna da solo ogni notte, ma alcuni siti funzionano meglio dal tuo PC.

Eseguo ora l'aggiornamento completo? (circa 2-5 minuti, serve internet)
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