@echo off
if exist "%~dp0atlas-progetto.txt" (
  set /p ATLAS_PROJECT=<"%~dp0atlas-progetto.txt"
) else (
  for %%I in ("%~dp0..\..") do set ATLAS_PROJECT=%%~fI
)
cd /d "%ATLAS_PROJECT%"
if not exist package.json (
  echo Errore: cartella progetto non trovata.
  pause
  exit /b 1
)
echo Scarico aggiornamenti da main...
echo Il file farmacie/cinema locale viene resettato prima del pull
echo ^(lo rigenera Aggiorna-Utilita.bat se serve^).
git restore apps/web/public/data/utilities/viterbo.json 2>nul
git pull origin main
if errorlevel 1 (
  echo.
  echo Pull non riuscito. Se compare ancora un conflitto, chiudi la mappa
  echo ^(finestre npm run dev^) e ripeti, oppure chiedi assistenza in chat.
  pause
  exit /b 1
)
echo.
echo OK. Chiudi le vecchie finestre "npm run dev" ^(porte 5173-5175^)
echo e rilancia Avvia-Mappa.bat cosi carichi il codice aggiornato.
pause