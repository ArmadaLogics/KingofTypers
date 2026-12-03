@echo off
setlocal
cd /d "%~dp0"
set "PORT=8143"
curl.exe -fsS --noproxy "*" --max-time 2 http://127.0.0.1:8143/js/33-ice-mage-dummy.js >nul 2>&1
if not errorlevel 1 goto ready
start "KEYWARD Ice Mage Server" /min node tools\serve.cjs
for /L %%i in (1,1,12) do (
  timeout /t 1 /nobreak >nul
  curl.exe -fsS --noproxy "*" --max-time 2 http://127.0.0.1:8143/js/33-ice-mage-dummy.js >nul 2>&1 && goto ready
)
echo Could not start KEYWARD on port 8143. Check the server window.
pause
exit /b 1
:ready
start "" "http://127.0.0.1:8143/#ice-mage-dummy"
