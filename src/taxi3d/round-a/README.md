# Calle Taxi 3D · round A

A third-person driving lane for the Calle Taxi cab: a 600 × 600 m town of roads, buildings, traffic,
passenger kerbs, speed cameras and a radio. Written from scratch; no assets, samples or third-party code.

## Shared contract

- Units: metres, Y up, time in seconds. The world is 600 × 600 m, centred on the origin.
- Lanes: 4 m wide. A street is two lanes (8 m); an avenue is four (16 m). Avenues run along x = 0 and z = 0.
- Yaw: 0 faces −Z. Forward = (−sin yaw, −cos yaw), right = (cos yaw, −sin yaw), matching Three.js `rotation.y`.
- Car state: `{pos, yaw, vel:{x,z}, speed, steer, drifting, boost}`. `steer` is +1 for a left turn.
- Colliders: axis-aligned boxes `{min:{x,z}, max:{x,z}}` (`Box2`). The buildings are the colliders.

## Modules (pure unless marked)

| File | Role |
|---|---|
| `constants.ts` | World, lane and car constants |
| `rng.ts` | Seeded random numbers |
| `city.ts` | Town layout from one seed: roads, buildings, plazas, kerbs, camera spots, traffic rings |
| `physics.ts` | `stepCar` (drive, grip, drift, boost) and `resolveCollisions` (boxes and world edge) |
| `traffic.ts` | Cars on ring loops with headway |
| `passengers.ts` | Rider calls, pickups, metered fares, failed rides |
| `speed-cameras.ts` | Flash once per pass over the limit, re-arm after leaving |
| `radio.ts` | Three original stations; procedural PCM for loops, horn and crash |
| `game.ts` | `createGame` and `stepGame`: one deterministic step, sub-stepped to 1/20 s |
| `camera.ts` | Chase camera maths |
| `scene.ts` | **Three.js** builder: `buildCityScene(state)` returns `{root, sync, objectCount, dispose}` |

The page owns the renderer, the animation loop, the HUD and the audio output. The lane creates no
renderer and touches no DOM.

## Tests

`node --test tests/taxi3d/*.test.mjs` (55 cases). They load the TypeScript source through
`tests/helpers/source-loader.mjs`. They are not in the `npm test` glob (`tests/*.test.mjs`).

## Not verified here

- Nothing has been rendered in a browser. The scene is verified by a headless build of the Three.js
  objects (counts, finite transforms, dispose), not by pixels.
- There is no page, no `src/main.ts` wiring and no entry in `vite.config.ts`. The integrator adds those.
- Driving feel (grip, drift and boost numbers) is tuned by tests on the numbers only, not by playing it.
