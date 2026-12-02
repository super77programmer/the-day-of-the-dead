@echo off
:: Run Local — start the maths rally on a Windows laptop with no internet.
:: Zero-install: uses the built-in PowerShell HTTP server. No Python or Node needed.

setlocal

set "SCRIPT=%~dp0run-local.ps1"

echo.
echo ============================================
echo   The Day of the Dead — Maths Rally (Local)
echo ============================================
echo.

if not exist "%SCRIPT%" (
    echo ERROR: run-local.ps1 was not found next to this file.
    echo.
    pause
    exit /b 1
)

echo Starting the local server with the built-in PowerShell server...
echo.

:: Run the PowerShell server. -ExecutionPolicy Bypass lets the script run
:: without changing the computer's PowerShell policy.
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
set "RC=%ERRORLEVEL%"

echo.
if not "%RC%"=="0" (
    echo The local server stopped unexpectedly ^(exit code %RC%^).
    echo Check the messages above, then try again.
) else (
    echo The local server has stopped.
)
echo.
pause
exit /b %RC%
