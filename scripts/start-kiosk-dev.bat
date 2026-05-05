@echo off
REM ============================================================================
REM  Centro Nervoso — Launcher de DESENVOLVIMENTO
REM  Departamento de TI / IA Center
REM
REM  Sobe 3 processos em paralelo a partir do terminal:
REM    1. Proxy OpenAI em http://localhost:3001 (reservado, fica ocioso
REM       enquanto a landing/atos não usam IA)
REM    2. Next.js dev server em http://localhost:3000 com hot-reload
REM    3. Chrome em modo kiosk apontando para o site
REM
REM  Use este script para ITERAR (qualquer arquivo salvo = recarrega).
REM  Para apresentação real (build estático otimizado), use start-kiosk.bat.
REM ============================================================================

setlocal
cd /d "%~dp0\.."

echo.
echo  [1/4] Iniciando proxy OpenAI em http://localhost:3001 ...
start "centro-nervoso-proxy" /MIN cmd /c "node scripts/proxy.mjs"

echo  [2/4] Iniciando Next.js dev server (hot-reload) em http://localhost:3000 ...
start "centro-nervoso-dev" /MIN cmd /c "npx next dev"

echo  [3/4] Aguardando servicos subirem (pode levar 5-10s no primeiro boot) ...
powershell -NoProfile -Command "do { try { (Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 1) | Out-Null; (Invoke-WebRequest -Uri http://localhost:3001/health -UseBasicParsing -TimeoutSec 1) | Out-Null; break } catch { Start-Sleep -Milliseconds 500 } } while ($true)"

echo  [4/4] Abrindo Chrome em modo kiosk ...
set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME_EXE%" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME_EXE%" (
  echo  [ERRO] Chrome nao encontrado. Edite CHROME_EXE em start-kiosk-dev.bat.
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
echo  Pronto. Para encerrar tudo:
echo    1. Alt+F4 no Chrome
echo    2. Feche a janela "centro-nervoso-dev"
echo    3. Feche a janela "centro-nervoso-proxy"
echo  Ou rode: scripts\stop-kiosk.bat
endlocal
