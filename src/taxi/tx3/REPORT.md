# tx3 lane report — HUD · RADIO · AUDIO · MENUS

**Game:** Marigold Lanes · Night Shift — a 3D third-person night-shift taxi game
reskinned to the Day of the Dead Mexican town (marigold lanes, papel picado,
alebrije passengers, our characters).
**Lane:** `src/taxi/tx3/` — start screen, pause menu, HUD (speed, money, fare
timer, destination arrow), 3 original synthesised Web Audio radio stations with
host/news chatter text, engine + horn sounds, game-over / night-summary screen.
**Base:** `arena/remaster-r45` (branch override applied to the session branch).
**Lane test:** `tests/taxi-tx3.test.mjs` (17 tests, all green; runs in `npm test`).
**Visual status:** PENDING_VISUAL_QA — this sandbox cannot render the page, so
all visual claims await manual QA via `npm run dev` → `/taxi-demo.html`.

## Numeric report

Measured by the lane test (`tx3 numbers: mount, render and audio node budgets
hold` prints these as diagnostics). Environment: Node 22.22 + jsdom 26 for the
DOM figures; audio figures come from the mock-audio graph counters.

| Metric | Measured | Budget | Headroom |
| --- | ---: | ---: | ---: |
| `mountTaxiUI` mount time (jsdom) | **8.4 ms** | 250 ms | 30× |
| DOM nodes per mounted UI (all screens) | **102** | 500 | 5× |
| `render()` average (full HUD, jsdom) | **170 µs** | 2 000 µs | 12× |
| Radio voices created per 2-bar loop (Cempasúchil FM) | **54** | 80 | 1.5× |
| Radio steps scheduled per 2-bar loop | 33 (32 steps + head) | — | — |
| Shared white-noise buffers (all percussion) | **1** | 1 | — |
| Engine persistent voices (2 saws + sub + noise) | **4** | 4 | — |
| Label strings (EN + FR + DE) | **180** | — | — |
| Arabic-script code points in the lane | **0** | 0 | — |

Reproduce: `node --test tests/taxi-tx3.test.mjs` (look for the `# …` diagnostics
of the `tx3 numbers` test). Budgets are asserted in the same test, so any
regression fails the suite.

## Per-frame cost model (80 fps target)

At 80 fps the frame budget is 12.5 ms. This lane's per-frame work is
`render()`: ~20 `textContent` writes, 1 `transform`, 1 `style.width`, a few
`hidden`/`dataset` flags — measured at 0.17 ms in jsdom (≈ 1.4 % of the frame).
No layout reads, no `innerHTML`, no allocations in the hot path (element refs
are captured at mount; strings reuse `formatMoney`/`formatTimer` outputs). The
radio scheduler runs on its own 40 ms interval with a 180 ms look-ahead,
creating 1–2 short-lived voices per tick and never more than `voiceCap` (24)
sound at once (voice stealing is asserted). The engine keeps exactly 4
persistent voices and changes pitch/gain with `setTargetAtTime` ramps (no new
nodes). Nothing here touches the GPU, so the 3D lanes' instancing/merging
budget is untouched.

## Audio graphs

| Bus | Persistent nodes | Transient nodes | Notes |
| --- | ---: | --- | --- |
| Radio output | 1 gain + 1 compressor | osc+gain per note, bufferSource+filter+gain per hit | one shared noise buffer; seamless step-sequencer loop (no crossfade) |
| Engine | 2 saws + 1 sub + 1 noise source + 2 filters + 2 gains + 1 compressor | — | rpm 38–134 Hz saw pair, −1 octave sub, band-passed road noise |
| Horn | — | 2 square oscs + 1 gain per honk | 370 + 466.16 Hz two-tone, ducks the engine bus 35 %, auto-release after `honk()` |

Stations (original compositions, live-synthesised — no samples, no copied
melodies): **Cempasúchil FM** “Marigold Cumbia” (104 bpm, A minor), **Xibalba
Radio** “Well of Echoes” (92 bpm, D harmonic minor), **Alebrije Beat** “Plaza
Electro” (118 bpm, A major pentatonic). Chatter: 3 host + 3 news lines per
station (18 total), rotating host → news every 15 s on the HUD ticker.

## Behaviour covered by the lane test

Start screen (title, controls list, EN/FR/DE choice) · start → HUD reveal with
action emission · speed/money/timer painting with ok/warn/urgent tiers and the
rotating destination arrow · pickup/drop-off/waiting fare phases · Escape
pause, resume/restart/quit actions · radio prev/next/toggle/volume actions and
the R shortcut · label switching between the three languages · zero Arabic
script in labels and rendered UI · summary screen totals and all three shift
outcomes · capped aria-live toasts · deterministic money/timer/distance
formatting · three-station scheduling inside the voice cap · station switching
and chatter rotation · volume/mute/dispose cleanup and voice stealing ·
fixed-size engine graph, rpm retuning, horn duck/release, honk self-release ·
the demo harness mounting without audio.

## Notes

- UI labels are English with French and German sets (allowed languages);
  passenger/street/station names are proper nouns from our town and cast
  (Lucía, Diego, Abuela Elena, Tía Carmen, Marisol, Mateo, Emiliano,
  Valentina). No Arabic anywhere. No student names or public credits were
  touched; `src/main.ts` entry-flow code is untouched (integrator-only).
- `mountTaxiUI(root, state)` and `createRadio(audioCtx)` are exported from
  `src/taxi/tx3/index.ts` along with `createEngineAudio(audioCtx)` and the
  shared state/action types the game lanes need.
- A dev-only preview (`taxi-demo.html` + `src/taxi/tx3/demo.ts`, not part of
  the vite build inputs) drives the full lane with a simulated shift for
  manual QA.
