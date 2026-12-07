# Original Scenic Journey and Project Cinema

Compare the immutable v77 source, `b98f28786eb786faba193e40db65aa89afefb88a`, with the candidate commit on the same device. The first release is the Original route. Canals & Courtyards and Terraces & Towers keep their v77 routes while the Original route is under review.

| Proposed acceptance device | Browser and display | View |
| --- | --- | --- |
| Windows 11 laptop, Intel Core i5-1235U with Iris Xe integrated graphics, 16 GB RAM | Chrome stable, 60 Hz, plugged in | 1280 × 800 CSS px at DPR 1, then 640 × 480 for layout |
| Pixel 7, Tensor G2, 8 GB RAM, Android 16 | Chrome stable with Smooth Display off, 60 Hz | Native portrait, system display size at default |
| Managed infrastructure check, separate from acceptance | Debian 13, Chromium 156.0.8078.79, three virtual Intel Xeon Platinum 8573C cores, no exposed hardware GPU | 390 × 844 emulator setup and 1280 × 800 reference, when the browser relay is available |

For each build, log the exact device, OS and browser version, WebGL renderer, actual viewport, DPR, refresh rate, quality tier, motion setting and whether the cache is cold. Use Automatic and keep Motion on. Start each of three cold runs in a fresh browser profile and use the same network conditions. Use `?stats` and a browser performance trace. Record the interval from Scenic Tour activation to the first rendered gate frame, then take 20-second frame intervals around Crossing, Procession Court and a view from the opera stalls. The comparison view is the same direct camera destination in both builds. Capture a separate full 40-second recording of the candidate's actual scenic finale. Retain p50, p95, longest frame, frames over 33 ms and the active quality tier. Keep the device and measurement count beside every result. Target a median close to 16.7 ms and p95 at or below 20 ms.

Also verify on both device classes that one gate activation leads through both homes, crossings, and the seated opera without a second prompt. Cover Pause, Resume, Skip performance, returning to walking, reduced motion and audio consent. At the cemetery open Project Cinema, play French and German with captions, and choose a locally stored group-video sample. Switch films and close the cinema to verify audio stops and the screen goes back to its title. Confirm the academic book, film station and DDE still open as before.

The managed preview relay timed out opening port 4173. Cloud Chrome also timed out creating a live v77 tab. No hardware frame-time samples were collected. The geometry audit, unit tests and media checks do not substitute for a retained browser trace or physical phone playback.

## CPU geometry comparison

`node tools/scene-audit.mjs` sampled the same cameras at 1280 × 720 with stubbed textures and a scene graph, without a GPU. The stage measurements below are for the normal open stage; the scenic close adds two curtain meshes during its opening and closing cues.

| View | v77 meshes → candidate | v77 triangles → candidate |
| --- | ---: | ---: |
| Gate | 1,935 → 1,936 | 2,882,660 → 2,883,308 |
| First home | 578 → 577 | 763,802 → 763,778 |
| Crossing | 419 → 419 | 1,517,509 → 1,517,629 |
| Afterlife arrival | 449 → 449 | 1,319,319 → 1,319,439 |
| Opera stalls | 114 → 114 | 546,859 → 546,979 |

Counts record potential visible submissions in the existing CPU harness. They do not predict GPU throughput. The scenic runtime also skips detailed performer pose updates when the stage is outside the view frustum.
