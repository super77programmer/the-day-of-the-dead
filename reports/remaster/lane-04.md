# Lane 04 — Rooms 10–12

**Status:** `HEADLESS_PASS` for the standalone authored scene data; `PENDING_VISUAL_QA` for any claim about the game as integrated. No screenshots, GPU measurements, or visual scores are claimed.

## Baseline and outcome

| Room | Before defect count | Baseline evidence / root cause | After headless defects |
|---|---:|---|---:|
| 10 — Family Room | 3 | Owner reported three large opaque yellow rectangles over the Family Room view; source had no semantic view-coverage audit. | 0 |
| 11 — Bedroom | 1 | Owner reported the wardrobe dominated the bedroom view; source had no camera clearance audit. | 0 |
| 12 — Shared Lounge | 0 quantified | No specific room-12 screenshot defect count was supplied. Source had no authored focal-camera/material coverage report; visual baseline is unknown. | 0 |

Before values are owner-reported observations and source review, **not** a recreated legacy render or measured screenshot. See the machine-readable evidence in `lane-04.json`.

## Authored views (metres; target direction is authored, not geometric room-centre)

| Room | Name | Camera position | Camera target | FOV | Framing focus |
|---|---|---|---|---:|---|
| 10 | Casa de la Familia — Family Room | `[0, 1.62, -1.75]` | `[-1.2, 1.45, -1.4]` | 60° | Ofrenda and conversation nook |
| 11 | Dormitorio de la Familia — Bedroom | `[-1.5, 1.62, -3.6]` | `[-1.15, 1.2, -1.3]` | 60° | Bed and photograph altar |
| 12 | Sala de Lectura — Shared Lounge | `[0, 1.62, -1.75]` | `[1.2, 1.25, -1.0]` | 59° | Reading table and window |

The headless camera audit runs at both 1366×768 and 1920×1080. Conservatively projected mesh bounds intentionally exempt the specified focal furniture and floor rug; standalone props are grouped by semantic identity. This remains a screening estimate, not exact pixel visibility or occlusion proof.

## Remaster contents

- Three distinct purpose-led layouts with documented room dimensions, focal points, supporting furniture, navigable central space, and documented semantic props.
- Deterministic generated DataTexture material families (plaster, wood, terracotta/tile, fabric, indigo, turquoise, skin, and gold accents) with shared material reuse.
- Explicit window frame, glazing with emissive dusk proxy, muntins, curtains and tiebacks; layered skirting, wainscot and joists.
- Original NPC geometry with inventoried eyes, pupils, brows, nose, mouth, ears, hair, tunic, sash, hem, hands, legs and shoes.
- Reusable local candle glow, one shadow-casting directional key, and inexpensive contact-shadow decals.
- Low policy: one background NPC, nonessential detail/contact decals hidden, 30 FPS, DPR cap 1.0 and 512 px shadow map. High policy: 60 FPS, DPR cap 1.5 and 1024 px key shadow map.

## Evidence and verification

Run with `GIT_COMMIT=$(git rev-parse HEAD) node --experimental-strip-types scripts/remaster/audit-lane-04.ts` (Node 22 type stripping). It writes `reports/remaster/lane-04.json`, checks near-camera solids, face component inventory, textured major materials, windows, prop density, screen bounds at both desktop ratios, mesh/triangle estimates and lights/shadow receivers across high/low policies.

Tests: `node --test tests/remaster/lane-04/lane-04.test.mjs`.

**Known limitations:** The lane-owned module does not replace/wire the existing project room factories; that wiring is outside the lane's exclusive file ownership and the 24-room index is absent from this checkout. The conservative coverage estimate is not a ray-based occlusion result. Actual browser composition, interaction/accessibility preservation, all-24-room route regression, GPU draw calls, FPS, texture memory and human visual scoring need integration and independent browser/hardware QA. No copied assets or new dependencies are used. Existing French/German content and public/student credits are untouched.

**Integration instructions:** After integrator approval, map the lane's room IDs to the verified canonical 24-room registry, instantiate `buildRoom(id, quality)` on room entry, route only the three matching anchors to these scenes, and dispose on exit while retaining shared texture/material resources. Do not treat this standalone lane as the live room remaster until that integration is separately authorized and visually checked.

**Browser screenshot requirements:** `1366×768` and `1920×1080`, default anchors above; include frontal and three-quarter NPC portraits plus idle/walking poses after integration. Capture real unmodified frames and compare against the projected bounds. Mouse-movement regression and all-24-room interaction route remain pending.
