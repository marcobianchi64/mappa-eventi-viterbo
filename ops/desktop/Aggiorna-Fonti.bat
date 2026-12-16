@echo off
if exist "%~dp0atlas-progetto.txt" (
  set /p ATLAS_PROJECT=<"%~dp0atlas-progetto.txt"
) else (
  for %%I in ("%~dp0..\..") do set ATLAS_PROJECT=%%~fI
)
cd /d "%ATLAS_PROJECT%"
call npm run collect
if errorlevel 1 (
  echo Errore collect.
  pause
  exit /b 1
)
call "%~dp0segna-aggiornamento-locale.bat" collect
pause
