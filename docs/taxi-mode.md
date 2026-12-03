# Marigold Meter taxi mode

`taxi.html` is a standalone, original top-down arcade taxi mode; it does not alter the site's entry flow. It runs from Vite at `/taxi.html` and is added as a separate build input. All art is drawn from canvas primitives at runtime. There are no imported game assets, sampled tracks, third-party code or copied text.

## Setting and play loop

The player drives a marigold-yellow Mexico taxi around a fictional Mexican festival district at night. The streets are dressed with original papel picado shapes, flower-lit passenger markers, neighborhood storefronts and a small ofrenda-radio stop. The generated radio tone and two-note horn are synthesized locally with Web Audio and stay silent until the player opts in. Money and road distance are shown in MXN and kilometres.

Drive to the current passenger and press **E** to start the pickup challenge. After boarding, the driver follows a destination marker; a seeded mid-ride challenge appears as the trip progresses. Stop near the destination and press **E** to solve the drop-off challenge. The fare meter grows from actual driven distance (`MXN 38` start fare plus `MXN 13/km`), and the shift totals three passenger fares. Math challenge level 1–5 is selected before the shift. Incorrect answers can be retried; hints count against the 100-point challenge score according to `docs/taxi-maths-rubric.md`.

## Controls

- **W / Up:** accelerate
- **S / Down:** brake while moving forward, reverse once nearly stopped
- **A / Left**, **D / Right:** steer
- **Space:** handbrake / controlled drift
- **E:** pick up or drop off when close to a marker
- **H:** horn
- **R** or the radio button: toggle the original Ofrenda Radio synth bed
- **Escape:** dismiss an open maths panel

The car uses a small pure kinematic model in `src/taxi/drive.mjs`: throttle and braking have inertia, steering authority depends on forward speed, lateral velocity decays with tire grip, and the handbrake reduces grip so the rear can slide before it settles. Off-road driving is slower. Decorative map elements are batched into canvas paths/rectangles; the update loop uses a capped time step, a bounded short-lived skid-mark list, and a pixel-ratio cap of 1.5 for school-PC rendering.

## Integration boundary

The game page imports only the taxi math API and its own canvas/physics modules. It is intentionally not wired through `src/main.ts`, which remains integrator-only. If a site menu link is desired, the integrator can point to `/taxi.html` without taking ownership of this mode's implementation. The standalone page is built by Vite's `taxi` HTML input and can be opened directly during local review.
