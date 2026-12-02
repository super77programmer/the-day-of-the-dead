# Run Local — PowerShell alternative
# Starts the maths rally on a Windows laptop with no internet.
#
# Usage:
#   .\run-local.ps1                 adaptive quality (the cloud default)
#   .\run-local.ps1 high            local high-quality preset (discrete GPU)
#   .\run-local.ps1 detect          pick high only when a discrete GPU is detected
#   .\run-local.ps1 high perf       add the ?perf=1 frame-rate overlay
#   .\run-local.ps1 high town       open the 3D town instead of the rally
#
# Flags can be combined in any order. `none` leaves the browser closed.

[CmdletBinding()]
param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Flags
)

$quality = 'adaptive'
$overlay = $false
$page = 'rally'
foreach ($flag in $Flags) {
    switch -Regex ($flag.ToLowerInvariant()) {
        '^(high|adaptive|auto|detect|gpu)$' {
            $quality = if ($flag -in @('auto', 'adaptive')) { 'adaptive' } elseif ($flag -in @('gpu', 'detect')) { 'detect' } else { 'high' }
        }
        '^perf(=1)?$' { $overlay = $true }
        '^(rally|town|none)$' { $page = $flag.ToLowerInvariant() }
        default { Write-Host ("Ignoring unknown flag: " + $flag) -ForegroundColor Yellow }
    }
}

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

$query = @("quality=$quality")
if ($overlay) { $query += 'perf=1' }
$query = '?' + ($query -join '&')
$target = switch ($page) { 'town' { 'index.html' } 'none' { $null } default { 'maths-rally.html' } }

Write-Host ("Found Python: " + $py.Source)
Write-Host ("Quality preset: " + $quality + $(if ($overlay) { ' (plus perf overlay)' } else { '' }))
Write-Host "Starting local server on port 8000..."
Write-Host ""

# Start the server from this directory (dist/)
$server = Start-Process -FilePath $py.Source -ArgumentList "-m", "http.server", "8000" -PassThru -WindowStyle Hidden

# Wait briefly for the server to start
Start-Sleep -Seconds 2

# Open the default browser at the chosen page
if ($target) {
    Start-Process ("http://localhost:8000/" + $target + $query)
    Write-Host ""
    Write-Host ("The page should now be open: http://localhost:8000/" + $target + $query)
} else {
    Write-Host ""
    Write-Host ("Server ready: http://localhost:8000/" + $target + $query)
}
Write-Host ""
Write-Host "Other pages you can open by hand:"
Write-Host ("  http://localhost:8000/index.html?quality=" + $quality)
Write-Host ("  http://localhost:8000/maths-rally.html?quality=" + $quality)
Write-Host "Add &perf=1 to either for the frame-rate and draw-call overlay."
Write-Host ""
Write-Host "Press Ctrl+C to stop the server and close this window."
Read-Host "Press Enter to exit"

# Clean up
Stop-Process -Id $server.Id -ErrorAction SilentlyContinue
