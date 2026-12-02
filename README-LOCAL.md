# Run Local — Offline Windows Package

Use this to run The Day of the Dead (maths rally) on a Windows laptop with
no internet connection — for example, connected to a projector via HDMI at
school.

## What you need

- A Windows 10/11 laptop (e.g. Lenovo LOQ)
- A USB stick to copy this folder
- Google Chrome or Microsoft Edge (recommended, with hardware GPU acceleration on)

## What works offline

Everything in the site works offline, including:
- The maths rally (Task Sheet 2)
- All game modes and story content
- PDF handouts and documents
- Audio and WebGL 3D rendering

The following do NOT work offline (they require internet):
- YouTube video embeds
- External reference links

## One-time setup (only if Python is not installed)

The starter scripts need Python to run the local file server. Windows 11 does
not include Python by default.

1. Open the **Microsoft Store** on the laptop.
2. Search for "Python" and install the official Python app from the Python
   Software Foundation.
3. Restart any open command windows after installing.

## How to run

1. Copy the entire `dist/` folder to the laptop via USB stick.
2. Double-click `run-local.bat`.
3. The script starts a local file server on port 8000 and opens your default
   browser at the maths rally page.
4. If the browser doesn't open automatically, go to:
   `http://localhost:8000/maths-rally.html`

The default run uses the same automatic quality the cloud site uses. To use the
laptop's graphics card properly, start it in high-quality mode (see below).

## High-quality mode (discrete GPU laptops)

The Lenovo LOQ (i7-14700HX, RTX 5050 8 GB) can draw a much sharper, fuller
picture than the automatic profile allows, because that profile has to assume a
weak device. High-quality mode raises the pixel-density cap (up to 2.5x instead
of 1.25x) and the physical-pixel budget, keeps shadows on, adds the candle-glow
pass, and increases crowd and particle density and effect quality.

**Option 1 - the run script flag (recommended).**

    run-local.bat high

That opens `maths-rally.html?quality=high`. The flag also works with the
PowerShell script, in any order with the other flags:

    .\run-local.ps1 high perf     # high quality + performance overlay

Supported flags:

| Flag | Effect |
| --- | --- |
| `high` | Local high-quality preset |
| `adaptive` (or `auto`) | The cloud default, forced explicitly |
| `detect` (or `gpu`) | High only if a discrete GPU is detected, else adaptive |
| `perf` | Adds `?perf=1`: an on-screen frame-rate / draw-call overlay |
| `town` | Opens `index.html` (the 3D town) instead of the rally |
| `none` | Starts the server but does not open a browser |

**Option 2 - the URL parameter.** Add `?quality=high` to any page:

    http://localhost:8000/maths-rally.html?quality=high
    http://localhost:8000/index.html?quality=high

Both pages also accept `?quality=detect` (cheap GPU-name check) and combine with
`&perf=1`. Normal links, bookmarks and the cloud site keep the automatic profile,
so nothing changes for ordinary visitors.

If a laptop still struggles in high mode, the automatic frame budget keeps
working inside it: it lowers pixel density and, if it must, turns shadows off.
A separate draw-call guard shortens the crowd-detail distance if a busy view
submits too many draws, so the lesson never stalls on a full street.

## Measuring performance

Add `?perf=1` to the address for an overlay showing frames per second, frame
time (with the worst frame in the window), a rolling frame-time graph, draw
calls, triangles, geometry/texture/program counts, the active preset, quality,
adaptive tier and the rendered resolution. It also mirrors the numbers onto the
`#world` element's `data-fps` and `data-draw-calls` attributes for capture
scripts. Leave it off for the class; it is a check for us.

## If the batch file doesn't work

Use the PowerShell alternative:

1. Right-click `run-local.ps1` and select "Run with PowerShell".
2. Or open PowerShell, navigate to the folder, and run:
   `.\run-local.ps1`

## If WebGL fails

If the 3D rally doesn't start, your browser will show a fallback link to the
2D maths bridge. Click it — the reading view and all task-sheet content still
work without WebGL.

## Troubleshooting

- "Python not found": Install Python from the Microsoft Store (see above).
- Port 8000 already in use: close any other program using port 8000, then retry.
- Browser won't open: manually navigate to `http://localhost:8000/maths-rally.html`.
- Audio doesn't play: click anywhere on the page first, then audio will start
  (browsers block audio until you interact with the page).
