@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Instal Node.js 22.13+ dan buka kembali file ini.
  pause
  exit /b 1
)
echo.
echo ====================================================
echo BLESS INDUSTRIAL HUB
 echo Browser: http://localhost:3000
echo Untuk berhenti, tekan Ctrl+C di jendela ini.
echo ====================================================
echo.
call npm.cmd start
pause
