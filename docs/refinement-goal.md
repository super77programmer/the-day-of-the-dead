# Refinement goal

Polish the entire 3D journey, music, resident behavior and involvement, and a minimal, refined interface. Preserve the two worlds, full exploration, separate optional project challenges, the owner's local recordings, and the group's own spoken narration. Treat quality as a measurable release standard; do not claim absolute perfection or a real-device playtest without evidence.

## Implemented

- Collision-aware pedestrian routines, finite greetings and conversations, floor/wall awareness, personal space and blocked-route recovery. Corrected the workshop route and initial rendered placement.
- Five articulated Afterlife shopkeepers with names, distinct work gestures and optional bilingual conversation. Re-spaced parade figures and dancers.
- Talk prompts and shopkeeper greetings require an actual nearby visitor inside the shop on the correct floor; prompts disappear outside rather than following a stale destination label.
- Native local playback: Quiéreme mucho in the Living World, La Bruja in the Afterlife. The camera and performances follow playback; ordinary residents have a separate simulation clock so pausing music does not freeze town life.
- Clear entrance choices. Guided journey starts the music tour directly; presentation notes remain available from the menu.
- A smaller persistent control dock, a genuinely compact music pill with a direct play/pause button, contextual interactions, and companion/world-travel options in the controls menu. Mobile walking controls and soundtrack controls occupy separate areas.

## Release checks

The current review build passed 232 tests, TypeScript, and the production build. Both included recordings matched their manifest checksums and decoded end to end. See [scene inventory](performance/README.md) for reproducible before/after CPU counts and their limits.

Run TypeScript, the complete application suite and the production build. Preserve media checksums. The suite includes ten-minute simulations of all thirty pedestrians, actual animated body-envelope checks, a full Afterlife parade lap, shopkeeper counter/wall checks, bilingual conversation behavior, menu keyboard/focus behavior, and floor/proximity checks.

## Outstanding verification

The user explicitly requested browser testing. The latest browser navigation attempt returned `Browser Use could not read requirements`. Native desktop text input also failed because the Chromium AT-SPI provider was unavailable and the registry reported zero provider connections. A screenshot of the browser's blank start page does not establish a game playthrough. Managed preview previously failed its relay readiness check.

Actual PC visual review, GPU frame timing, audible synchronization and a full interactive journey remain unverified. Resume those checks when browser control works; do not replace them with claims based on automated simulations. Codex Goals exposes completion/blocking controls in this session; no goal-creation/editing operation was available through tool discovery.

## Release state

Version 26 remains live with the completed NPC update (PR #4, source `48c77377a1f514990b0ea6c0c12d30d149653adc`). The follow-up UI, activation, timing and adaptive-quality work is a review branch. The latest [creative direction](creative-direction.md) requires browser verification before merging or replacing production. That condition remains blocked by browser tooling, so this branch is not published.

## Current Arrival follow-up

Rigid decoration/prop batching reduces the offline Arrival inventory from 3,212 to 3,050 meshes and the Living concert from 874 to 772. Full-frame renderer counters now include composed passes correctly. See the [updated measurements](performance/README.md) and [pending PC release checklist](performance/pc-release-checklist.md). The owner requires the PR to remain draft and explicitly prohibits merge/deployment/publication without new authorization.

## Arrival and recovery implementation

The [current follow-up](performance/arrival-deferral-and-restoration.md) reduces Arrival from 3,050 to 1,280 offline visible meshes using conservative occlusion behind the existing fully opaque skull mask. Nine other sampled views are unchanged. Named checkpoint restoration, settings, discovered checkpoint persistence and backup compatibility are implemented and tested. PC/browser verification and full action-dependent NPC memory remain outstanding.

## Recovery integration follow-up

[Recovery and background playback](performance/recovery-integration.md) documents retained-lantern checkpoint/hotspot recovery, cancellation of pending Living World visits on Afterlife entry, and application-level tab-switch handling that preserves the native soundtrack. Both songs are covered by an integrated background test. The latest browser retry is still blocked before navigation; 222 tests, TypeScript and production build passed.

## Frame pacing and the Afterlife story

The [latest pass](performance/frame-pacing-and-afterlife-journey.md) fixes dirty-frame cap bypass, reduces Automatic rendering cost, caches static transforms, and adds ten visitor-paced remembrance chapters with saved symbolic actions, character responses and a return to the Living World. Named checkpoint handoff is corrected. This supplies a dedicated Afterlife story experience on top of the existing explorable districts; chapter visits remain explicit safe-point cuts, and new story text is English. Actual PC performance/visual validation remains pending.
