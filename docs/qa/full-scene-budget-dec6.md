# Full-scene budget recovery, December 6

This is a checkpoint, not a passing release gate. No budget ceiling, audit
filter, visibility rule in the census, or school-PC target was relaxed.

`npm run audit:budget` at `46d7ce5`: exit 1, 22 breaches and one stale
owner (`street-south`). At this checkpoint: exit 1, 16 breaches, no stale
or unbudgeted owners. Those are the full-scene figures, not an FPS test.

| Realm | Draws before → after | Instances before → after | Geometry before → after | Textures / texture memory / point lights |
|---|---:|---:|---:|---|
| Living | 10,446 → 10,369 | 91,081 → 87,079 | 63.47 → 60.40 MiB | 122 / 158.79 MiB / 8, unchanged |
| Afterlife | 1,860 → 1,828 | 33,976 → 33,986 | 46.21 → 46.43 MiB | 37 / 51.03 MiB / 1, unchanged |

Afterlife clears every row (actors: 1,731 → 1,699 draws, limit 1,700).
The town total now holds its 90,000-instance ceiling; it is 69 draws above
10,300. Cemetery holds its 8,500-instance ceiling (8,954 → 5,622), the Detail
lane holds its 60-draw and 800-KiB ceilings (98 → 48, 1,167.7 → 696.6 KiB),
and the artisan geometry row now holds (2,726 → 1,650.5 KiB).

The street districts were not reassigned to an exempt owner: the actual
north and south batches are separated again and each is counted against
its existing row. World props keep their recorded instance matrices.
Cemetery corollas combine four original petals into a repeated template.
The Afterlife combines matching opaque splash/ripple batches and canopy
tints without changing the animation curves, and batches only inside the
rigid purchase prop, not across the shopper's wrist.

The 1366×768 school-PC sample also stayed within the existing limits.
Restoring street ownership and consolidating town props trades some
view-specific draw headroom for a lower whole-scene cost. Samples:
arrival 885 → 912, street 1,164 → 1,178, family home 634 → 651,
cemetery 1,133 → 1,113, Afterlife arrival 478 → 467.
Street triangles 1,506,049 → 1,555,471; budget 1,750,000.

Remaining breaches (all Living):
- Artisan-quarter: instances 6,655 > 6,600.
- Home: draws 108 > 78; instances 3,415 > 3,400.
- Upper home: draws 80 > 70; geometry 583.2 > 450 KiB.
- Street north: geometry 1,119.9 > 830 KiB.
- Street south: instances 793 > 780.
- Family avenue: draws 62 > 55; geometry 716.7 > 380 KiB.
- Crossing: draws 28 > 25; geometry 280.6 > 120 KiB.
- Actors: draws 7,623 > 7,400; instances 11,020 > 9,600; geometry
  36,936.7 > 36,000 KiB.
- Particles: instances 1,264 > 1,000.
- Total: draws 10,369 > 10,300.

No evidence that any remaining row is aspirational. Do not promote or use
the town totals as proof of laptop FPS. Mobile captions were not changed
during this audit pass.

## Follow-up: shared resident geometry

Matching immutable, already-baked body parts now share one mesh buffer per
palette. Character transforms, clothing materials and draw counts are
unchanged. Living geometry memory went from 60.40 to 38.19 MiB; actor
geometry from 36,936.7 to 16,097.9 KiB, under 36,000. The full audit now
reports 15 breaches, all Living, and still exits 1. Living draws and instances
remain 10,369 and 87,079. Afterlife totals are unchanged. The focused
resident, workshop, household and prop tests passed (30/30).

## Pass 2: upper-home geometry and furniture draws

Upper-home geometry now holds its existing limit: 583.2 → 437.8 KiB
(450 KiB limit). Eligible static batches use a uniform position decode; the
maximum tested displacement is bounded by 0.5 mm. Mesh bounds are still
measured in world space. Index order, normals, UVs, collisions and custom
material shaders are not changed by position packing.

Matching named furniture within the same room shares one draw, keeping
the original positions and each instance's colour. Home draws 108 → 98.
School-PC model: family home 651 → 641 and arrival 912 → 902; street
(1,178) and cemetery (1,113) unchanged. No hardware-FPS claim.

Whole-scene Living: 10,369 → 10,359 draws, 87,079 instances unchanged,
38.19 → 37.73 MiB geometry. Afterlife unchanged. The audit still exits 1
with 14 Living breaches, no stale or unbudgeted owners. Total Living draws
are 59 over the original limit. All existing limits remain in force.

## Actor draw pass: artisan checkout queues

Only the checkout-queue customers opt in. Opaque clothing and limb pieces
with the same material and render state now share vertex buffers per
character, with a single joint influence per vertex. This is an actual draw
batch, not a change to the audit. Their head and blink rig, hands' pose
controls, carried purchases, route occupancy and distant proxy stay in
place. The distance proxy is baked from the original model before near
pieces are assembled. Runtime shutdown releases the shared bone textures.

