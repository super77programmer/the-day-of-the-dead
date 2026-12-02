# Local Run Checklist — from a USB stick

A step-by-step checklist for running The Day of the Dead offline on a school
Windows laptop (e.g. a Lenovo LOQ with Windows 11) that has **no Python and
no Node** installed. Follow it top to bottom and tick each box.

The whole package is **zero-install**: it uses the PowerShell server that is
already built into Windows. No downloads, no internet.

## 1. Get the package

- [ ] You have the whole `dist/` folder on a USB stick.
  - It must contain `run-local.bat`, `run-local.ps1`, `README-LOCAL.md`,
    `index.html`, `maths-rally.html` and the `project/` folder.
- [ ] Copy the **entire** `dist/` folder to the laptop (not a selection of
  files from inside it).

## 2. Run it

- [ ] Double-click **`run-local.bat`**.
- [ ] A console window opens and prints `Local server started on port ...`.
  - Normal port is **8000**. If 8000 is busy, the script automatically tries
    the next free port and prints the address it chose.
- [ ] The maths rally page opens in the default browser.
  - If it did not open, paste the `http://localhost:8000/...` address from
    the console window into the browser manually.

## 3. Check the basics

- [ ] The **maths rally** loads and you can drive it (W/↑, S/↓, A/D/←/→, P).
- [ ] The 3D town renders (lanterns, buildings, marigold light).
- [ ] Audio plays after you click the page once (browsers block audio until
  you interact).
- [ ] PDF handouts open: open the **Project Documents** area and click a
  PDF (e.g. `math.pdf`, `brochure.pdf`, `research.pdf`). Every PDF should
  open and display normally.
- [ ] Downloads work: the CD-cover **PNG** and the layered **.ora** files
  download when offered (the `.ora` files open in GIMP).

## 4. Choose the local high-quality preset

- [ ] In the 3D world, open the dock controls and set **Quality** to
  **Candle glow** (the high preset).
  - Or open **Night of Memories → Pause & Settings** and set **Graphics
    Preset** to **HIGH** (or **CINEMATIC**).
- [ ] The 3D world looks sharp: full shadows, glow, and detail at
  1366×768 or 1920×1080.
- [ ] If the laptop struggles and the world falls back to **Balanced** with a
  message, keep **Automatic** or try **Candle glow** again later.

## 5. If something does not work

- [ ] **Port busy / "No free port"**: close programs using ports 8000–8020
  and retry; the script already falls forward to the next free port.
- [ ] **PowerShell script blocked**: use `run-local.bat` (it starts the
  PowerShell script with the right permissions automatically).
- [ ] **WebGL does not start**: use the fallback link to the 2D maths bridge —
  the reading view and all task-sheet content still work.
- [ ] **Blurry or stuttering 3D**: lower the Quality to **Automatic** (or
  Graphics Preset to **MEDIUM**).
- [ ] **Browser did not open**: copy the `http://localhost:8000/...` address
  from the console window.
- [ ] **Server stopped**: re-run `run-local.bat`. Stop it with **Ctrl+C** in
  the console window when you are done.

## 6. When you are done

- [ ] Close the browser tab and press **Ctrl+C** in the console window to
  stop the server.
- [ ] Remove the USB stick (safely) and keep the `dist/` folder for the next
  run — nothing needs to be installed again.

**Remember:** nothing in this checklist changes student names or credits.
The package is the same site as the online version, just running locally.
