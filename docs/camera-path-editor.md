# Camera path editor (`?cinematic=editor`)

Hidden tooling for building **your own camera paths** in the town: record waypoints from the pose
you are actually looking at, preview them as one smooth spline flythrough, and keep the result as
JSON you can edit, share and replay another day.

This is the companion to [`cinematic-mode.md`](./cinematic-mode.md). The built-in film gives you
ten fixed shots; the editor lets you make your own.

**It does not record anything.** There is no video capture, no canvas stream, no gameplay
recording, and no external service is contacted. You fly the camera, the group records the screen
with their own tool, exactly as with the built-in film. The editor is not reachable from the
ordinary site; `src/main.ts` is not touched.

Desktop-first: authored for **1366×768** and **1920×1080**.

---

## 1. Open it

```
/cinematic.html?cinematic=editor
```

The page loads the real town, hides the interface as usual and starts the camera on the built-in
film. The editor panel appears top-left, with one starter waypoint already in the list.

While filming, **E** opens and closes the panel, so you can also open `/cinematic.html?cinematic=1`
and press E when you want it.

| Flag | Meaning |
| --- | --- |
| `cinematic=editor` | Open the editor on the hidden page |
| `editor=1` | The same, alongside `cinematic=1` |
| `editor=0` | Force the editor off, even if the page would open it |
| `loop=1` | Start with the preview looping |

The panel keeps its own copy of the path in `localStorage` (`dotd:camera-path`), so a reload or a
stray key does not lose a session. **Copy** or **Download** the JSON for anything you want to keep.

## 2. Keys

All keys are inert unless the panel is open, except **E**. Nothing here is bound while you are
typing in the JSON box.

| Key | Does |
| --- | --- |
| `E` | Open / close the editor panel |
| `R` | **Record** a waypoint from the pose the lens is holding right now |
| `P` | **Preview** the flythrough from the selected waypoint |
| `Space` | Pause / resume the preview |
| `[` `]` | Select the previous / next waypoint (and frame it) |
| `Delete` | Remove the selected waypoint |
| `L` | Toggle looping the preview |
| `Esc` | Close the panel (the film keeps running) |

The buttons do the same thing, for anyone who would rather click: **Record**, **Preview**, **Stop**,
**Seed from vistas**, **Loop**, **Remove**, **New**, plus **Copy** / **Download** / **Import** for
the JSON.

## 3. Record a path

1. Press **E** to open the panel.
2. Move the camera where you want the shot to start — walk the town, or use a scripted vista
   (`__cinematic.seek(3,"night")`) and then step the pose you like.
3. Press **R**. The waypoint takes the live position, the live look-at target and the live lens.
   The first press replaces the starter waypoint; each press after that appends one.
4. Repeat for every beat you want. Order in the list is the order in the film.
5. Press **P** to fly it. If a move is too fast or too slow, drag **Speed** (`0.4`–`14 m/s`); the
   timings recompute immediately.
6. **Copy** or **Download** the JSON when it is right.

**Seed from vistas** fills the path with the five built-in landmarks at their authored poses, so a
custom path can start from the town you already know.

## 4. What the flythrough does

The camera follows a **centripetal Catmull-Rom spline** through the recorded positions. That choice
matters for a hand-recorded path, where one point is often much further away than its neighbours:
the uniform variant loops and overshoots on uneven spacing, and overshoot means a camera through a
wall. Centripetal never does.

- **Aim** is interpolated as unwrapped yaw/pitch with a monotone cubic, so a turn never swings past
  its subject and a pitch cannot flip through the pole.
- **Holds.** Each waypoint rests for its own `hold` (seconds, `0`–`20`, default `0.8`). A hop that
  starts or ends on a hold eases its speed to zero; with `hold: 0` on every waypoint the camera
  flies straight through at a constant speed instead.
- **The hour.** Each waypoint is `dusk` or `night`; between them the town's own light rig ramps
  smoothly, exactly as in the built-in film. A path that starts at dusk and ends at night turns
  once, the whole way along.
- **Fades and the loop.** A path fades up from black, fades down at the end, and — with **Loop**
  on — restarts behind that black, never cutting in mid-picture.
- **Bounds.** Position, lens (`30`–`80`), speed, hold and time are all clamped on import, so a
  hand-edited file cannot produce a NaN camera, a lens outside the world's range or an eye under
  the floor.

## 5. The JSON file

One object. Version `1`.

