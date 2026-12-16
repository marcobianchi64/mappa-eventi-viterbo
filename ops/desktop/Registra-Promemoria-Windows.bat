@echo off
REM Una sola volta: crea attivita pianificate Windows per Atlas (richiede conferma con Sì/No).
setlocal
set "HERE=%~dp0"
set "TASK1=Atlas Collect se necessario (avvio PC)"
set "TASK2=Atlas Collect se necessario (domenica)"

schtasks /Query /TN "%TASK1%" >nul 2>&1
if %ERRORLEVEL%==0 (
  echo Attivita gia presente: %TASK1%
) else (
  schtasks /Create /F /TN "%TASK1%" /SC ONLOGON /DELAY 0003:00 /RL LIMITED /IT ^
    /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"%HERE%chiedi-e-aggiorna.ps1\""
  if errorlevel 1 (
    echo.
    echo Non sono riuscito a creare l'attivita all'avvio.
    echo Prova: tasto destro su questo file - Esegui come amministratore.
    pause
    exit /b 1
  )
  echo Creato: %TASK1% ^(3 minuti dopo l'accesso a Windows^)
)

schtasks /Query /TN "%TASK2%" >nul 2>&1
if %ERRORLEVEL%==0 (
  echo Attivita gia presente: %TASK2%
) else (
  schtasks /Create /F /TN "%TASK2%" /SC WEEKLY /D SUN /ST 10:00 /RL LIMITED /IT ^
    /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"%HERE%chiedi-e-aggiorna.ps1\""
  if errorlevel 1 (
    echo.
    echo Non sono riuscito a creare l'attivita della domenica.
    pause
    exit /b 1
  )
  echo Creato: %TASK2% ^(ogni domenica alle 10:00, se il PC e acceso^)
)

echo.
echo Fatto. Non devi ricordartelo:
echo - alla prima accensione dopo ~4 giorni senza aggiornamento locale compare una domanda Sì/No;
echo - in alternativa la domenica mattina (se il PC e acceso).
echo.
echo GitHub continua il collect notturno anche col PC spento.
echo Per disinstallare: Pianificazione attivita - elimina le voci "Atlas Collect..."
pause