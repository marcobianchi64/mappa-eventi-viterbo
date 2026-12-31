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
echo Aggiornamento farmacie e cinema (Pagine Gialle + MYmovies)...
echo Se hai packages\collector\.env con SUPABASE_SERVICE_ROLE_KEY, il turno va anche su Supabase (mappa aggiornata subito).
call npm run sync:utilities
if errorlevel 1 (
  echo Errore sync utilita.
  pause
  exit /b 1
)
call "%~dp0segna-aggiornamento-locale.bat" utilities
echo.
echo Nel log sopra deve comparire la data di OGGI dopo "farmacie di turno per il".
echo Se vedi un avviso 403 o una data vecchia, il turno in mappa resta errato: riprova piu tardi da casa.
echo.
echo Fatto. Ricarica la mappa con Ctrl+F5 (non serve riavviare il dev server).
pause
