$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$stampFile = Join-Path $here ".last-atlas-local-sync"
(Get-Date).ToUniversalTime().ToString("o") | Set-Content -Path $stampFile -Encoding UTF8