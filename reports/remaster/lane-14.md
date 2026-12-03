# Lane 14 — Furniture and props library audit

- **Lane:** 14 — Furniture and props library
- **Commit:** bd44c85
- **Seed:** 7283 (deterministic procedural generation)
- **Quality tier:** high
- **Generated:** 2026-12-03T10:10:14.372Z
- **Library:** src/world/props.ts
- **Catalogue items:** 15

## Summary
- Total assets audited: 15
- Pass: 15
- Warn (spec/budget/grounding notes): 0
- Fail: 0

## Defect table

| Asset | Semantic class | Dimensions (w×h×d, m) | Triangles (budget) | Grounded | Finite | Deterministic | Materials | Within spec | Notes |
|---|---|---|---|---|---|---|---|---|---|
| `props.chair` | seat | 0.5×0.9×0.772 | 360 (1000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.table` | surface | 1.6×0.818×1.373 | 360 (4000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.wardrobe` | storage | 1.24×2.05×0.948 | 460 (4000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.bed` | surface | 2.2×1.55×3.37 | 992 (4000) | yes | yes | yes | MeshStandardMaterial vc | yes | double bed (w=1.5m) by design; exceeds single-bed width range |
| `props.floorLamp` | lighting | 0.44×1.98×0.44 | 252 (1000) | yes | yes | yes | MeshStandardMaterial; MeshStandardMaterial map; MeshBasicMaterial | yes | — |
| `props.tableLamp` | lighting | 0.28×0.67×0.28 | 300 (1000) | yes | yes | yes | MeshStandardMaterial map; MeshStandardMaterial; MeshBasicMaterial | yes | — |
| `props.plant` | decor | 0.48×0.9×0.457 | 424 (1000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.bookcase` | storage | 0.95×1.75×0.295 | 3720 (4000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.rug` | textile | 2.204×0.001×2.32 | 140 (1000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.frame` | decor | 0.8×1×0.09 | 180 (1000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.curtains` | textile | 2.88×0.989×0.08 | 160 (1000) | no | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.panDeMuerto` | food | 0.554×0.4×0.775 | 135 (1000) | no | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.ofrenda` | ceremonial | 0.9×1.04×0.815 | 1120 (2000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |
| `props.papelPicado` | decor | 2.549×0.422×0.012 | 38 (1000) | no | yes | yes | MeshStandardMaterial; MeshStandardMaterial map | yes | — |
| `props.books` | decor | 0.662×0.348×0.19 | 480 (1000) | yes | yes | yes | MeshStandardMaterial vc | yes | — |

## Per-asset detail

### `props.chair` — modelled chair
- Local bounds min: (-0.25, 0, -0.242) max: (0.25, 0.9, 0.53)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 1, triangles: 360 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.table` — modelled table
- Local bounds min: (-0.8, 0, -0.442) max: (0.8, 0.817, 0.93)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 1, triangles: 360 (budget 4000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.wardrobe` — modelled wardrobe
- Local bounds min: (-0.62, 0, -0.03) max: (0.62, 2.05, 0.918)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 1, triangles: 460 (budget 4000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.bed` — modelled bed
- Local bounds min: (-1.1, 0, -1.34) max: (1.1, 1.55, 2.03)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 5, triangles: 992 (budget 4000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true
- Notes: double bed (w=1.5m) by design; exceeds single-bed width range

### `props.floorLamp` — modelled floor lamp
- Local bounds min: (-0.22, 0, -0.22) max: (0.22, 1.98, 0.22)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 3, triangles: 252 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial; MeshStandardMaterial map; MeshBasicMaterial
- Within spec: true

### `props.tableLamp` — modelled table lamp
- Local bounds min: (-0.14, 0, -0.14) max: (0.14, 0.67, 0.14)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 4, triangles: 300 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial map; MeshStandardMaterial; MeshBasicMaterial
- Within spec: true

### `props.plant` — modelled potted plant
- Local bounds min: (-0.24, 0, -0.228) max: (0.24, 0.9, 0.228)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 1, triangles: 424 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.bookcase` — modelled bookcase
- Local bounds min: (-0.475, -0.05, 0.1) max: (0.475, 1.7, 0.395)
- Min Y (floor contact): -0.05m — grounded: true
- Meshes: 1, triangles: 3720 (budget 4000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.rug` — modelled rug
- Local bounds min: (-1.102, 0.005, -0.715) max: (1.102, 0.006, 1.605)
- Min Y (floor contact): 0.005m — grounded: true
- Meshes: 1, triangles: 140 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.frame` — modelled frame
- Local bounds min: (-0.4, -0.5, -0.014) max: (0.4, 0.5, 0.076)
- Min Y (floor contact): -0.5m — grounded: true
- Meshes: 1, triangles: 180 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.curtains` — modelled curtains
- Local bounds min: (-1.44, 1.64, 0.67) max: (1.44, 2.629, 0.75)
- Min Y (floor contact): 1.64m — grounded: false
- Meshes: 1, triangles: 160 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.panDeMuerto` — modelled pan de muerto
- Local bounds min: (-0.279, 0.34, -0.21) max: (0.275, 0.74, 0.565)
- Min Y (floor contact): 0.34m — grounded: false
- Meshes: 1, triangles: 135 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.ofrenda` — modelled ofrenda
- Local bounds min: (-0.45, 0, -0.235) max: (0.45, 1.04, 0.58)
- Min Y (floor contact): 0m — grounded: true
- Meshes: 4, triangles: 1120 (budget 2000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

### `props.papelPicado` — modelled papel picado
- Local bounds min: (-1.05, 2.578, -0.006) max: (1.499, 2.999, 0.006)
- Min Y (floor contact): 2.578m — grounded: false
- Meshes: 7, triangles: 38 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial; MeshStandardMaterial map
- Within spec: true

### `props.books` — modelled books
- Local bounds min: (-0.345, 0.02, 0.005) max: (0.317, 0.368, 0.195)
- Min Y (floor contact): 0.02m — grounded: true
- Meshes: 1, triangles: 480 (budget 1000)
- Deterministic: true, finite: true
- Materials: MeshStandardMaterial vc
- Within spec: true

> Headless validation only. Visual approval (VISUAL_PASS) requires browser verification and is not claimed here.