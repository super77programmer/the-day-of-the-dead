# Run Local — Zero-Install Offline Windows Package

Use this to run The Day of the Dead (maths rally) on a Windows laptop with
no internet connection — for example, connected to a projector via HDMI at
school.

**No installation needed.** This package needs neither Python nor Node. It
uses the PowerShell HTTP server that is already built into Windows 10/11, so
it runs on a fresh machine straight from a USB stick.

## What you need

- A Windows 10/11 laptop (e.g. Lenovo LOQ)
- A USB stick to copy the `dist/` folder
- Google Chrome or Microsoft Edge (recommended, with hardware GPU acceleration on)

No Python, no Node, no internet, and no admin rights are required.

## What works offline

Everything in the site works offline, including:
- The maths rally (Task Sheet 2)
- All game modes and story content
- PDF handouts and documents
- Audio and WebGL 3D rendering

The following do NOT work offline (they require internet):
- YouTube video embeds
- External reference links

## How to run

1. Copy the entire `dist/` folder to the laptop via USB stick.
2. Double-click `run-local.bat`.
3. The script starts a local file server on port 8000 (or the next free port,
   up to 8020, if 8000 is already in use) and opens your default browser at
   the maths rally page. The exact address is printed in the window.
4. If the browser doesn't open automatically, go to the address shown in the
   window — normally: `http://localhost:8000/maths-rally.html`

## Local high-quality preset

The 3D world can run at different quality levels. For the best local
experience on a normal school laptop (1366×768 or 1920×1080), choose the
**high-quality preset** once, after the page has loaded:

- In the 3D world, open the dock controls and set **Quality** to
  **Candle glow** (this is the high preset — full shadows, bloom glow and
  the highest detail distance).
- Or open the **Night of Memories → Pause & Settings** panel and set
  **Graphics Preset** to **HIGH** (or **CINEMATIC** for the fullest look).

Notes:
- If the laptop struggles, the world automatically falls back to the
  **Balanced** view and shows a message — you can try **Candle glow** again
  at any time, or keep **Automatic**, which adapts to the machine.
- The preset is remembered for your next visit, so set it once per laptop.
- The maths rally itself is lightweight; the high preset mainly improves the
  3D town, the crossing and the afterlife world.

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
| `high` | Local high-quality preset (RTX 5050 class: shadows, bloom, full detail) |
| `laptop` | Middle rung: half-resolution bloom, 260-draw ceiling, 1024 shadows |
| `school` | Classroom PC: **150-draw ceiling**, no shadows, no bloom, fog at 52 m |
| `adaptive` (or `auto`) | The cloud default, forced explicitly |
| `detect` (or `gpu`) | High only if a discrete GPU is detected, else adaptive |
| `perf` | Adds `?perf=1`: an on-screen frame-rate / draw-call overlay |
| `town` | Opens `index.html` (the 3D town) instead of the rally |
| `none` | Starts the server but does not open a browser |

### Choosing a preset

- **`high`** on this laptop (RTX 5050, `.un-local.ps1 high`) - the intended local experience.
- **`school`** on a classroom or staffroom PC with integrated graphics. It is the
  only preset that promises a draw-call ceiling, because a school machine is bound
  by submissions rather than pixels. It turns off shadows and bloom, fades the fog
  in at 52 m so distant districts are never submitted, merges the town's untextured
  geometry per sector into vertex-coloured batched draws, and keeps at most four
  real point lights (everything else glows through emissive materials).
- **`laptop`** for a recent integrated-GPU laptop at 1080p: keeps the glow but
  renders bloom at half resolution and holds a 260-draw ceiling.

All three can be combined with `perf` to see the counters live.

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

Use the PowerShell script directly (it does exactly the same thing):

1. Right-click `run-local.ps1` and select "Run with PowerShell".
2. Or open PowerShell, navigate to the folder, and run:
   `.\run-local.ps1`

The server keeps running in that window. Press **Ctrl+C** to stop it.

## Best experience

The site is designed desktop-first for 1366×768 and 1920×1080 screens. Use
the laptop's native desktop resolution, keep the window maximised, and make
sure hardware GPU acceleration is enabled in Chrome/Edge
(`Settings → System → Use hardware acceleration when available`).

## If WebGL fails

If the 3D rally doesn't start, your browser will show a fallback link to the
2D maths bridge. Click it — the reading view and all task-sheet content still
work without WebGL.

## Troubleshooting

- **Port 8000 already in use**: nothing to do — the script automatically
  tries the next free port (8001, 8002, …) and prints the address it chose.
- **"No free port" error**: close any program using ports 8000–8020, then
  try again.
- **PowerShell script is blocked**: use `run-local.bat` instead — it starts
  the PowerShell script with the required permissions automatically.
- **Browser won't open**: manually navigate to the `http://localhost:8000/...`
  address printed in the server window.
- **Audio doesn't play**: click anywhere on the page first, then audio will
  start (browsers block audio until you interact with the page).
- **The 3D world looks blurry or stutters**: the quality preset may be too
  high for the laptop. Set Quality to **Automatic** (or Graphics Preset to
  **MEDIUM**) — see "Local high-quality preset" above.
