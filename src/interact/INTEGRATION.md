# R35 interaction hooks for the integrator

No entry-flow or renderer code is changed here. The interaction package is data/state-only, has no per-frame object creation, and leaves world meshes, UI, audio and persistence to the host.

## Hook points

1. **District build / NPC authoring:** place a resident marker and bind `kind: 'npc'`, `districtId` from `DISTRICTS`, plus world-space `position`. Names and short branching dialogue are authored in `catalog.mjs`.
2. **Usable props / pickups:** tag scene props with the `OBJECTS` ids (`gate-candle`, `workshop-bell`, `plaza-bell`, `market-lantern`, `spare-guitar`, `bread-basket`, `market-token`, `paper-feather`). Add `position` and `kind:'object'` to target records. On success, route emitted action events to existing candle, bell, instrument audio/animation or inventory UI; do not create a mesh each frame.
3. **Free Roam input:** create one `createInteractionSystem()` and `createInteractionInput({system,getTarget,onResult})` per world session. Bind the adapter's `keydown`/`keyup` to document/world input. `getTarget` returns the currently surfaced nearest NPC/object enriched with `playerPosition`; `nearest()` can provide target+prompt candidates using the configured 2.4 m default range. Disable/stop car mode during conversation and preserve existing pause/modal controls.
4. **HUD:** show `nearest(...).prompt`; render dialogue result `name`, `role`, `text`, and `choices`. Choice buttons call `system.talk(districtId,index)` (E opens the first line). Render `system.goal(districtId)` as a small optional district task; `complete` is state-derived.
5. **Vehicle:** create `createDriveModel()` only for Free Roam. Feed normalized throttle/steer values and capped frame `dt` to `step()`, apply returned `x,z,yaw` to a prebuilt vehicle root, and clamp/collide against the existing walkable map. Release controls via `stop()` when leaving the vehicle or pausing. Host owns vehicle geometry, camera and collision.

## Contract

`system.interact(target)` enforces proximity and one-shot props, checks purchase cost, records pickups/events, and emits plain event records through `onEvent`. Inventory and goals are queryable; no save format is imposed. The vehicle is a small deterministic arcade model (13 m/s cap, capped 50 ms integration step), not a new physics engine. E key-repeat/held-key repeats are suppressed by the adapter. Keep the host's existing key focus, text-input, modal and accessibility rules authoritative.
