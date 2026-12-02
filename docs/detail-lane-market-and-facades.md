# Detail lane — market goods and facade ornament

Branch: `arena/511f730c-the-day-of-the-dead` (from `arena/reorg-three-modes`).
Scope: the artisan quarter and market lanes, plus per-district facade ornament.

## What ships

**Market goods** (`src/world/market-goods.ts`) — thirteen low-poly, vertex-coloured
templates, placed only through instancing:

| Template | Where it is used |
| --- | --- |
| fruit pile pyramid | lantern-market and artisan stall counters |
| fruit crate pyramid | ground stock behind stalls, avenue flower stall |
| pan de muerto pyramid / tray | bread stalls, both artisan and lantern markets |
| sugar skull cluster / riser | calavera stall, bread stall counter |
| candle cluster / tray | every stall, shop tills, memorial-market counters |
| pottery cluster / clay jar cluster / talavera plate stack | barro y talavera stall, shop counters |
| hanging paper label | under each stall's awning beam |
| marigold posy bunch | stall posts and counter corners |

Sizes are real (a pan de muerto is ~15 cm, a sugar skull ~15 cm tall, fruit ~8 cm) and every
template's origin is its own base plane, so goods are dropped straight onto a measured counter
board, shelf or the paving.

**Facade ornament** (`src/world/facade-ornament.ts`) — placed per district by
`src/world/facades.ts`:

- balconies with real iron railings, corbels, side returns, a flower trough and an optional
  cempasúchil swag;
- hanging merchant banners with gold fringe;
- window altars: a recessed niche, papel-picado arch, framed portrait, two tiers of marigolds,
  candles and a dish of fruit (a tiny ofrenda);
- printed wall notices, civic plaques, forged lantern brackets and a street-corner shrine.

District budgets, so each quarter reads differently:

| District | balconies | banners | window altars | notices | plaques |
| --- | --- | --- | --- | --- | --- |
| artisan quarter | 8 | 8 | 6 | 4 | 2 |
| lantern quarter | 5 | 6 | 4 | 3 | 2 |
| plazuela | 4 | 4 | 2 | 3 | 3 |
| family avenue | 3 | 5 | 5 | 3 | 2 |

Only elevations that face courtyard, street or lane are dressed; party walls shared between
the superstores take none, and walls that face the outer skyline take none.

## How it stays cheap and safe

- One shared material (`vertexColors`, double-sided) for every prop in the lane, i.e. the
  district's whole dressing is ~20 instanced draws and ~20 k triangles.
- `StaticDrawUsage` on every batch: the instance buffer is uploaded once and never rewritten.
  Nothing here sways, flickers, breathes or emits particles — those systems belong to other
  lanes, and `src/main.ts` is untouched.
- Every batch keeps `frustumCulled` with a real bounding sphere, so the round-20 culling,
  visibility and distance-LOD guarantees are unchanged. No rally visibility, render-policy,
  `disposeRally` or audio-manager code was modified.
- Placements are baked into the district root's space at build time (`InstancedProps`), so the
  neighborhood's existing material/zone batching leaves them exactly where they were authored.
- Ornament families use explicit clearances from the measured plaster face (the town's walls
  are 26 cm thick): flat notices on the face, a window altar recessed 7 cm into it, a balcony
  slab starting at the face and cantilevering out.

## Verification

`tests/detail-lane-dressing.test.mjs` builds the artisan and lantern quarters directly and
asserts:

1. every good and ornament is one static, frustum-cullable instanced draw with bounds;
2. no ornament instance is more than 30 % buried in a wall collider (measured per instance
   against the district's own solid boxes);
3. every good stands on a real support — paving, a counter/shelf board at hand height, or the
   awning beam a placard hangs from;
4. the dressing adds no `Points` and no dynamic instance buffer.

Measured: artisan quarter 37 goods + 31 ornament instances, lantern quarter 33 goods +
14 ornament instances, 29 instanced draws in total for both.

Commands run: `npx tsc --noEmit`, `npm test` (500/500), `npm run build`.