Living actors: 7,623 to 7,276 draws (limit 7,400). Living total: 10,359
to 10,012 draws (limit 10,300). Living instance counts are unchanged;
geometry is 39.93 MiB versus 37.73 MiB before. Afterlife totals are
unchanged. Twelve full-scene breaches remain; the audit still exits 1.
No scene limit changed. The actor tests compare original and batched
vertices under different poses and exercise near/far visibility.

## Geometry pass: gate masonry and family avenue

The front and back arch stones and the identical pillar pieces reuse packed
geometry. Their world transforms, triangle order and authored collision
footprints are retained. Street north: 1,052.8 to 741.5 KiB (limit 830);
draws 40 to 49 (limit 65), instances 1,471 to 1,499 (limit 1,550).

Two identical decorative skulls already in Family Avenue share geometry.
The crossing-side skull remains owned by Crossing. The avenue shares opaque
batches across the width of each street segment while blended surfaces
keep their original cells. Family Avenue: 550.1 to 361.7 KiB (limit 380),
62 to 47 draws (limit 55).

Living total: 10,012 to 10,006 draws; 87,079 to 87,146 instances; 39.93
to 39.44 MiB geometry. Afterlife remains unchanged. Nine full-scene
breaches remain. Crossing (214.5 KiB versus 120; 28 draws versus 25)
is the remaining geometry limit. No ceiling or audit rule changed.

### Crossing geometry

The same miniature uses repeated flower and socket geometry, with its
original material slots, scale, vertex transforms and triangle count.
The existing opaque crossing cells are combined into one short corridor
batch; transparent surfaces are unchanged. Suitable tiny index buffers
now use one byte per index rather than two, retaining every index. The
crossing-side sculpture stays charged to Crossing, as before.

Crossing geometry: 214.5 to 118.4 KiB (limit 120). Draws: 27 of 25,
still open. Street north and Family Avenue geometry continue to pass:
741.5 of 830 KiB and 361.7 of 380 KiB respectively. Living total:
10,005 draws, 87,173 instances, 39.35 MiB geometry. Afterlife is unchanged.
Eight breaches remain; the full audit still exits 1.

## Instance pass: fixed petal scatter

Selected ground-only petals now use fixed vertex buffers instead of
individual GPU transforms. This does not reduce the petal population:
the test checks the same triangle vertices and colours. Airborne and
animated petals are unchanged, and every district retains its instances'
original audit owner. A small geometry and draw trade-off is explicit.

| Owner | Instances before | Instances after | Original ceiling |
|---|---:|---:|---:|
| Actors | 11,020 | 9,580 | 9,600 |
| Particles | 1,264 | 984 | 1,000 |
| Artisan quarter | 6,655 | 6,595 | 6,600 |
| Home | 3,415 | 3,399 | 3,400 |
| Street south | 793 | 777 | 780 |

The particles geometry stays under budget at 395.8 KiB of 400.
Living total: 10,010 draws, 85,361 instances and 40.84 MiB geometry.
Afterlife is unchanged. The full audit still exits 1 with three draw
breaches: Home 99 of 78, Upper Home 80 of 70, Crossing 27 of 25.

## Draw gate closed

Compatible static room and crossing surfaces share a draw. They retain
their original textures, shadow class, triangle order and finish values.
Contiguous vertex ranges select colour, roughness, metalness and glow
without adding a per-vertex buffer. Incompatible materials stay separate.

Home: 77 / 78 draws. Upper Home: 63 / 70. Crossing: 20 / 25.
Living: 9,964 draws, 85,361 instances, 40.50 MiB geometry.
Afterlife: 1,828 draws, 33,986 instances, 46.43 MiB geometry.
Both realms hold every original row. The audit exits 0.

35 focused tests, typecheck and production build pass. The school-PC
model is under its limits (street: 1,156 / 1,200 draws). A software GLES 3
fixture compiled the finish hooks and rendered two indexed materials with
the expected pixel values. This is not a full hardware-browser visual or
FPS test. None of these results deploy or sign off the release.

## Stop 18: 390 × 844 portrait pass

The stationary sign was already inside the portrait camera at the
Preparation hold; the clip happened as the camera turned out of the
room while it still labelled the stop Preparation. The mobile-only fix
fades the entire sign before any glyph reaches the screen edge. On a
guided departure the sign stays hidden even if the camera swings across
it again. The desktop sign, bilingual text and world position stay put.

The CPU projection check on the exact remapped route reproduced the old
clipping at 390 × 844, and samples 121 positions across Preparation after
the fix. A 331 × 717 canvas was also tested. At the 390 × 844 hold the
one-line English caption reads “Room for memories.” and the plaque is
within roughly x=100–290 px. Both language variants still pass the
existing safe-margin test. 36 lettering/camera tests, typecheck and build
passed. This was a route and geometry test, not a real-phone walkthrough.
