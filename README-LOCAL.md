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
