@echo off
:: Run Local — start the maths rally on a Windows laptop with no internet.
:: This script starts a local file server and opens the rally.
::
:: No Python, no Node, no internet, and no admin rights are required.
:: It uses the PowerShell HTTP listener built into Windows 10/11, which binds
:: to localhost only (127.0.0.1) and never touches the network.
::
:: Usage:
::   run-local.bat                adaptive quality (the cloud default)
::   run-local.bat high           local high-quality preset (discrete GPU)
::   run-local.bat detect         pick high only when a discrete GPU is detected
::   run-local.bat low            low-end preset (integrated GPU, weak laptop)
::   run-local.bat perf           add the ?perf=1 frame-rate / draw-call overlay
::   run-local.bat high perf      combine flags in any order
::   run-local.bat page           rally (default), town, or none (no browser)
::
:: Flags can be combined in any order. Unknown words are reported.

setlocal

set "SCRIPT=%~dp0run-local.ps1"

echo.
echo ============================================
echo   The Day of the Dead - Maths Rally (Local)
echo ============================================
echo.

:: Read the flags and pass them straight through to the PowerShell server.
:: The PowerShell script parses them, starts the server, and opens the browser.
set FLAGS=%*
if not defined FLAGS set FLAGS=

:: Prefer PowerShell (built into Windows, no Python needed, no admin rights
:: for a localhost-only listener). Fall back to Python only as a last resort.
where powershell >nul 2>&1
if errorlevel 1 (
    echo PowerShell was not found on this computer.
    echo Looking for Python as a fallback...
    set PY=
    for %%I in (python py python3) do (
        where %%I >nul 2>&1 && if not defined PY set PY=%%I
    )
    if not defined PY (
        echo.
        echo ERROR: Neither PowerShell nor Python was found on this computer.
        echo Copy the dist/ folder to any Windows laptop and run run-local.bat there.
        echo.
        pause
        exit /b 1
    )
    echo Found Python: %PY%
    echo.
    echo NOTE: Python mode requires port 8000 to be free and does not
    echo       fall back to another port if it is already in use.
    echo.
    %PY% -m http.server 8000
    exit /b %RC%
)

echo Using the built-in PowerShell server (no Python, no install, no internet).
echo.
:: Start PowerShell with the same flags, running in this window so the
:: server stays up until you press Ctrl+C.
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %FLAGS%
exit /b %RC%