```json
{
  "version": 1,
  "name": "Landmark path",
  "speed": 2.6,
  "loop": false,
  "waypoints": [
    {
      "id": "threshold",
      "label": "threshold",
      "position": [0, 2.4, 6.2],
      "look": [0, 2.35, -0.1],
      "fov": 43,
      "hold": 0.8,
      "timeOfDay": "dusk"
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | number | Schema version. Currently `1`. |
| `name` | string | Shown in the panel; free text, max 80 characters. |
| `speed` | number | Metres per second along the path, `0.4`–`14`. Default `2.6`. |
| `loop` | boolean | Loop the preview / playback. |
| `waypoints` | array | 1–64 entries, in film order. |
| `waypoints[].id` | string | Unique; made unique on import if it is not. |
| `waypoints[].label` | string | Your name for the shot. |
| `waypoints[].position` | `[x, y, z]` | Camera position, metres, `y ≥ 0.2`. |
| `waypoints[].look` | `[x, y, z]` | The point to aim at. |
| `waypoints[].fov` | number | Lens in degrees, clamped to `30`–`80`. |
| `waypoints[].hold` | number | Seconds to rest here, `0`–`20`. `0` means fly through. |
| `waypoints[].timeOfDay` | `"dusk"` or `"night"` | Which light the shot is filmed in. |

Only `position` and `look` are required to be usable. Everything else is repaired and **reported**
in the panel's status line ("fixed 3 fields: fov; hold; speed 999 → 14"), so an import never
quietly films something different from the file. A file whose waypoint has no usable position or
look is **refused**, and the path you were working on is left exactly as it was.

Export → import → export is byte-identical, so the JSON is safe to diff and to keep in a folder of
takes.

## 6. Console API

`window.__cameraPath` is the editor object:

```js
__cameraPath.path                  // the live model: waypoints, duration, shots, segments
__cameraPath.record()              // the same as R
__cameraPath.preview()             // the same as P
__cameraPath.select(2)             // frame waypoint 3
__cameraPath.export()              // the JSON string
__cameraPath.import(jsonText)      // returns the path, or undefined with the reason in the panel
__cameraPath.setSpeed(4.5)
__cameraPath.path.seek(6.5)        // scrub; position/target/fov/mood/veil for that instant
__cameraPath.path.seekWaypoint(1)  // hold exactly on waypoint 2
```

## 7. What it does and does not touch

- **Does:** drive the real camera of the real scene through `world.cinema.render()`, and the town's
  own light rig through `world.cinema.reveal()` — the same two calls the built-in film uses. A
  preview is therefore the true town, at its true frame budget.
- **Does not:** record, capture, encode, upload, write geometry, add lights, change materials,
  change the entry flow, or touch any project content, student name or public credit.
- **Puts things back:** **Stop** returns the built-in film, and closing the mode restores the town's
  walkable pose exactly as before. The panel itself removes its layers, its key listeners and its
  element when detached.

## 8. Performance

The panel is one composited layer with no blur, no filter and no shadow stack; it is `display:none`
when shut. Previewing adds no per-frame work of its own — the hidden mode's single animation loop
already exists, and the editor simply hands it a different timeline. Recording is one shot-time
read of the live pose; scrubbing the slider rebuilds a thirty-segment timeline, not a scene.

## 9. Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Record` says "No live camera yet" | The world has not started. Wait for the first shot, then record. |
| `P` says it needs the cinematic mode | The panel is open but the mode is stopped (Esc). Reload `/cinematic.html`. |
| Import says "not valid JSON" | A missing comma or bracket. The working path is untouched. |
| Import says "no usable position/look pair" | That waypoint has no camera in it. Fix the file, or copy the fields from a good one. |
| The camera drifts between two of your points | That is the spline easing through them, not a bug. Set `hold: 0` on both to fly straight through, or add a waypoint so the curve has a closer guide. |

## 10. Verification

```bash
npm run check                       # tsc, 0 errors
node --test tests/camera-path-editor.test.mjs tests/camera-path-editor-page.test.mjs
npm test                            # the whole suite
npm run build                       # vite
```

`tests/camera-path-editor.test.mjs` holds the model: finite poses at every instant, no frame-to-frame
jump, a smooth aim, continuous speed through a pure flythrough, exact holds, a monotone evening, a
byte-identical JSON round-trip, hostile imports refused, messy imports repaired and reported, and
degenerate spline inputs that must not divide by zero.

`tests/camera-path-editor-page.test.mjs` holds the page against a faithful fake world: the flag is
the only way in, E toggles, R records the pose the lens is *actually* holding, P previews through
the mode's own loop, Space pauses, Stop returns the built-in film, the JSON survives a panel
reload, the last waypoint cannot be deleted, and no capture API appears anywhere in the tooling.
