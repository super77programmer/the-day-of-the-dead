# Room wiring · Chromium evidence

Pinned baseline: `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb`. Captures use the local production build, Chromium/SwiftShader at 1366×768, and the QA hook's 640×360 canvas at the default pose and Lowest quality. These stills verify the real room geometry in the diagnostic render. Full-route play and hardware performance are separate checks.

| Room | Populated | What was wrong | Change | Screenshot |
|---|---|---|---|---|
| 13 Lantern Market | Yes | The QA hook built the far-east Remembrance Market, outside the guided camera’s view. | Use the production Lantern Quarter builder at the existing pose. | [Market](room-wiring/market.jpg) |
| 15 Paper-flower Workshop | Yes | The hook built the Artisan Quarter at a location outside the camera’s view. | Build the production preparation-home row. | [Workshop](room-wiring/workshop.jpg) |
| 16 Family Kitchen | Yes | The hook built the distant Remembrance Market. | Use the preparation-home row at the kitchen’s authored pose. | [Kitchen](room-wiring/kitchen.jpg) |
| 17 Preparation Home | Yes | The hook built the distant Remembrance Market. | Use the preparation-home row at the portraits room’s authored pose. | [Preparation](room-wiring/preparation.jpg) |

`npm run check` and `npm run build` passed. All four canvases reported `__qaReady` and sampled nonuniform pixels. Visual inspection confirmed usable room content, including work tables, furnishings, and occupants.
