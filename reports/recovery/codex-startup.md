# Chooser cold-start recovery

The Rally iframe mounts only when its dialog opens and is removed on close. Reading markup and its event bindings mount on first use. The cinema poster and comic hydrate when the cinema opens. Three.js, materials and the director/guide are loaded from the 3D entry instead of through the root shell's static imports.

Three fresh Chromium/SwiftShader contexts per build, 1366×768, DPR 1, Chrome Network cache disabled, same uncompressed loopback server and machine. Capture from navigation through 3.2 seconds after the chooser is visible, before any selection. Data / Files is measured separately from click to visible Close control. This is not a throughput estimate for the live Site.

| Median / observed | Before | After |
|---|---:|---:|
| Requests per cold load, including child frame | 47 | 24 |
| CDP encoded transfer bytes | 6,022,294 | 1,201,515 |
| Chooser visible | 5,212 ms | 672 ms |
| Data / Files opening | 194 ms | 130 ms |
| Cold Rally iframe | 1 | 0 |
| Cold Three.js / world | Requested | Absent |
| Hidden reading/cinema artwork | Requested | Absent |

All three runs opened and closed Data / Files. The separate /?no3d fallback rendered the reading title and artwork. The key art for the entrance cover remains. Raw timing and request lists are in [before](startup-before.json) and [after](startup-after.json).

TypeScript and the production build passed. Focused tests reported 20 pass, 1 fail and 3 TODO. The Data / Files seven-subject assertion already fails on pinned RC23-01. Full interactive world and hardware timings were not taken in this milestone.
