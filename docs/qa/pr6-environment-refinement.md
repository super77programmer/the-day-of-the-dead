# PR #6: environment continuation and verification

## Base and scope

Reviewed and continued the user's `arena/bc8261a7-the-day-of-the-dead` at **674902b**. It includes the Academic 3D Journey, Read, Team Guide, regenerated documents, ten distinct Afterlife activities and saved results, sculpted characters, crowd proxies, smoother walking, revised glow/sky/lanterns, petal carpets, plaster market houses and far city/bridge scenery. Those changes are preserved. Earlier unfinished work from the older PR #5 checkout is checkpointed separately and was not merged over the user's newer implementation.

The requested scope covers architecture, characters, environment, both complete realms, distant scenery, clipping/camera issues and mobile performance. Code and CPU tests are evidence for specific changes; they do not establish rendered visual quality. This pass is **not signed off as complete**. PR #6 stays draft and unmerged; production hosting is unchanged while mandatory rendered QA is blocked.

## Implemented in this continuation

### Architecture and environment

- All **14 generated Living street/plaza house exteriors** receive full curved clay-tile courses, ridge tiles, timber rafters and gables using the same roof builder already used by the family villa. Their previously ignored paint argument now supplies five shared tinted-plaster materials with the existing plaster colour/normal/roughness maps. Existing windows, iron balconies, doors and room/route footprints are retained.
- All **five explorable Afterlife shop/pavilion shells** receive textured painted plaster, stone foundation courses and jamb bases, timber structure, Talavera trim and four shuttered side-window elevations each. The bakery and café get pitched clay-tile roofs; the florist has curved azotea coping; the gallery has a Talavera cornice and timber brackets; the remembrance pavilion gains a stone/tile drum beneath its existing dome. These elevations surround the existing usable interiors and preserve the user's activity props and interactions.
- Doorway petal carpets reuse the eight-triangle instanced petal mesh: 240 petals per shop, five additional instanced submissions. Two courtyard bougainvillea planters have matching solid footprints outside the main avenue, shop entrances and resident paths. Existing Living terrain, vegetation, carpets and the user's new sky lanterns remain intact.
- Rigid shop furnishings and architecture are batched **per room and material/attribute layout**, preserving texture/material references and vertex colours. Staff subtrees and instanced vegetation are excluded; the user's activity results are built separately after batching. No town-wide batch is introduced. The existing initially-visible Dead-scene object limit remains **1,320**, with no test-budget increase. Hidden activity results and distance proxies are excluded by that test; the raw stored object count is reported separately below.

### Characters, camera and recovery

- The original parade path and limb/held-prop animation are preserved. Its closest approach to the guided plaza camera was too tight: the Catrina's conservative body bounds came within **0.150 m**. The guided station moves from `[0.4, 1.75, -38]` to `[0.4, 1.75, -36.6]`, with the preceding approach adjusted and the exit routed along the clear outer viewing walkway. The whole guided plaza corridor is sampled against every parade phase, not only the stationary checkpoint. The measured minimum clearance across all seven parade figures and 145 samples over a complete lap becomes **1.546 m**. This is a geometric safety result, not proof that every rendered composition is unobstructed.
- New sculpted-face idle animation now updates only characters in the active realm, and skips invisible/cull-hidden/distance-proxy parts. In the actual authored scenes, the previous implementation updated all 156 Living heads and 30 Dead heads regardless of the selected realm. The new implementation updates 156/0 in Living and 0/30 in Dead. Dormant sky/halo updates are gated as well. Registrations are released when a realm is disposed; repeated actual Dead-world construction/disposal is tested for retained registrations.
- Cancelling either crossing restores the named memorial **in free walking mode**, unpauses the world and restores the appropriate recording while retaining a deliberate audio pause. Skip preserves La Bruja's existing playback position when already selected. Escape also recovers a crossing after its soundtrack has been stopped. Cancelling before the fade or while realm preparation is pending cannot start a delayed cinematic.

## Area-by-area coverage

| Requested area | Code reviewed / implementation | Tested evidence | Outstanding rendered inspection |
| --- | --- | --- | --- |
| Architecture | New work covers the 14 generated street/plaza exteriors and all five Dead shells; existing villa, artisan, evening and preparation architecture retained | Bounds, per-room submissions, open doorways, route/collision suite, batching geometry/material moments | Every elevation, texture scale, seams, roof joints, windows/balconies and other unchanged buildings at desktop/mobile distance |
| Characters | User's sculpted heads, clothes, hands, hats, gestures and walk easing retained; idle work scoped/cleaned up; plaza viewpoint moved | Actual seven-figure lap, hidden-part/realm freeze, disposal, existing NPC and held-prop tests | All hats/flowers/clothing, foot contact, pose transitions and perceived expressiveness |
| Environment | Dead doorway petals and two courtyard plantings added; existing terrain, Living vegetation/carpets and night atmosphere preserved | Plant collision footprints and avenue/door access, geometry and frame-policy tests | Petal depth/overlap, vegetation silhouette, lighting/exposure and terrain joins |
| World of the Dead | All five shells detailed around the user's ten-stop, ten-activity city | Story/activity persistence, interactions, routes, culling/object budgets | Complete on-foot city tour, interior composition, Arrival card/Abuela framing, return journey |
| Distant scenery | User's far villages, towers/spires, marigold bridge and three-draw Dead skyline retained | Existing culling/performance suite; CPU inventory below | Visibility/occlusion, depth/scale and bridge/city composition from all intended viewpoints |
| Existing defects | Plaza camera clearance and crossing recovery addressed | Geometric sweep and actual controller regressions | Rendered camera comfort, any remaining clipping or crowded sightlines |
| Optimization | Room batching and dormant character/sky work reduced; no pixel/detail/glow downgrade | Identical inventory method before/after, real transform-operation counts, existing desktop/touch quality tests | Actual FPS/frame-time traces, GPU memory, cold/warm first crossing and sustained mobile use |

