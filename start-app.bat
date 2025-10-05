@echo off
echo Starting Pflege-Kopilot...
echo.

echo Building the app...
call npm run build
if %errorlevel% neq 0 (
    echo Build failed!
    pause
    exit /b 1
)

echo.
echo Starting Electron...
call npx electron .
pause




