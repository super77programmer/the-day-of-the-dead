# Codex Turn 5 integration

Base: `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb`. The probe and three work branches are independent of INT and PR 39. No deployment was made. L10 (characters/props) and L18 (cutscenes) were excluded because no pushed commits were supplied.

## Pushed checkpoints

| Lane | Pinned source | Integration commit | Checkpoint tests |
|---|---|---|---|
| L15 renderer lifecycle | `372ad4a0255cde1e0c94030e03ff7f7159461f7f` | `85c00be1a7ae13be5146bd7569bae4a963230b90` | 12/12 |
| L09 lighting | `02a0988b684eb125abc8111bcad230e179a8af1f` | `6ac8e5cfcd1f94e72ad58c201cb6ec667e94be68` | 24 pass, 2 test files failed at process level (hero lighting and light lane) |
| L16 exterior | `33bff36e6f43f4c250a2cd327a5a8ef589159e03` | `648ad5fb0a0cf242aae2235413767f118a3ff8c1` | 3/3 |
| L14 cinematic | `e03688b2394ad8f77ae6515461cf7b9f25fd9679` | `e4b47fea3255bb21139651535bbfbe1e2e445af3` | 23/23 |
| L12 Academic | `2484a0eaed5a3c0434e7b986c6cea7a9e218b239` | `52af620830b592970215bb2bbe0e0bc8ac9864de` | 28 pass, 3 fail (two route assertions aligned later; Afterlife batching remains open) |
| L17 gameplay | `2f172e0e2a4bf719d0e020bf695d3bd02a001903` | `d2333c53aad3b93168ec47b3ab0758c4ba56dc38` | 35 pass, 2 fail (existing round-20 source guard; Teacher Mode duration corrected in L19) |
| L19 deliverables | `4873f1afc53167eb1dc0b6a5c0780b8192803eba` | `faccd91918709d5bc2fe4b00b873a06bc8c5cee2` | 48/48 |

TypeScript passed at each pushed checkpoint. The L17 audit and 16-test regression suite entered the branch with L17, then passed at L17 and again at L19. The audit reported 12/12 rules. Final focused run: 26/26, including the actual Teacher Mode equation, pause, finish and continue contract in the test harness. Final production build passed with the existing large-chunk warning. Broader suite and RTX performance are not signed off. See the [49 individually classified RC23-01 failures](codex-baseline-failures.md).

## Paths and conflict decisions

- L09 retains the remastered garden builder, flame and floor layout. The persistent practical light and arrival behavior are applied to that layout.
- L14 keeps a single film-to-Playroom handoff. L12's CD opens the existing PS5 Teacher Mode bridge. A completed drive sets the one Academic completion flag before closing and advances once. An incomplete close restores the disc control, and the finale follows the film room and video placeholder. The old Academic iframe was removed by L12. Standalone Rally still builds at `/maths-rally.html`.
- The menu Play DDE 6 action still imports `src/ps5-racing-game.ts`. PS5 Play uses the shared timestep clamp and matching physical-key IDs; Teacher Mode keeps the existing bridge pace and the no-WebGL SVG trace. With missing WebGL, the normal menu launch offers that real trace as well. Standalone Rally has fixed-step driving, input cleanup and a link to `/math-bridge.html` when WebGL is unavailable.
- `mathsdrive.html` and its internal `fallback.ts` belong to a separate unpublished graph-drive prototype. The fallback is still a stub in that unused prototype. Neither the Vite build nor the supported routes expose it. Do not ship that entry until its fallback and completion contract exist.
- L19 retains explicit subject IDs and functioning downloads. Pending deliverables remain typed, non-clickable rows. Free Roam does not mount the Phone pad; the standalone controller remains supported.
- [Room screenshots](room-wiring.md) document the authored QA scenes. [Cold-cache evidence](codex-startup.md) documents the chooser isolation. Neither establishes normal-world FPS.

## Browser checks

Chromium at 1366×768, with WebGL deliberately disabled: the Teacher Mode SVG trace moved all the way to x=24, y=2 with zero canvases, and the standalone Rally's fallback link loaded the actual six-function 2D bridge. The only console errors were the forced WebGL initialization errors. The first software run was slow and reached x=19 within a 40-second cap; the longer retry reached the finish. These are stills, not submitted gameplay recordings.

- [Teacher Mode finish](turn5-qa/teacher-2d-finish.jpg)
- [Standalone Rally 2D bridge](turn5-qa/rally-2d-fallback.jpg)
- [Chromium result](turn5-qa/integrated-fallback.json)

Full normal-world Academic traversal, actual Opera performance, whole-suite candidate status, and hardware FPS remain unverified.
