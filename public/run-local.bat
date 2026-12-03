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
::   run-local.bat high           local high-quality preset (recommended on a
::                                discrete GPU laptop such as the RTX 5050)
::   run-local.bat school         school-PC preset: 150-draw ceiling, no shadows,
::                                no bloom, fog despawn at 52 m (classroom PC)
::   run-local.bat laptop         laptop preset: half-res bloom, 260-draw ceiling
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

:: Read the flags. Unknown words are reported rather than silently ignored.
set QUALITY=
set OVERLAY=
set PAGE=rally
for %%A in (%*) do (
    if /i "%%~A"=="high"     set QUALITY=high
    if /i "%%~A"=="adaptive" set QUALITY=adaptive
    if /i "%%~A"=="school"   set QUALITY=school
    if /i "%%~A"=="laptop"   set QUALITY=laptop
    if /i "%%~A"=="auto"     set QUALITY=adaptive
    if /i "%%~A"=="detect"   set QUALITY=detect
    if /i "%%~A"=="gpu"      set QUALITY=detect
    if /i "%%~A"=="perf"     set OVERLAY=1
    if /i "%%~A"=="perf=1"   set OVERLAY=1
    if /i "%%~A"=="rally"    set PAGE=rally
    if /i "%%~A"=="town"     set PAGE=town
    if /i "%%~A"=="none"     set PAGE=none
)
if not defined QUALITY set QUALITY=adaptive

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
