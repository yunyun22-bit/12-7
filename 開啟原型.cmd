@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo 找不到 Node.js。請先安裝 Node.js，然後再開啟此檔案。
  pause
  exit /b 1
)

start "中央交友預覽伺服器" /min cmd /c "node scripts\serve.mjs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173/"
echo 預覽網址：http://127.0.0.1:4173/
echo 關閉最小化的「中央交友預覽伺服器」視窗即可停止預覽。
pause
