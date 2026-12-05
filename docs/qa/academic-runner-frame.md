# Academic Playroom: WebGL runner integration

Status: host wired on the review branch. The existing tour keeps DDE 6 unless a compatible WebGL runner is deliberately supplied. It never picks a Canvas fallback. Do not turn on the release setting until the child artifact and target-device run pass.

## Enable in the private candidate only

1. Put the bridge-equipped runner's own single-file build at `public/project/runner3d.html`.
2. Build with `VITE_ACADEMIC_RUNNER_URL=/project/runner3d.html npm run build`.
3. Confirm the Academic Playroom opens the new frame after Insert CD. Ordinary DDE 6 outside the required maths activity remains available. Closing the runner or reloading it does not complete the gate.

The URL must be same-origin HTTP(S) and end in `/runner3d.html`. The host adds a new `tourToken` for every iframe/reload. The child must treat that as tour mode: disable level-select shortcuts and emit progress only for real finishes. The host never subscribes to a callback or custom DOM event.

## Messages

To the parent, send `postMessage` to the exact same origin. In standalone mode no parent messages are needed:

```js
{channel:'path-runner/v1', token:tourToken, type:'started', level:1}
{channel:'path-runner/v1', token:tourToken, type:'crashed', level:1, attempt:1}
{channel:'path-runner/v1', token:tourToken, type:'level-finished', level:1}
```

Crash attempt numbers start at 1 and continue across the entire current iframe session. Send six ordered level finishes. Continue becomes available after the sixth, and records at most one completion. Do not use level-select to simulate a successful run.

The separate `{source:'path-of-remembrance-runner',type:'runner:complete',version:1,completed:true,stageCount:6,stagesCompleted:6,totalTimeSeconds,retries,...}` report is display-only after the gate has already passed. It does not replace ordered progress.

Optional assist: only if actual solution playback exists, announce readiness with `{channel:'path-runner/v1',token:tourToken,type:'ready',supportsWatch:true}`. Then accept `{channel:'path-runner/v1',token:tourToken,type:'watch-start'}` from the current parent and its exact origin only. Reply with `{channel:'path-runner/v1',token:tourToken,type:'watch-finished'}` only after real playback ends. The host offers Watch after three failed attempts or four minutes of play, never before and never without the advertised capability. Until then, the player can reload the runner or leave Academic Tour for Free Roam without completion.

## QA

- Run the gate and frame tests (including stale frame, wrong origin, an out-of-order level and completion summary before all six levels).
- With the actual bridge artifact, verify the handoff on a 390×844 phone viewport and in Opera, including resize or rotate, keyboard/touch input, close before finish, retry, and actual continue after finishing.
- If the browser cannot create WebGL, use an honest retry/exit instruction rather than a visible substitute or automatic unlock. Record exact artifact SHA, FPS, the result of each level and proof of the next tour stop.
