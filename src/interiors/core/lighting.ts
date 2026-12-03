import type {LightingPresetId} from './types.ts';

export interface LightingPreset {
  readonly id: LightingPresetId;
  readonly label: string;
  readonly ambient: {readonly color: string; readonly intensity: number};
  readonly key: {readonly color: string; readonly intensity: number};
  readonly fog: {readonly color: string; readonly density: number};
  readonly exposure: number;
}

/** Four presets cover the interiors. Values are data; each renderer adapter decides how to apply them. */
export const LIGHTING_PRESETS: Readonly<Record<LightingPresetId, LightingPreset>> = Object.freeze({
  'candle-warm': {
    id: 'candle-warm', label: 'Candle-warm home',
    ambient: {color: '#ffd9a0', intensity: 0.55},
    key: {color: '#ffb866', intensity: 0.9},
    fog: {color: '#2a1a14', density: 0.02},
    exposure: 1,
  },
  'dusk-cool': {
    id: 'dusk-cool', label: 'Dusk, cool blue',
    ambient: {color: '#9fb4d8', intensity: 0.45},
    key: {color: '#d6e2ff', intensity: 0.7},
    fog: {color: '#1a2236', density: 0.015},
    exposure: 1,
  },
  'night-practical': {
    id: 'night-practical', label: 'Night, practical lamps',
    ambient: {color: '#5c4a7a', intensity: 0.3},
    key: {color: '#ff9e4a', intensity: 1.1},
    fog: {color: '#120c1c', density: 0.03},
    exposure: 0.95,
  },
  'bright-study': {
    id: 'bright-study', label: 'Bright study',
    ambient: {color: '#fff4e6', intensity: 0.9},
    key: {color: '#ffffff', intensity: 0.6},
    fog: {color: '#2b2b33', density: 0.005},
    exposure: 1.05,
  },
});

export interface LightingValues {
  readonly ambient: {readonly color: string; readonly intensity: number};
  readonly key: {readonly color: string; readonly intensity: number};
  readonly fog: {readonly color: string; readonly density: number};
  readonly exposure: number;
}

/** Resolve a preset with an intensity scale (clamped to 0..1.5, so a weak PC can dial lights down). */
export function resolveLighting(id: LightingPresetId, intensityScale = 1): LightingValues {
  const p = LIGHTING_PRESETS[id];
  const s = Math.min(1.5, Math.max(0, Number.isFinite(intensityScale) ? intensityScale : 1));
  return {
    ambient: {color: p.ambient.color, intensity: p.ambient.intensity * s},
    key: {color: p.key.color, intensity: p.key.intensity * s},
    fog: {color: p.fog.color, density: p.fog.density},
    exposure: p.exposure,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb: readonly number[]): string {
  return '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
}

function mixColor(a: string, b: string, t: number): string {
  const ra = hexToRgb(a), rb = hexToRgb(b);
  return rgbToHex(ra.map((v, i) => v + (rb[i] - v) * t));
}

/** Blend two resolved lighting states; `t` is 0 at `a` and 1 at `b`. Used while a door fades. */
export function blendLighting(a: LightingValues, b: LightingValues, t: number): LightingValues {
  const k = Math.min(1, Math.max(0, t));
  const f = (x: number, y: number) => x + (y - x) * k;
  return {
    ambient: {color: mixColor(a.ambient.color, b.ambient.color, k), intensity: f(a.ambient.intensity, b.ambient.intensity)},
    key: {color: mixColor(a.key.color, b.key.color, k), intensity: f(a.key.intensity, b.key.intensity)},
    fog: {color: mixColor(a.fog.color, b.fog.color, k), density: f(a.fog.density, b.fog.density)},
    exposure: f(a.exposure, b.exposure),
  };
}
