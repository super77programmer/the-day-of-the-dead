# Lane 13 material contract

Owner: lane 13 (materials and procedural textures). Files: `src/remaster/assets/materials/**`, `src/remaster/assets/textures/**`.

## API

```ts
import {acquireMaterial, releaseMaterial, disposeUnused, buildMaterialSwatchScene} from './src/remaster/assets/materials/index.ts';

const wall = acquireMaterial({family: 'plaster', variant: 'lime', tier: 'low', widthM: 4.8, heightM: 2.6});
// ... use it on a mesh ...
releaseMaterial(wall);   // when the room that owns the mesh unloads
disposeUnused();         // frees materials and texture sets nothing references
```

- `family`: one of `plaster, terracotta, tile, wood-aged, wood-finished, fabric, rug, paper, wallpaper, metal, glass, stone, skin, foliage, flower, candle-wax, lantern`.
- `variant`: optional. Defaults to the family's first variant. See `families.ts`.
- `tier`: `'low'` (256 px) or `'high'` (512 px for hero families). Default `'low'`.
- `widthM` and `heightM`: physical size of the surface. Repeats derive from the family tile size.
- `tint`: optional multiplier on the albedo. Use this for low-cost variants. It does not create a new texture.

## Rules for consumers

1. Request materials through `acquireMaterial`. Do not construct new textures for these families.
2. Every acquire needs a matching `releaseMaterial`. Over-release throws.
3. Do not dispose the material or its textures yourself. The factory owns them.
4. Materials are shared. Do not mutate a shared material's colour or maps per mesh. Use `tint` instead.
5. Glass is `transparent`. Keep it out of the sector bake, which folds only opaque untextured meshes.

## Numbers

- Non-metal metalness 0. Metal metalness 1.
- Roughness is in `roughnessMap` (green channel). The scalar roughness is 1.
- Albedo maps are sRGB. Normal, roughness and emissive data maps are linear, except the emissive map, which is sRGB.
- Emissive families (lantern) use `emissiveIntensity` from `families.ts`.

## Integration (not yet done)

No room or district consumes this library yet. Lane 13 does not edit room files. Integration belongs to the asset-consuming lanes. They should replace flat `MeshStandardMaterial({color})` calls with `acquireMaterial` requests.
