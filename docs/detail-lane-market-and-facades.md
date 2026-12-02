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
| crossing (bridge landings) | 1 | 2 | 1 | 2 | 2 |
| market (lantern court, store) | 0 | 2 | 1 | 2 | 1 |

Only elevations that face courtyard, street or lane are dressed; party walls shared between
the superstores take none, and walls that face the outer skyline take none.

**Street surface dressing** (`src/world/surface-dressing.ts`) — the shopfront and paving layer:

- **Shop signs**: a painted board on two forged scroll brackets, hung square to the plaster
  at 2.60 m so it projects over the pavement. Board, cream field, painted heading, a four-
  colour trade emblem and a scrolled iron crest.
- **Canvas awnings**: a sloped canvas on timber ribs over the wider shop doors, with painted
  stripes, a scalloped hem and a turned front rail. Its front edge is 30 cm below the wall
  plate, so the lowest point of the cloth is 2.14 m.
- **Hanging cloth**: papel picado panels and a dyed cotton runner on a five-segment catenary
  rope, strung between buildings over a lane. Every strand is placed above 4.0 m, and the
  template's lowest point is 1.58 m below its rope.
- **Tile murals**: a talavera panel set into a blank pier — 24 tiles, a blue border, a painted
  sun with marigold petals and two small figures. Only placed on piers wider than the panel.
- **Cobble variation**: four merged sett templates — full fan, worn fan (a fifth of the setts
  lifted and rocked), smaller river setts and a stretcher-laid border run. However many
  patches a street gets, variation stays four instanced draws.

Per-district surface budgets:

| District | shop signs | awnings | tile murals | cloth strands |
| --- | --- | --- | --- | --- |
| artisan quarter | 5 | 3 | 3 | 2 |
| lantern quarter (court = market) | 4 | 2 | 2 | 3 |
| lantern quarter (bridge = crossing) | 2 | 1 | 2 | 2 |
| plazuela | 3 | 2 | 2 | 2 |
| family avenue | 4 | 2 | 2 | 2 |
| remembrance store | 3 | 2 | 1 | 0 |

Cobble patches are laid by the district builders where their paving is: 10 fans in the
artisan courtyard, 12 in the lantern court and across the bridge, 10 in the plazuela and
10 along the family avenue, all in the four variations.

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
4. shopfront ironmongery is street furniture at head height: signs at 2.3-3.2 m, awning plates
   at 2.4-3.1 m, tile murals at 1.2-2.4 m, cloth ropes above 2.4 m, and no cloth hem below
   1.95 m;
5. a hanging cloth spans more than 2.4 m of lane, so it reads as a strand and not a flag;
6. cobble variation is at most four merged templates, each laid flat (bounds under 0.12 m
   high) at paving height, and each 1.6-3.0 m across;
7. the dressing adds no `Points` and no dynamic instance buffer.

Measured across the four dressed districts: artisan 30 goods / 38 ornament / 4 shopfront /
10 cobble instances, lantern 27/16/12/12, plazuela 10/13/7/10, remembrance store 4/5/1/0 —
66 instanced draws in total, all on the lane's single vertex-colour material.

These four quarters are built directly by the test rather than through `createNeighborhood`,
so the named groups and instanced batches stay addressable.

Commands run: `npx tsc --noEmit`, `npm test` (500/500), `npm run build`.

## District wiring, after this pass

`src/world/facades.ts` defines one ornament budget per district character. Every profile now
has a real caller:

| profile | caller |
| --- | --- |
| `artisan` | `artisan-quarter.ts` — courtyard-facing elevations only |
| `lantern` | `lantern-quarter.ts` — east storefronts, landing houses |
| `plazuela` | `plazuela.ts` — arcade bays, street houses, court walls |
| `avenue` | `city-of-remembrance.ts` — the family avenue |
| `crossing` | `lantern-quarter.ts` — the bridge landings west of the canal |
| `market` | `lantern-quarter.ts` — the trading court east of the canal, and `memorial-market.ts` |

The lantern quarter is the district where two characters meet, so it runs both the `crossing`
and `market` profiles over the frontages on their own side of the canal: the bridge keeps a
sparse, civic, cloth-strung look, and the court east of it gets the shop signs, awnings and
tiled panels. That is the whole point of splitting the budgets — a visitor should be able to
name the difference after one walk.

## Notes for the next pass

- Cobble patches are placed from the district builders' own coordinates, so if a slab is
  rebuilt the patch list needs re-measuring. `placeCobblePatch` takes `{x, y, z, ry, s, kind}`;
  `y` is the paving surface, not the slab top.
- The hanging-cloth template's lowest point is 1.58 m below its rope. Any new strand must be
  strung above 3.55 m to keep a 1.95 m clearance, which the test enforces.
- Awnings are fixed to the wall, not post-supported: they suit a frontage with a lintel and a
  blank pier, not an open stall (the stalls have their own striped canopies).

## District wiring, after this pass

`src/world/facades.ts` defines one ornament budget per district character. Every profile now
has a real caller:

| profile | caller |
| --- | --- |
| `artisan` | `artisan-quarter.ts` — courtyard-facing elevations only |
| `lantern` | `lantern-quarter.ts` — east storefronts, landing houses |
| `plazuela` | `plazuela.ts` — arcade bays, street houses, court walls |
| `avenue` | `city-of-remembrance.ts` — the family avenue |
| `crossing` | `lantern-quarter.ts` — the bridge landings west of the canal |
| `market` | `lantern-quarter.ts` — the trading court east of the canal, and `memorial-market.ts` |

The lantern quarter is the district where two characters meet, so it runs both the `crossing`
and `market` profiles over the frontages on their own side of the canal: the bridge keeps a
sparse, civic, cloth-strung look, and the court east of it gets the shop signs, awnings and
tiled panels. That is the point of splitting the budgets — a visitor should be able to name
the difference after one walk.

## Notes for the next pass

- Cobble patches are placed from the district builders' own coordinates, so if a slab is
  rebuilt the patch list needs re-measuring. `placeCobblePatch` takes `{x, y, z, ry, s, kind}`;
  `y` is the paving surface, not the slab top.
- The hanging-cloth template's lowest point is 1.58 m below its rope. Any new strand must be
  strung above 3.55 m to keep a 1.95 m clearance, which the test enforces.
- Awnings are fixed to the wall, not post-supported: they suit a frontage with a lintel and a
  blank pier, not an open stall (the stalls have their own striped canopies).
