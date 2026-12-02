@echo off
:: Run Local — start the maths rally on a Windows laptop with no internet.
:: This script starts a local file server on port 8000 and opens the rally.
::
:: Usage:
::   run-local.bat                adaptive quality (the cloud default)
::   run-local.bat high           local high-quality preset (recommended on a
::                                discrete GPU laptop such as the RTX 5050)
::   run-local.bat school         school-PC preset: 150-draw ceiling, no shadows,
::                                no bloom, fog despawn at 52 m (classroom PC)
::   run-local.bat laptop         laptop preset: half-res bloom, 260-draw ceiling
::   run-local.bat detect         pick high only when a discrete GPU is detected
::   run-local.bat perf           add the ?perf=1 frame-rate / draw-call overlay
::   run-local.bat high perf      combine flags in any order
::   run-local.bat page           also choose the opening page: rally (default),
::                                town, or none to leave the browser closed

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

:: Build the query string, e.g. "?quality=high&perf=1" or "".
set QUERY=
if defined OVERLAY set "QUERY=?quality=%QUALITY%&perf=1"
if not defined OVERLAY if /i not "%QUALITY%"=="adaptive" set "QUERY=?quality=%QUALITY%"

:: Choose the opening page.
if /i "%PAGE%"=="town"  set "TARGET=index.html" else set "TARGET=maths-rally.html"
if /i "%PAGE%"=="none"  set "TARGET="

:: Look for a Python interpreter
set PY=
for %%I in (python py python3) do (
    where %%I >nul 2>&1 && if not defined PY set PY=%%I
)

if not defined PY (
    echo ERROR: Python was not found on this computer.
    echo.
    pause
    exit /b 1
)

echo Found Python: %PY%
set PRESETLABEL=%QUALITY% quality
if defined OVERLAY set "PRESETLABEL=%QUALITY% quality + perf overlay"
echo Preset: %PRESETLABEL%
echo Starting local server on port 8000...
echo.

:: Start the server from this directory (dist/)
start "" /b %PY% -m http.server 8000

:: Wait briefly for the server to start
timeout /t 2 >nul

:: Open the default browser at the chosen page
if defined TARGET start "" "http://localhost:8000/%TARGET%%QUERY%"

echo.
echo The page should now be open in your browser.
if defined TARGET echo   http://localhost:8000/%TARGET%%QUERY%
echo.
echo Other pages you can open by hand:
echo   http://localhost:8000/index.html?quality=%QUALITY%      (the 3D town)
echo   http://localhost:8000/maths-rally.html?quality=%QUALITY% (the rally)
echo Add ^&perf=1 to any of these for the frame-rate and draw-call overlay.
echo.
echo Press Ctrl+C in the server window to stop.

echo.
pause
exit /b %RC%
