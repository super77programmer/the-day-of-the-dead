@echo off
:: Run Local — start the maths rally on a Windows laptop with no internet.
:: This script starts a local file server on port 8000 and opens the rally.

setlocal enabledelayedexpansion

echo.
echo ============================================
echo   The Day of the Dead — Maths Rally (Local)
echo ============================================
echo.

:: Look for a Python interpreter
set PY=
for %%I in (python py python3) do (
    where %%I >nul 2>&1 && if not defined PY set PY=%%I
)

if not defined PY (
    echo ERROR: Python was not found on this computer.
    echo.
    echo To install Python:
    echo  1. Open the Microsoft Store.
    echo  2. Search for "Python" and install it.
    echo  3. Restart this script after installing.
    echo.
    echo Without Python, no local server is available.
    pause
    exit /b 1
)

echo Found Python: %PY%
echo Starting local server on port 8000...
echo.

:: Start the server from this directory (dist/)
start "" /b %PY% -m http.server 8000

:: Wait briefly for the server to start
timeout /t 2 >nul

:: Open the default browser at the maths rally page
start "" "http://localhost:8000/maths-rally.html"

echo.
echo The maths rally should now be open in your browser.
echo If it did not open, go to: http://localhost:8000/maths-rally.html
echo.
echo Press Ctrl+C in the server window to stop.
echo.
pause
