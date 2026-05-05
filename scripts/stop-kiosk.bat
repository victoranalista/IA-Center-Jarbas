@echo off
REM Encerra todos os processos do Centro Nervoso (proxy + server + dev + chrome).

echo Matando janelas centro-nervoso-* ...
taskkill /F /FI "WINDOWTITLE eq centro-nervoso-*" >nul 2>&1

echo Liberando portas 3000 e 3001 ...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1

echo Pronto.
