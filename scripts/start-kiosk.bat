@echo off
REM ============================================================================
REM  Centro Nervoso — Launcher de PRODUCAO (build estatico otimizado)
REM
REM  Pre-requisito: npm run build ja executado (gera ./out)
REM  Para iterar com hot-reload, use: npm run kiosk:dev
REM ============================================================================

setlocal
cd /d "%~dp0\.."

if not exist "out\index.html" (
  echo.
  echo  AVISO: pasta out/ nao encontrada. Rodando build agora ...
  call npm run build
  if errorlevel 1 (
    echo.
    echo  Build falhou. Corrija os erros e tente de novo.
    pause
    exit /b 1
  )
)

echo.
echo  Verificando portas 3000 e 3001 ...
powershell -NoProfile -Command "$a=Test-NetConnection 127.0.0.1 -Port 3000 -InformationLevel Quiet -WarningAction SilentlyContinue; $b=Test-NetConnection 127.0.0.1 -Port 3001 -InformationLevel Quiet -WarningAction SilentlyContinue; if ($a -or $b) { Write-Host '  AVISO: portas 3000/3001 ja em uso. Rode npm run kiosk:stop primeiro.' -ForegroundColor Yellow; exit 1 }"
if errorlevel 1 (
  echo.
  echo  Use:    npm run kiosk:stop
  echo  Depois: npm run kiosk
  pause
  exit /b 1
)

echo  [1/4] Iniciando proxy OpenAI em http://localhost:3001 ...
start "centro-nervoso-proxy" /MIN cmd /c "node scripts\proxy.mjs"

echo  [2/4] Iniciando servidor estatico em http://localhost:3000 ...
start "centro-nervoso-server" /MIN cmd /c "npx --yes serve out -p 3000 -L"

echo  [3/4] Aguardando servicos subirem (max 30s) ...
powershell -NoProfile -Command "function Test-Port { param([int]$P) try { $c=New-Object System.Net.Sockets.TcpClient; $iar=$c.BeginConnect('127.0.0.1',$P,$null,$null); $ok=$iar.AsyncWaitHandle.WaitOne(300); $c.Close(); return $ok } catch { return $false } }; $deadline=(Get-Date).AddSeconds(30); while ((Get-Date) -lt $deadline) { if ((Test-Port 3000) -and (Test-Port 3001)) { exit 0 }; Start-Sleep -Milliseconds 400 }; Write-Host '  ERRO: timeout esperando 3000/3001' -ForegroundColor Red; exit 1"
if errorlevel 1 (
  echo.
  echo  Algo nao subiu. Confira as janelas centro-nervoso-* minimizadas.
  pause
  exit /b 1
)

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
  --user-data-dir="%~dp0\.chrome-profile"

echo.
echo  Pronto. Para encerrar tudo:    npm run kiosk:stop
endlocal
