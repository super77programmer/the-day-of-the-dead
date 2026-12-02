# Run Local — PowerShell alternative
# Starts the maths rally on a Windows laptop with no internet.

Write-Host ""
Write-Host "============================================"
Write-Host "  The Day of the Dead — Maths Rally (Local)"
Write-Host "============================================"
Write-Host ""

# Look for a Python interpreter
$py = Get-Command python -ErrorAction SilentlyContinue
if (-not $py) { $py = Get-Command py -ErrorAction SilentlyContinue }
if (-not $py) { $py = Get-Command python3 -ErrorAction SilentlyContinue }

if (-not $py) {
    Write-Host "ERROR: Python was not found on this computer." -ForegroundColor Red
    Write-Host ""
    Write-Host "To install Python:"
    Write-Host "  1. Open the Microsoft Store."
    Write-Host "  2. Search for "Python" and install it."
    Write-Host "  3. Restart this script after installing."
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ("Found Python: " + $py.Source)
Write-Host "Starting local server on port 8000..."
Write-Host ""

# Start the server from this directory (dist/)
$server = Start-Process -FilePath $py.Source -ArgumentList "-m", "http.server", "8000" -PassThru -WindowStyle Hidden

# Wait briefly for the server to start
Start-Sleep -Seconds 2

# Open the default browser at the maths rally page
Start-Process "http://localhost:8000/maths-rally.html"

Write-Host ""
Write-Host "The maths rally should now be open in your browser."
Write-Host "If it did not open, go to: http://localhost:8000/maths-rally.html"
Write-Host ""
Write-Host "Press Ctrl+C to stop the server and close this window."
Read-Host "Press Enter to exit"

# Clean up
Stop-Process -Id $server.Id -ErrorAction SilentlyContinue
