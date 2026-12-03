# Run Local — PowerShell alternative
# Starts the maths rally on a Windows laptop with no internet.
#
# Usage:
#   .\run-local.ps1                 adaptive quality (the cloud default)
#   .\run-local.ps1 high            local high-quality preset (discrete GPU)
#   .\run-local.ps1 school          school-PC preset: 150-draw ceiling, no shadows, no bloom
#   .\run-local.ps1 laptop          laptop preset: half-res bloom, 260-draw ceiling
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

$ErrorActionPreference = 'Stop'

Write-Host ''
Write-Host '============================================'
Write-Host '  The Day of the Dead — Maths Rally (Local)'
Write-Host '============================================'
Write-Host ''

$quality = 'adaptive'
$overlay = $false
$page = 'rally'
foreach ($flag in $Flags) {
    switch -Regex ($flag.ToLowerInvariant()) {
        '^(high|adaptive|auto|detect|gpu|school|laptop)$' {
            $quality = if ($flag -in @('auto', 'adaptive')) { 'adaptive' }
                elseif ($flag -in @('gpu', 'detect')) { 'detect' }
                elseif ($flag -in @('school', 'laptop')) { $flag.ToLowerInvariant() }
                else { 'high' }
        }
        '^perf(=1)?$' { $overlay = $true }
        '^(rally|town|none)$' { $page = $flag.ToLowerInvariant() }
        default { Write-Host ("Ignoring unknown flag: " + $flag) -ForegroundColor Yellow }
    }
}

$query = @("quality=$quality")
if ($overlay) { $query += 'perf=1' }
$query = '?' + ($query -join '&')
$target = switch ($page) { 'town' { 'index.html' } 'none' { $null } default { 'maths-rally.html' } }

# The package ships this script inside the dist/ folder; when run from a
# checkout, dist/ is the sub-folder next to this script. Prefer dist/.
$scriptDir = $PSScriptRoot
$serveRoot = Join-Path $scriptDir 'dist'
if (-not (Test-Path $serveRoot)) { $serveRoot = $scriptDir }
if (-not (Test-Path $serveRoot)) {
    Write-Host 'ERROR: No site folder found to serve.' -ForegroundColor Red
    Write-Host 'Run this script from the folder that contains the built site (dist/).'
    Read-Host 'Press Enter to exit'
    exit 1
}
Write-Host "Serving files from: $serveRoot"
Write-Host ""

# Content types for everything the site ships.
$contentTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm'  = 'text/html; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.mjs'  = 'text/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.json' = 'application/json'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.woff' = 'font/woff'
    '.woff2' = 'font/woff2'
    '.ttf'  = 'font/ttf'
    '.mp4'  = 'video/mp4'
    '.m4a'  = 'audio/mp4'
    '.mp3'  = 'audio/mpeg'
    '.wav'  = 'audio/wav'
    '.pdf'  = 'application/pdf'
    '.csv'  = 'text/csv; charset=utf-8'
    '.vtt'  = 'text/vtt; charset=utf-8'
    '.txt'  = 'text/plain; charset=utf-8'
    '.md'   = 'text/markdown; charset=utf-8'
    '.ora'  = 'application/octet-stream'
    '.docx' = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    '.pptx' = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
}

# Start the server on port 8000, falling forward to the next free port.
$port = 0
$listener = $null
for ($try = 8000; $try -le 8020; $try++) {
    $candidate = New-Object System.Net.HttpListener
    try {
        $candidate.Prefixes.Add("http://localhost:$try/")
        $candidate.Prefixes.Add("http://127.0.0.1:$try/")
        $candidate.Start()
        $port = $try
        $listener = $candidate
        break
    } catch {
        [void]$candidate.Close()
    }
}

if (-not $listener) {
    Write-Host "ERROR: No free port between 8000 and 8020 was found." -ForegroundColor Red
    Write-Host 'Close any program using those ports, then try again.'
    Read-Host 'Press Enter to exit'
    exit 1
}

Write-Host ("Quality preset: " + $quality + $(if ($overlay) { ' (plus perf overlay)' } else { '' }))
Write-Host "Starting local server on port $port..."
Write-Host ""

# Open the default browser at the chosen page (best-effort).
try {
    $url = "http://localhost:$port/"
    if ($target) {
        Start-Process ("$url" + $target + $query)
        Write-Host ("The page should now be open: " + $url + $target + $query)
    } else {
        Write-Host ""
        Write-Host ("Server ready: " + $url + $target + $query)
    }
} catch {
    Write-Host 'WARNING: Could not open the browser automatically.' -ForegroundColor Yellow
    Write-Host "Open this address manually: $url/maths-rally.html"
}

Write-Host ""
Write-Host "Other pages you can open by hand:"
Write-Host ("  http://localhost:$port/index.html?quality=" + $quality)
Write-Host ("  http://localhost:$port/maths-rally.html?quality=" + $quality)
Write-Host "Add &perf=1 to either for the frame-rate and draw-call overlay."
Write-Host ""
Write-Host "Press Ctrl+C to stop the server and close this window."

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        try {
            $raw = $ctx.Request.Url.AbsolutePath
            $path = [System.Uri]::UnescapeDataString($raw).Trim('/')
            if ($path -eq '') { $path = 'index.html' }
            $full = Join-Path $serveRoot $path
            # Keep requests inside the served folder.
            $full = [System.IO.Path]::GetFullPath($full)
            $rootFull = [System.IO.Path]::GetFullPath($serveRoot)
            if (-not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
                $ctx.Response.StatusCode = 403
                $ctx.Response.Close()
                continue
            }
            if (Test-Path -LiteralPath $full -PathType Container) {
                $index = Join-Path $full 'index.html'
                if (Test-Path -LiteralPath $index -PathType Leaf) { $full = $index }
                else {
                    $ctx.Response.StatusCode = 404
                    $ctx.Response.Close()
                    continue
                }
            }
            if (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $bytes = [System.IO.File]::ReadAllBytes($full)
            $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
            $ct = if ($contentTypes.ContainsKey($ext)) { $contentTypes[$ext] } else { 'application/octet-stream' }
            $ctx.Response.ContentType = $ct
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $ctx.Response.OutputStream.Close()
        } catch {
            try { $ctx.Response.StatusCode = 500; $ctx.Response.Close() } catch {}
        }
    }
} finally {
    if ($listener) { [void]$listener.Close() }
}
