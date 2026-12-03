# Cinematic camera mode (`?cinematic=1`)

Hidden tooling for **the group's own filming**. It gives the camera a scripted, smooth path
through five landmark vistas at dusk and again at night, with the interface hidden, so you can
record the game yourself with OBS, QuickTime, Windows Game Bar or your phone. **Nothing is
recorded automatically by this mode**, and no project content, student name or public credit is
changed by it.

Desktop-first: it is authored for **1366×768** and **1920×1080** windows.

---

## 1. Open it

1. Run the site locally (`npm run dev`) or use the deployed build.
2. Open **`/cinematic.html`** (add the flags from the table if you want them).
3. The page loads the real town, chooses the free-roam start, hides the whole interface, and
   starts filming after a short fade-up from black.

`/cinematic.html` is the only page that arms the mode by itself. On the ordinary site
(`/index.html?cinematic=1`) the flag is inert — the entry flow is the integrator's file and this
lane does not edit it. If you are already on the game page and want the camera, open the console
and run:

```js
// the browser cannot load a module from the console, so use the page instead:
location.href = '/cinematic.html' + location.search;
```

`/cinematic.html` always films, even with no query string. Esc, or `__cinematic.stop()` in the
console, returns the normal view (the world is put back at a walkable, guided pose).

### URL flags

| Flag | Meaning | Default |
| --- | --- | --- |
| `cinematic=1` | Turn the mode on. `cinematic=0` forces it off. | on for `/cinematic.html` |
| `cinematic=editor` | Open the path editor (see the companion doc). | off |
| `cinematic=night` | Start on the night pass instead of dusk. | `dusk` |
| `cinematic=<vista>` | Start at a vista by name: `threshold`, `calle`, `market`, `cemetery`, `garden`. | first vista |
| `vista=<1–5>` | The same, by number (1 = threshold … 5 = garden). | `1` |
| `pace=<0.25–3>` | Speed multiplier for every shot. `2` films twice as fast. | `1` |
| `loop=0` | Play the loop once, hold the last frame, then stop. | looping |
| `fade=0` | Skip the opening fade from black (for your own cuts). | fade on |
| `hud=0` | Never show the one-line shot helper. | helper on |
| `quality=auto\|balanced\|high\|low` | Use the world's own quality presets. `high` = candle glow, `low` = lighter. | `auto` |

Examples:

```
/cinematic.html?pace=1.5&quality=high      the whole loop, a little quicker, full glow
/cinematic.html?cinematic=night&hud=0      the night pass only, no helper line
/cinematic.html?cinematic=market&loop=0    start at the lantern market, play once
```

---

## 2. What the shot list is

At `pace=1` the whole loop is about **116 seconds**. There are ten vistas — the five landmarks
once at dusk, then the same five in reverse at night — each with a four-and-a-half second hold
and an eased crane move between them.

| # | Pass | Landmark | Looks at |
| --- | --- | --- | --- |
| 1 | Dusk | The threshold · the marigold gate | the gate and the skull the visit opens on |
| 2 | Dusk | Calle de las flores · the open home | the ofrenda doorway and the street |
| 3 | Dusk | The lantern market | the market lane and its hanging lanterns |
| 4 | Dusk | The cemetery of light | the decorated graves and the tomb lane |
| 5 | Dusk | The memorial garden · sky portal | the marigold sky-bridge |
| 6 | Night | The memorial garden (a beat: the evening turns) | the bridge, now in full candlelight |
| 7 | Night | The cemetery of light | the graves under the lanterns |
| 8 | Night | The lantern market | the lane at night |
| 9 | Night | Calle de las flores · the open home | the lit doorway |
| 10 | Night | The threshold | the gate at night |

The only hard cut is the loop restart, and it happens behind a full black veil, so a recording
that starts late never shows a jump.

The one-line helper (bottom centre) reads `Night · 7/10 · The cemetery of light · 42%`. Add
`hud=0` for a clean frame, or leave it and let it fade — it goes quiet on its own after a couple
of seconds.

---

## 3. How to record

The mode does not record; you do. That is deliberate: screen recording captures the real
WebGL frame including the browser's own compositing, which is what you want for a group video.

1. Open the flag URL you want and let the fade-up finish.
2. Start your screen recorder at 1920×1080, 30 or 60 fps, capturing the browser window (or the
   whole screen with the browser in fullscreen, `F11`).
3. Wait for the loop to end, or stop when you have the shots you need. With `loop=0` it stops by
   itself on the final frame.
4. If your recorder can capture system audio, the town's own soundtrack plays as usual; the mode
   only disables the on-screen controls, not the music. If the music has not started, it is the
   browser's autoplay policy: click once anywhere before recording.
5. Press Esc (or reload) when you are done. Nothing is saved by the site and nothing is uploaded.

