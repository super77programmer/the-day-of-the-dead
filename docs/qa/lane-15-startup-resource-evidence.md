# Startup resource evidence for Lane 15 (lifecycle)

Scope: **evidence only.** This note lists resources that load at startup but are not needed
for the chooser or the first visible screen. Lane 15 owns the lifecycle fix (lazy loading,
preload policy, and the order of work). This lane has not changed any loading code.

Method: static inspection of `src/main.ts`, the boot-rendered templates, and the production
build (`npx vite build` → `dist/index.html`). Sizes are from `public/`. Browser network
timings are **not yet measured** (browser verification is pending).

## 1. Eager module graph (dist/index.html)

The build emits 17 `<script type="module">` tags and 3 stylesheets before the chooser.
Chunks include `three`, `three-addons`, `gsap`, `objects`, `guide`, `audio-manager`,
`city-audio`, `afterlife-layout`, `concert-player`, `story-pages`, `world-learning-data`,
`language-interviews`, `gamepad-bridge`, `learning-trail` and `main`.

`main.ts` has 69 static imports. Some are needed only by a visit: `three` and the world
(`./world/runtime` is dynamic, so it is not eager), `concert-player`, and the `afterlife` layout.
`ps5-racing-game`, `classroom.lessons` and `adventure/ui` are already dynamic.

Lane 15 question: which of these chunks does the chooser need before the first click?

## 2. Images loaded at boot by the reading guide and study markup

`src/main.ts:165` renders `renderReadingGuide(...)` into a **hidden** `<main id="reading">` at boot.
That call evaluates `learningCollectionHTML()` (`src/world-study-ui.ts:40`) at module init. A hidden
`<img>` without `loading="lazy"` still downloads. Images in that markup:

| Asset | Bytes | Source | Lazy? | Needed at startup? |
|---|---:|---|---|---|
| `/assets/traditions-triptych.webp` | 259,866 | reading-guide.ts:109 (cover, `fetchpriority=high`) and :150 | cover eager, second copy lazy | Only if the reading view opens |
| `/academics/story-empty-frame.jpg` | 345,183 | world-study-ui.ts:5 | no | No |
| `/academics/story-town-lantern.jpg` | 376,364 | world-study-ui.ts:5 | no | No |
| `/academics/story-marigold-bridge.jpg` | 396,192 | world-study-ui.ts:5 | no | No |
| `/academics/story-remembrance-acts.jpg` | 417,586 | world-study-ui.ts:5 | no | No |
| `/academics/story-bicycle-home.jpg` | 364,692 | world-study-ui.ts:5 | no | No |
| `/academics/german-comic.jpg` | 539,241 | world-study-ui.ts:6 and main.ts:194 (math-bridge markup) | no | No |
| `/academics/pamphlet-page-1.jpg` | 378,531 | world-study-ui.ts:7 | no | No |
| `/academics/pamphlet-page-2.jpg` | 378,804 | world-study-ui.ts:7 | no | No |

Subtotal of unlazy study images (story, comic, pamphlet): about **2.8 MB**, plus about 0.26 MB for the triptych.

## 3. Media and iframes in the boot markup

- `#math-bridge-modal` (main.ts ~186–194) contains `<iframe src="/maths-rally.html?tour=academic">`.
  An iframe inside a closed `<dialog>` still loads its document. That means the full maths
  rally app is fetched at startup, though it is only needed after the Game CD is inserted.
- `<video id="…" preload="none" poster="/project/interviews/fr.jpg">` (main.ts:189): `preload="none"`
  is correct. The poster JPEG still loads (size not yet measured).
- The CD cover images `/project/cd-front.png` (2,345,923 bytes) and `/project/cd-back.png` (1,575,117 bytes)
  are referenced in `openCdModal()` (main.ts:228), which runs on demand. The `<img>` in
  `#cd-inspect-modal`/`cd-modal` markup is created when the modal opens, so it is **not** a boot cost.
  Listed for completeness.
- `/project/interviews/de.mp4` (1,493,087 bytes) is in `openTheaterModal()` (main.ts:272). It is on demand.

## 4. Textures loaded by world construction (not boot, but relevant when the world opens)

`prepareWorld()` runs only when a visit needs the 3D world. Relevant `TextureLoader` calls:
`/assets/catrina-reference.jpg` (neighborhood.ts), `/assets/abuelita-portrait.jpg`
(afterlife-craft.ts and upper-home.ts), `/textures/town/`, and `/project/cd-front.png` and
`/project/cd-back.png` (upper-home.ts). The two CD textures are loaded when the playroom world is
built, which is also when the chooser's Game CD path first needs them.

## 5. Not a startup cost

`public/project/` holds about 35 MB, almost all PDFs and videos. They load only when a link is
clicked (the requirement and resource lists are plain `<a href>` links). `public/academics/` is
about 5.4 MB and is loaded only through the lazy paths above.

## Recommended questions for Lane 15 (not decided here)

1. Add `loading="lazy"` to the study-image and pamphlet `<img>` tags (world-study-ui.ts:5–7), or
   render them only when the reading view opens.
2. Move the maths-rally iframe to a `src`-on-open pattern in `#math-bridge-modal`. The academic
   tour's Game CD path depends on it (see docs/qa/game-cd-integration-contract.md), so Lane 12 must agree.
3. Confirm whether the eager `three` and `gsap` chunks are needed by the chooser or only by the world.
4. Measure: a Playwright or DevTools network capture of the chooser before the first click, to confirm
   these sizes as transferred bytes (pending browser verification).
