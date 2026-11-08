# Six levels across the 3D town

The primary entrance action begins a six-level journey. Each level unlocks after the previous challenge is completed. The rest of the town can still be explored: choosing free exploration pauses the campaign and preserves its saved progress.

| Level | World location | Challenge |
| --- | --- | --- |
| 1 | The open home / offering room | Recognise what makes an ofrenda personal |
| 2 | The procession | Trace three lines and three parabolas, then explain continuity |
| 3 | The paper-flower home | Understand the meaning of marigolds |
| 4 | The family kitchen | Connect favourite food with remembrance |
| 5 | Among the memories / cemetery | Identify the elbow’s hinge movement |
| 6 | The final memorial | Choose respectful visiting behaviour and complete the journey |

The locations come from the actual camera-route stations, in increasing route order. Tests verify that they are distinct world positions, not six prompts placed at one coordinate. A numbered, unlit beacon marks the current level while approaching; it gives way to a readable arrival prompt when the visitor is within 2.8 model metres. Arrival uses the camera’s 3D position, so it also works during free walking. Completed places retain a subtle ground marker. Markers add no collision solids or scene lights.

Future levels can be previewed, but cannot be answered or traced early. Existing valid saved completions are preserved, including older saves completed out of order. The notebook explains the current level, offers clues and sources, and saves progress locally when storage is available. Its mathematical graph is a classroom route model, explicitly separate from the measured 3D camera path.

Completing all six levels enables the campaign’s lantern ending. Free exploration retains the original ending independently. The reading mode provides the equivalent sequence without WebGL, with the same saved progress. Foreign-language tasks remain outside this change.

## Rendering and input

- Automatic quality uses viewport size, DPR, primary pointer, optional memory/core hints and data-saving preference. It does not infer a device model from the user-agent string.
- Automatic rendering targets at most 1 million physical pixels on touch/constrained configurations and 1.8 million on other configurations. Manual high quality has a 2.4-million-pixel budget; lighter quality targets 650,000. DPR caps and adaptive tiers can reduce these further.
- Touch/constrained automatic configurations render at up to 30 FPS; other automatic configurations target up to 60. Input and level/narration callbacks continue between rendered frames.
- Sustained slow automatic-mode samples can reduce pixel density and eventually disable shadows. Startup warm-up and idle periods are excluded; manual quality choices remain manual. High-quality bloom is loaded only when requested on a sufficiently wide viewport, and its buffers are released when leaving that mode.
- With ambient motion off and an unchanged camera, the renderer reuses the existing frame. Camera movement, resizing, level state, lighting quality, guide/speech state and memorial changes invalidate that frame. Hidden/paused views retain their existing pause behaviour.
- Touch walking controls are available on large touch tablets as well as phones. They are selected by pointer capability rather than a laptop-width cutoff. Two simultaneous touches can walk and turn together.
- Compact phones use a smaller header and an uncluttered entrance. Guide/music remain accessible through the header and Journey settings; automatic touring is available in Journey. Captions have a contrasting surface, and hotspot labels avoid overlapping interface panels.
- Dynamic viewport height is applied as progressive enhancement, retaining the fixed-inset fallback for browsers without `dvh` support.

## Verification and practical limits

The unit/scene suite passed 97 tests with no failures or skips. TypeScript and the production build passed; the existing nonfatal bundle-size warning remains. The full browser workflow completed all six ordered 3D levels and the lantern ending, with saved progress, retry behaviour, graph tracing, quality switching and independent restart.

The device matrix checked 320×568, 390×844, 600×960, 768×1024, 820×1180, 1024×768, 1024×1366, 844×390, 1280×800, 1366×768 and 1920×1080. It used a touch-capable Chromium context with DPR 3, checked control overlap and bounds, verified the automatic pixel budget, and confirmed large-tablet touch controls. Pixel work stayed below one million for those touch configurations. Instrumented WebGL calls confirmed zero additional draws during the tested motion-disabled idle interval.

These are browser-emulation and software-rendering checks, not measurements on physical iPads, Android phones, or every laptop GPU/browser. They demonstrate the policies and tested layouts; they do not establish a universal frame rate. Unsupported WebGL retains a playable reading route.

Run the development server, then use:

```sh
npm run check
npm test
npm run build
node scripts/verify-device-levels.mjs
node scripts/verify-learning-trail.mjs
node scripts/verify-reading-trail.mjs
node scripts/verify-travel-transitions.mjs
node scripts/verify-level-ending.mjs
```

The browser scripts accept `APP_URL` and `CHROMIUM_PATH`. Evidence and screenshots are written under ignored `artifacts/`. Nothing in this change deploys the website or publishes the environment configuration.

The ending-specific browser check also passed: compact-phone automatic touring is accessible in Journey, the completed campaign reaches the lantern farewell, native dialog closure preserves keyboard focus at that farewell, and replay resets only the level campaign while preserving the remembrance dedication. Replay returns focus to the start action. The reading workflow was re-run with the ordered levels and passed, including forced WebGL failure and shared progress.

The browser matrix uses Chromium. Firefox and WebKit binaries were not installed in this environment; no Safari/Firefox engine or physical-device performance claim is made. A physical-device check should still cover iOS Safari, Android Chrome, tablet touch/keyboard changes, safe areas, and thermal/battery behaviour before a broad public release.
