@echo off
REM ============================================================================
REM  Centro Nervoso — Launcher de Apresentação
REM  Departamento de TI / IA Center
REM
REM  Pré-requisitos:
REM    - npm run build executado pelo menos uma vez (gera ./out)
REM    - Permissão de microfone concedida ao perfil Chrome (uma vez no ensaio)
REM ============================================================================

setlocal
cd /d "%~dp0\.."

echo.
echo  [1/3] Iniciando servidor estatico em http://localhost:3000 ...
start "centro-nervoso-server" /MIN cmd /c "npx --yes serve out -p 3000 -L"

echo  [2/3] Aguardando servidor subir ...
powershell -NoProfile -Command "do { try { (Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 1) | Out-Null; break } catch { Start-Sleep -Milliseconds 500 } } while ($true)"

echo  [3/3] Abrindo Chrome em modo kiosk ...
set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME_EXE%" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME_EXE%" (
  echo  [ERRO] Chrome nao encontrado. Edite CHROME_EXE em start-kiosk.bat.
  pause
  exit /b 1
)

start "" "%CHROME_EXE%" ^
  --kiosk ^
  --app=http://localhost:3000 ^
  --autoplay-policy=no-user-gesture-required ^
  --no-first-run ^
  --no-default-browser-check ^
  --disable-features=Translate,AutofillServerCommunication ^
  --noerrdialogs ^
  --disable-pinch ^
  --overscroll-history-navigation=0 ^
  --user-data-dir="%~dp0\.chrome-profile"

echo.
echo  Pronto. Para encerrar: feche o Chrome (Alt+F4) e a janela "centro-nervoso-server".
endlocal
