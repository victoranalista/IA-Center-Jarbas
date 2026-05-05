@echo off
REM ============================================================================
REM  Centro Nervoso — Launcher de Apresentacao
REM  Departamento de TI / IA Center
REM
REM  Sobe 3 processos:
REM    1. Proxy OpenAI (localhost:3001) — adiciona CORS para a Realtime API
REM    2. Site estatico (localhost:3000) — serve a build do Next.js
REM    3. Chrome em modo kiosk apontando para o site
REM
REM  Pre-requisitos:
REM    - npm run build executado pelo menos uma vez (gera ./out)
REM    - API key da OpenAI inserida no warm-up uma vez (fica em localStorage)
REM    - Permissao de microfone concedida ao perfil Chrome (uma vez no ensaio)
REM ============================================================================

setlocal
cd /d "%~dp0\.."

echo.
echo  [1/4] Iniciando proxy OpenAI em http://localhost:3001 ...
start "centro-nervoso-proxy" /MIN cmd /c "node scripts/proxy.mjs"

echo  [2/4] Iniciando servidor estatico em http://localhost:3000 ...
start "centro-nervoso-server" /MIN cmd /c "npx --yes serve out -p 3000 -L"

echo  [3/4] Aguardando servicos subirem ...
powershell -NoProfile -Command "do { try { (Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 1) | Out-Null; (Invoke-WebRequest -Uri http://localhost:3001/health -UseBasicParsing -TimeoutSec 1) | Out-Null; break } catch { Start-Sleep -Milliseconds 500 } } while ($true)"

echo  [4/4] Abrindo Chrome em modo kiosk ...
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
  --use-fake-ui-for-media-stream=0 ^
  --user-data-dir="%~dp0\.chrome-profile"

echo.
echo  Pronto. Para encerrar: feche o Chrome (Alt+F4) e as janelas
echo  "centro-nervoso-server" e "centro-nervoso-proxy".
endlocal
