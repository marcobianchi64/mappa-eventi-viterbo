@echo off
setlocal EnableExtensions EnableDelayedExpansion
set "DESKTOP=%USERPROFILE%\Desktop"
set "TARGET=%DESKTOP%\Atlas Operazioni"

REM Se lanciato dalla copia sul Desktop, riesegue lo script nel progetto (evita copia su se stesso).
if /I "%~dp0"=="%TARGET%\" (
  if exist "%~dp0atlas-progetto.txt" (
    set /p ATLAS_PROJECT=<"%~dp0atlas-progetto.txt"
    if exist "!ATLAS_PROJECT!\ops\desktop\installa-sul-desktop.bat" (
      call "!ATLAS_PROJECT!\ops\desktop\installa-sul-desktop.bat"
      exit /b !ERRORLEVEL!
    )
  )
  echo.
  echo Non trovo il progetto collegato.
  echo Apri il Prompt dei comandi in mappa-eventi-viterbo e lancia:
  echo   ops\desktop\installa-sul-desktop.bat
  echo.
  pause
  exit /b 1
)

set "ATLAS_PROJECT="
if exist "%~dp0..\..\package.json" (
  for %%I in ("%~dp0..\..") do set "ATLAS_PROJECT=%%~fI"
)
if not defined ATLAS_PROJECT if exist "%~dp0atlas-progetto.txt" (
  set /p ATLAS_PROJECT=<"%~dp0atlas-progetto.txt"
)

if not defined ATLAS_PROJECT (
  echo.
  echo Non trovo il progetto Atlas.
  echo Apri il Prompt dei comandi nella cartella mappa-eventi-viterbo e lancia:
  echo   ops\desktop\installa-sul-desktop.bat
  echo.
  pause
  exit /b 1
)

set "SOURCE=%ATLAS_PROJECT%\ops\desktop\"
if not exist "%SOURCE%APRI-QUESTO.html" (
  echo.
  echo Cartella sorgente non valida:
  echo "%SOURCE%"
  echo Esegui git pull nel progetto e riprova.
  echo.
  pause
  exit /b 1
)

echo Creazione cartella: "%TARGET%"
if not exist "%TARGET%" mkdir "%TARGET%"

echo Copia strumenti da:
echo "%SOURCE%"
xcopy /Y /I "%SOURCE%*" "%TARGET%\"
if errorlevel 1 (
  echo.
  echo Errore durante la copia.
  pause
  exit /b 1
)

echo %ATLAS_PROJECT%> "%TARGET%\atlas-progetto.txt"

echo.
echo Progetto collegato: "%ATLAS_PROJECT%"
echo Fatto. Apri "%TARGET%\APRI-QUESTO.html"
echo.
pause