“Every building looks realistic” and “all accessories are correct” are not verified claims. No automatic narration was added, and the two bundled recordings retain their order and native media clock.

## CPU scene inventory

`node tools/scene-audit.mjs /workspace/reviews/day-of-the-dead-674902b` and `node tools/scene-audit.mjs .`. Same 1280×720, 58° FOV, fixed cameras/time, stubbed textures, active realm and frustum tests. No runtime sky/halos, postprocessing, GPU time or FPS. These are visible mesh-submission inventories; earlier browser/headless draw-call measurements in `docs/journey-performance.md` use different views/configurations and are not directly comparable.

| View | Meshes before | Meshes after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Living Arrival | 788 | 789 | 1,445,983 | 1,438,855 |
| Street | 1,139 | 1,140 | 1,752,633 | 1,745,517 |
| Family home | 538 | 540 | 756,538 | 763,378 |
| Living concert (fixed legacy inventory camera) | 796 | 798 | 732,030 | 733,518 |
| Cemetery | 727 | 727 | 936,970 | 936,970 |
| Tomb | 167 | 167 | 456,004 | 456,004 |
| Portal | 330 | 336 | 509,866 | 513,034 |
| Dead Arrival | 515 | 530 | 542,778 | 556,662 |
| Dead concert | 531 | 535 | 260,312 | 262,520 |
| Dead pavilion | 549 | 572 | 540,346 | 561,418 |

The unculled initially-visible Dead scene increases from **1,290 to 1,317** draw objects, below the unchanged `< 1,320` test limit with only three objects of headroom. Counting every stored mesh/point, including hidden activity results and distance proxies, gives **1,428 to 1,455**. These counts do not include runtime sky/halo/postprocessing. Further decoration needs its own measurements rather than spending the remaining budget blindly.

The added elevations/vegetation modestly increase some views. Room batching retains the new architecture without raising the whole-scene budget. This does not establish desktop 50–60 FPS or mobile smoothness.

Reproduce the additional measurements:

```
node tools/plaza-clearance-audit.mjs /workspace/reviews/day-of-the-dead-674902b .
node tools/character-life-audit.mjs /workspace/reviews/day-of-the-dead-674902b .
```

## Mandatory browser QA: blocked, not passed

The shared managed Linux desktop was refreshed and found to have no running Chrome window. Starting Chromium through the supported desktop launcher returned no browser window. Direct cloud-browser creation fails with **“Browser Use could not read requirements.”** `sites-preview start /workspace/sites/day-of-the-dead-latest` fails with **“relay could not open browser port 4173: timed out waiting for relay readiness.”** The desktop screenshot showed the empty desktop, not the application. No desktop/mobile application screenshot, audible playback assessment, Console/Network capture, GPU measurement or rerender comparison was obtained in this environment.

The user explicitly requires rendered desktop/mobile QA before completion. The [Sites troubleshooting instructions](skill://plugin_connector_1p_689987207de08191979cf68eca2941c6/sites/references/troubleshooting.md) say to report infrastructure failures as unverified and continue checks/publication **“unless passing browser QA is required.”** This is why this branch remains draft without production publication. No network/sandbox protections or preview infrastructure were bypassed.

Use the [browser acceptance prompt](browser-city-test-prompt.md), plus these exact affected views: each of the 14 street/plaza exteriors; both sides/roof of all five Dead buildings; doorway carpets and courtyard planters; plaza for at least two whole parade laps; first/repeated portal with playing/paused/stopped audio; every shop/activity; and the intended far city/bridge viewpoints. Capture 1440×900 and 390×844 images with build SHA, quality tier, DPR and zoom; fix findings and rerender the same views. This remains outstanding, alongside the complete continuous journey and actual frame/audio measurements.


## Final verification and review

Exact implementation at **5635e180f6022ec70e09bea97c855d7d533d8dd3**:

- `npm test`: **272/272 pass**, no failures or skipped tests (195.52 seconds). The reviewed user base passed 261/261; this continuation adds 11 focused regression tests.
- `npm run check`: TypeScript passes with no errors.
- `npm run build`: production build passes (13.54 seconds).
- `git diff --check`: clean.
- Tests cover architecture/batching, actual parade transforms and camera route clearance, NPC/activity routes, collision floors, realm culling, active/hidden character updates and disposal, asynchronous crossing cancellation, walking recovery and paused music intent. A simulated DOM or CPU scene does not validate rendered composition, real audio, browser requests or GPU timing.

Reviewable implementation commits:

- `0470131`: crossing/music recovery and active-realm character updates.
- `f61a683`: textured/tiled elevations, bounded static batching, planting and plaza viewpoint.
- `5635e18`: complete guided plaza approach/exit clearance.

[Draft PR #6](https://github.com/super77programmer/the-day-of-the-dead/pull/6) · [Netlify PR preview](https://deploy-preview-6--dayofthedeadahmedramy.netlify.app/) · [Browser acceptance prompt](browser-city-test-prompt.md).

GitHub reported a successful Netlify preview check for the implementation commit. That confirms the preview build, not a rendered playthrough. The ChatGPT production site has not been updated by this continuation. Do not merge, mark ready or publish to production until the mandatory desktop/mobile inspection is completed and findings are fixed.
