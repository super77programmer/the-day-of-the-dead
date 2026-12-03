/**
 * LANE 12 — LIGHTING PRESETS (frozen contract).
 *
 * Five presets cover the interiors and the lamp-lit spaces. Each preset is data
 * first, then `applyLightingPreset` materialises it as REAL lights on a parent
 * group: an ambient light, a hemisphere light and one key directional light.
 * Because the lights live on the room's group, they only contribute while that
 * room is visible.
 *
 * Quality tiers (`QUALITY_TIERS`):
 *   high  one shadow-casting key light, 1024 px map, up to 4 point lights.
 *   low   no shadow-casting light (contact shadows are substituted by
 *         `addContactShadow`), up to 2 point lights.
 *
 * Candle and lamp point lights are NOT created here. Room code places them at the
 * flames, using `candle` values from the preset as the colour and falloff, so the
 * point-light budget stays in one place.
 *
 * Exposure and tone mapping belong to the integrator. A preset's `exposure` value
 * is a recommendation; `applyLightingPreset` only reports it.
 */
import * as T from 'three';

export type LightingPresetId = 'candle-warm' | 'dusk-cool' | 'night-practical' | 'bright-study' | 'warm-hearth-glow';
export type QualityTier = 'high' | 'low';

export const LIGHTING_PRESET_IDS: readonly LightingPresetId[] = Object.freeze(['candle-warm', 'dusk-cool', 'night-practical', 'bright-study', 'warm-hearth-glow']);

export interface LightingPreset {
  readonly id: LightingPresetId;
  readonly label: string;
  readonly ambient: {readonly color: string; readonly intensity: number};
  readonly hemisphere: {readonly sky: string; readonly ground: string; readonly intensity: number};
  readonly key: {readonly color: string; readonly intensity: number; readonly position: readonly [number, number, number]};
  readonly fog: {readonly color: string; readonly density: number};
  readonly candle: {readonly color: string; readonly intensity: number; readonly distance: number; readonly decay: number};
  readonly exposure: number;
}

/** Every value is data. Intensities are in three.js units (physically correct lights off). */
export const LIGHTING_PRESETS: Readonly<Record<LightingPresetId, LightingPreset>> = Object.freeze({
  'candle-warm': {
    id: 'candle-warm', label: 'Candle-warm home',
    ambient: {color: '#ffd9a0', intensity: .55},
    hemisphere: {sky: '#ffe2b0', ground: '#3a2418', intensity: .30},
    key: {color: '#ffb866', intensity: .90, position: [-2, 4, 3]},
    fog: {color: '#2a1a14', density: .020},
    candle: {color: '#ffb35c', intensity: 14, distance: 4.5, decay: 2},
    exposure: 1,
  },
  'dusk-cool': {
    id: 'dusk-cool', label: 'Dusk, cool blue',
    ambient: {color: '#9fb4d8', intensity: .45},
    hemisphere: {sky: '#b8c8e8', ground: '#2a2436', intensity: .34},
    key: {color: '#d6e2ff', intensity: .70, position: [-3, 5, 2]},
    fog: {color: '#1a2236', density: .015},
    candle: {color: '#ffc27a', intensity: 10, distance: 3.5, decay: 2},
    exposure: 1,
  },
  'night-practical': {
    id: 'night-practical', label: 'Night, practical lamps',
    ambient: {color: '#5c4a7a', intensity: .30},
    hemisphere: {sky: '#4a3d6e', ground: '#1e1420', intensity: .25},
    key: {color: '#ff9e4a', intensity: 1.10, position: [2, 3, -2]},
    fog: {color: '#120c1c', density: .030},
    candle: {color: '#ffa552', intensity: 18, distance: 5, decay: 2},
    exposure: .95,
  },
  'bright-study': {
    id: 'bright-study', label: 'Bright study',
    ambient: {color: '#fff4e6', intensity: .90},
    hemisphere: {sky: '#fff6ea', ground: '#4a4038', intensity: .40},
    key: {color: '#ffffff', intensity: .60, position: [-1, 5, 2]},
    fog: {color: '#2b2b33', density: .005},
    candle: {color: '#ffe0a8', intensity: 8, distance: 3, decay: 2},
    exposure: 1.05,
  },
  'warm-hearth-glow': {
    id: 'warm-hearth-glow', label: 'Warm Hearth Glow',
    ambient: {color: '#ffcf94', intensity: .62},
    hemisphere: {sky: '#ffd8a0', ground: '#4a2412', intensity: .50},
    key: {color: '#ff9a3c', intensity: 1.05, position: [-1.5, 3.5, 2.5]},
    fog: {color: '#241408', density: .024},
    candle: {color: '#ff9f48', intensity: 16, distance: 4.8, decay: 2},
    exposure: 1.02,
  },
});

export interface QualityTierSpec {
  /** Shadow-casting lights allowed in the tier. */
  readonly shadowLights: number;
  /** Shadow map size in px when a light casts (0 when none does). */
  readonly shadowMapSize: number;
  /** Real point lights allowed near the camera. */
  readonly pointLights: number;
  /** How contact grounding is produced. */
  readonly contactShadows: 'shadow-map' | 'blob-decal';
}

export const QUALITY_TIERS: Readonly<Record<QualityTier, QualityTierSpec>> = Object.freeze({
  high: {shadowLights: 1, shadowMapSize: 1024, pointLights: 4, contactShadows: 'shadow-map'},
  low: {shadowLights: 0, shadowMapSize: 0, pointLights: 2, contactShadows: 'blob-decal'},
});

export interface LightingHandle {
  readonly id: LightingPresetId;
  readonly tier: QualityTier;
  readonly ambient: T.AmbientLight;
  readonly hemisphere: T.HemisphereLight;
  readonly key: T.DirectionalLight;
  readonly fogColor: T.Color;
  readonly fogDensity: number;
  readonly exposure: number;
  dispose(): void;
}

/** Materialise a preset as real lights on `parent`. `intensityScale` is clamped to 0..1.5. */
export function applyLightingPreset(parent: T.Object3D, id: LightingPresetId, tier: QualityTier = 'high', intensityScale = 1): LightingHandle {
  const preset = LIGHTING_PRESETS[id];
  const spec = QUALITY_TIERS[tier];
  const s = Math.min(1.5, Math.max(0, Number.isFinite(intensityScale) ? intensityScale : 1));

  const ambient = new T.AmbientLight(preset.ambient.color, preset.ambient.intensity * s);
  ambient.name = `${id} ambient`;
  const hemisphere = new T.HemisphereLight(preset.hemisphere.sky, preset.hemisphere.ground, preset.hemisphere.intensity * s);
  hemisphere.name = `${id} hemisphere`;
  const key = new T.DirectionalLight(preset.key.color, preset.key.intensity * s);
  key.name = `${id} key`;
  key.position.set(...preset.key.position);
  key.target.position.set(0, 0, 0);
  key.castShadow = spec.shadowLights > 0;
  if (key.castShadow) {
    key.shadow.mapSize.set(spec.shadowMapSize, spec.shadowMapSize);
    key.shadow.camera.left = -4;key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;key.shadow.camera.bottom = -4;
    key.shadow.camera.near = .5;key.shadow.camera.far = 12;
    key.shadow.bias = -.0005;
  }
  parent.add(ambient, hemisphere, key, key.target);

  return {
    id, tier, ambient, hemisphere, key,
    fogColor: new T.Color(preset.fog.color),
    fogDensity: preset.fog.density,
    exposure: preset.exposure,
    dispose() {
      parent.remove(ambient, hemisphere, key, key.target);
      key.shadow?.map?.dispose();
    },
  };
}