To film a single vista, open `?cinematic=<vista>` and press `loop=0`; to film a single hour, use
`cinematic=night`. To re-shoot a moment, jump with the console:

```js
__cinematic.seek(2, 'night')   // 0-based vista, either 'dusk' or 'night'
__cinematic.restart(1.5, false) // new pace, single pass
__cinematic.stop()              // hand the camera back
```

---

## 4. What it does and does not touch

**Camera and flags only.**

- The path lives in `src/camera/cinematic-path.mjs`: pure maths, no DOM, no Three.js import, no
  geometry. It returns a position, a look-at target, a lens and a time-of-day mix per instant.
- The page lives in `src/cinematic-mode.ts` and `src/cinematic-mode.css`. It hides the interface,
  owns one black veil layer and one helper line, and writes the pose into the world's real camera.
- `/cinematic.html` loads the ordinary game entry (`src/main.ts`) **unchanged** and then attaches
  the tooling. The entry flow is not edited for this mode: the page reaches the runtime through
  the handle the build already publishes for `?qa`, and otherwise waits for the world to appear.
- The only runtime addition is a small `world.cinema` object in `src/world/runtime.ts`
  (`pose`, `render`, `reveal`, `hideThreshold`, `restore`), plus a private `cinematicProgress`
  flag so a scripted shot's light value is used exactly instead of being floored by the mobile
  camera composition. It writes a camera pose and chooses the town's existing dusk/night light
  value; it adds no geometry, no lights and no draws.
- The interface is hidden by a stylesheet class plus an inline pass for layers that appear later.
  Both are inert unless the body carries `cinematic-mode`.

**Not touched:** student names, the roster, public credits, content, the reading view, the three
entry modes, the maths rally, the studio's recorder, or any deploy setting. There is no recording
code (`MediaRecorder`, `captureStream`, `getDisplayMedia`) anywhere in the mode.

---

## 5. Performance

The mode adds two HTML layers and one `requestAnimationFrame` loop. It never renders a second
scene, never re-instantiates anything and never touches the crowd or draw budget, so the frame
cost is the ordinary town's frame cost. If the machine struggles during a recording, choose
`quality=balanced` or `quality=low`, and record at 30 fps.

The film's clock follows real animation frames only, so a hidden tab or a paused recorder does not
stretch a shot: when the tab comes back, the film continues where the picture did, not where wall
time went. A single long frame advances the shot by at most a quarter second, so a stall never
teleports the camera.

---

## 6. Troubleshooting

| Symptom | What to do |
| --- | --- |
| A black screen that never clears | The world could not start. Open the plain site once (to check 3D works), then reload the flag URL. The browser console says what happened. |
| “this build has no camera-driver hook” | The page is older than this branch. Run `npm run build` (or `npm run dev`) again. |
| The helper line is in the shot | Add `hud=0`. |
| The camera looks wrong at the very start | You started recording before the fade-up finished; give it two seconds, or re-shoot with `__cinematic.seek(...)`. |
| Music is missing | Browsers need a click before audio. Click once, then record. |
| It stops after one pass | The URL had `loop=0`. Remove it to loop. |

---

## 7. Making your own paths

`/cinematic.html?cinematic=editor` opens the hidden **path editor**: record waypoints from the pose
you are looking at, preview them as one smooth spline flythrough, and export/import the path as
JSON. It lives in [`camera-path-editor.md`](./camera-path-editor.md). It records nothing either —
it is the same camera and the same light rig, driven by your own timeline.

## 8. For the integrator (optional, one line)

This lane may not edit the entry flow, so `/index.html?cinematic=1` is deliberately inert: the
flag is only armed by `/cinematic.html`. If you want the flag to work on the main page too, add
this single import to the end of `src/main.ts` — nothing else changes, and it is inert unless the
URL asks for it:

```ts
// hidden filming mode; no effect without ?cinematic=1
if(location.search.includes('cinematic='))void import('./cinematic-auto').then(m=>m.armFromQuery());
```

`armFromQuery()` is a two-line export that does exactly what `cinematic.html` does without
importing the entry (which would recurse). Until then, `/cinematic.html` is the supported way in.

## 9. Verification

The mode is covered by `tests/cinematic-mode.test.mjs` (the path: flags, shot list, smoothness,
no clipping, the dusk→night ramp, the loop cut, hostile input) and
`tests/cinematic-page.test.mjs` (the page: hiding the interface, driving the real camera, the
light value, chooser hand-off, stopping cleanly). Both run in `npm test`, and `npm run
check`/`npm run build` are green.

**Not verified in this sandbox:** it has no GPU and no browser, so the mode has been checked by
the unit and page tests plus the collision audit of the whole path, not by a live playthrough.
Please do one desktop run at 1366×768 and one at 1920×1080 — walk the ten shots, check the two
landmark grips (the market lane and the cemetery gate) and confirm the dusk→night turn — before
the group films for the edit.
