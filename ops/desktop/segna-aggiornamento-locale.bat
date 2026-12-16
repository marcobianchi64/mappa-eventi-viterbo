@echo off
set "PART=%~1"
if "%PART%"=="" set "PART=full"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0segna-aggiornamento-locale.ps1" -Component %PART%