# Room wiring · Chromium evidence

Pinned baseline: `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb`. Captures use the local production build, Chromium/SwiftShader at 1366×768, and the QA hook's 640×360 canvas at the default pose and Lowest quality. These stills verify the real room geometry in the diagnostic render. Full-route play and hardware performance are separate checks.

| Room | Populated | What was wrong | Change | Screenshot |
|---|---|---|---|---|
| 13 Lantern Market | Yes | The QA hook built the far-east Remembrance Market, outside the guided camera’s view. | Use the production Lantern Quarter builder at the existing pose. | [Market](room-wiring/market.jpg) |
| 15 Paper-flower Workshop | Yes | The hook built the Artisan Quarter at a location outside the camera’s view. | Build the production preparation-home row. | [Workshop](room-wiring/workshop.jpg) |
| 16 Family Kitchen | Yes | The hook built the distant Remembrance Market. | Use the preparation-home row at the kitchen’s authored pose. | [Kitchen](room-wiring/kitchen.jpg) |
| 17 Preparation Home | Yes | The hook built the distant Remembrance Market. | Use the preparation-home row at the portraits room’s authored pose. | [Preparation](room-wiring/preparation.jpg) |

`npm run check` and `npm run build` passed. All four canvases reported `__qaReady` and sampled nonuniform pixels. Visual inspection confirmed usable room content, including work tables, furnishings, and occupants.

| Room | Populated | What was wrong | Change | Screenshot |
|---|---|---|---|---|
| 1 / street | Yes | The hook omitted the street frontage and paving. | Share the production facades and flower arch; include street paving. | [Street](room-wiring/street.jpg) |
| 20 Tomb | Yes | QA built a few floating primitive meshes. | Build the real cemetery/tomb district at its authored arrival pose. | [Tomb](room-wiring/tomb.jpg) |
| 21 Tombs | Yes | QA built proxy blocks in place of Tomb 4 and the side altars. | Use the real district builder and checkpoint pose. | [Tombs](room-wiring/tombs.jpg) |
| 23 Garden | Yes | The hook registered the street builder at the garden camera. | Use the existing remembrance garden with its candle and table geometry. | [Garden](room-wiring/garden.jpg) |
| opera | Yes | There was no Opera capture registration. | Add a named alias using the existing auditorium builder and parterre camera. Numeric Living World IDs remain stable. | [Opera](room-wiring/opera.jpg) |

QA culling now keeps large geometry that extends into the capture radius, even when its origin is far away. An exception or a uniform canvas leaves `__qaReady` false and exposes `__qaError`. The build and TypeScript checks passed. Opera evidence shows the furnished auditorium from the parterre; this is not a check of the live performance cycle.
