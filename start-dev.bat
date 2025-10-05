@echo off
echo Starting Pflege-Kopilot Development Server...
echo.

echo Starting Vite server...
start /b npx vite --port 5173

echo Waiting for server to start...
timeout /t 3 /nobreak > nul

echo Starting Electron...
set VITE_DEV_SERVER_URL=http://localhost:5173
call npx electron .

pause



