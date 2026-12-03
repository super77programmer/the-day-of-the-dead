# Lane 02 — Rooms 4–6 Remaster QA Report

- **Branch:** arena/8b49d813-the-day-of-the-dead
- **Base commit:** d5560f651f76cb9836e076166663632d616e6807
- **Viewports:** 1366x768, 1920x1080
- **BEFORE defects:** 60
- **AFTER defects:** 0
- **Pass:** true

## Before/After defect table

| Room | Variant | Viewport | Rule | Object | Detail | Severity |
|------|---------|----------|------|--------|--------|----------|
| room-04-bedroom | before | 1366x768 | flat-wall | bedroom west wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1366x768 | flat-wall | bedroom east wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1366x768 | flat-wall | bedroom south wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1366x768 | flat-wall | bedroom north wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1366x768 | flat-floor | bedroom floor | floor has no procedural texture | P1 |
| room-04-bedroom | before | 1366x768 | window-no-treatment | bedroom window | light=false curtain=false | P1 |
| room-04-bedroom | before | 1366x768 | character-incomplete | bedroom resident | face=false hair=false clothing=true | P0 |
| room-04-bedroom | before | 1366x768 | off-palette | room | 1 off-palette material(s) | P2 |
| room-04-bedroom | before | 1920x1080 | flat-wall | bedroom west wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1920x1080 | flat-wall | bedroom east wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1920x1080 | flat-wall | bedroom south wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1920x1080 | flat-wall | bedroom north wall | wall has no procedural texture | P1 |
| room-04-bedroom | before | 1920x1080 | flat-floor | bedroom floor | floor has no procedural texture | P1 |
| room-04-bedroom | before | 1920x1080 | window-no-treatment | bedroom window | light=false curtain=false | P1 |
| room-04-bedroom | before | 1920x1080 | character-incomplete | bedroom resident | face=false hair=false clothing=true | P0 |
| room-04-bedroom | before | 1920x1080 | off-palette | room | 1 off-palette material(s) | P2 |
| room-05-kitchen | before | 1366x768 | flat-wall | kitchen west wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1366x768 | flat-wall | kitchen east wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1366x768 | flat-wall | kitchen south wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1366x768 | flat-wall | kitchen north wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1366x768 | flat-floor | kitchen floor | floor has no procedural texture | P1 |
| room-05-kitchen | before | 1366x768 | window-no-treatment | kitchen window | light=false curtain=false | P1 |
| room-05-kitchen | before | 1366x768 | character-incomplete | kitchen resident | face=false hair=false clothing=true | P0 |
| room-05-kitchen | before | 1366x768 | sparse-props | room | 0.35 props/m² (< 0.5) | P2 |
| room-05-kitchen | before | 1366x768 | off-palette | room | 3 off-palette material(s) | P2 |
| room-05-kitchen | before | 1920x1080 | flat-wall | kitchen west wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1920x1080 | flat-wall | kitchen east wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1920x1080 | flat-wall | kitchen south wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1920x1080 | flat-wall | kitchen north wall | wall has no procedural texture | P1 |
| room-05-kitchen | before | 1920x1080 | flat-floor | kitchen floor | floor has no procedural texture | P1 |
| room-05-kitchen | before | 1920x1080 | window-no-treatment | kitchen window | light=false curtain=false | P1 |
| room-05-kitchen | before | 1920x1080 | character-incomplete | kitchen resident | face=false hair=false clothing=true | P0 |
| room-05-kitchen | before | 1920x1080 | sparse-props | room | 0.35 props/m² (< 0.5) | P2 |
| room-05-kitchen | before | 1920x1080 | off-palette | room | 3 off-palette material(s) | P2 |
| room-06-family-room | before | 1366x768 | near-opaque-mesh | family room yellow rectangle 1 | 0.70 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1366x768 | near-opaque-mesh | family room yellow rectangle 2 | 0.57 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1366x768 | near-opaque-mesh | family room yellow rectangle 3 | 0.70 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1366x768 | flat-wall | family room west wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room east wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room south wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room north wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room yellow rectangle 1 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room yellow rectangle 2 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-wall | family room yellow rectangle 3 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | flat-floor | family room floor | floor has no procedural texture | P1 |
| room-06-family-room | before | 1366x768 | window-no-treatment | family room window | light=false curtain=false | P1 |
| room-06-family-room | before | 1366x768 | character-incomplete | family room resident | face=false hair=false clothing=true | P0 |
| room-06-family-room | before | 1920x1080 | near-opaque-mesh | family room yellow rectangle 1 | 0.70 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1920x1080 | near-opaque-mesh | family room yellow rectangle 2 | 0.57 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1920x1080 | near-opaque-mesh | family room yellow rectangle 3 | 0.70 m from camera (< 0.75 m) | P0 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room west wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room east wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room south wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room north wall | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room yellow rectangle 1 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room yellow rectangle 2 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-wall | family room yellow rectangle 3 | wall has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | flat-floor | family room floor | floor has no procedural texture | P1 |
| room-06-family-room | before | 1920x1080 | window-no-treatment | family room window | light=false curtain=false | P1 |
| room-06-family-room | before | 1920x1080 | character-incomplete | family room resident | face=false hair=false clothing=true | P0 |
| room-04-bedroom | after | 1366x768 | — | — | CLEAN | — |
| room-04-bedroom | after | 1920x1080 | — | — | CLEAN | — |
| room-05-kitchen | after | 1366x768 | — | — | CLEAN | — |
| room-05-kitchen | after | 1920x1080 | — | — | CLEAN | — |
| room-06-family-room | after | 1366x768 | — | — | CLEAN | — |
| room-06-family-room | after | 1920x1080 | — | — | CLEAN | — |

## Metrics (AFTER)

| Room | Viewport | Meshes | Instanced | Triangles | Textured/Untextured | Props/m² | Objects | Lights |
|------|----------|--------|-----------|-----------|---------------------|----------|---------|--------|
| room-04-bedroom | 1366x768 | 28 | 2 | 784 | 13/15 | 0.5 | 13 | 1 |
| room-04-bedroom | 1920x1080 | 28 | 2 | 784 | 13/15 | 0.5 | 13 | 1 |
| room-05-kitchen | 1366x768 | 29 | 3 | 836 | 13/16 | 0.5 | 15 | 1 |
| room-05-kitchen | 1920x1080 | 29 | 3 | 836 | 13/16 | 0.5 | 15 | 1 |
| room-06-family-room | 1366x768 | 27 | 2 | 772 | 12/15 | 0.63 | 13 | 2 |
| room-06-family-room | 1920x1080 | 27 | 2 | 772 | 12/15 | 0.63 | 13 | 2 |