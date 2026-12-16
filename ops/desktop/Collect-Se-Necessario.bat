@echo off
REM Esegue collect+utilita solo se sono passati diversi giorni (con domanda Sì/No).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0chiedi-e-aggiorna.ps1"
exit /b %ERRORLEVEL%