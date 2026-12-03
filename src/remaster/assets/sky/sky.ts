/**
 * LANE 12 — SKY (frozen contract).
 *
 * The original night sky of the Day of the Dead world: an indigo zenith falling
 * through violet into a marigold horizon, with a pale moon. The gradient is one
 * shared canvas texture for the whole world. It is the outside view of every window
 * and the sky of every exterior, so the palette matches the rest of the remaster.
 *
 * Contracts:
 *   - SKY_GRADIENT: ascending stops from 0 (zenith) to 1 (ground-level horizon).
 *   - MOON_DISC: a pale marigold moon with a halo. Pure data; the sky dome renders it.
 *   - SKY_TIERS: per-quality budgets (stars, dome segments, draw calls).
 *   - skyGradientTexture(): cached, sRGB, one allocation for the whole world.
 *
 * No image assets. Every colour is authored here.
 */
import * as T from 'three';

export interface SkyStop {readonly at: number; readonly color: string}

/** Zenith (indigo) → violet → marigold horizon. Stops are ascending from 0 to 1. */
export const SKY_GRADIENT: readonly SkyStop[] = Object.freeze([
  {at: 0, color: '#141838'},
  {at: .35, color: '#2a2a5a'},
  {at: .6, color: '#3a2f5e'},
  {at: .8, color: '#c8643a'},
  {at: .92, color: '#ff8a3c'},
  {at: 1, color: '#ffb066'},
]);

export const MOON_DISC = Object.freeze({
  color: '#fff1c9',
  haloColor: '#ffb066',
  /** Angular radius in radians (small, pale, low-contrast disc). */
  radius: .06,
  /** Direction from the viewer: upper-left of the sky, as in the reference composition. */
  direction: Object.freeze([-.45, .55, -.7]) as readonly [number, number, number],
  haloStrength: .35,
});

export type SkyTier = 'high' | 'low';
export interface SkyTierSpec {readonly stars: number; readonly domeSegments: number; readonly drawCalls: number}
export const SKY_TIERS: Readonly<Record<SkyTier, SkyTierSpec>> = Object.freeze({
  high: {stars: 900, domeSegments: 48, drawCalls: 4},
  low: {stars: 260, domeSegments: 24, drawCalls: 3},
});

let gradientCache: T.CanvasTexture | undefined;

/**
 * The procedural sky gradient as a shared texture. Guarded for minimal canvas stubs:
 * if the 2D context cannot build a gradient, the horizon colour fills the canvas.
 */
export function skyGradientTexture(): T.CanvasTexture {
  if (gradientCache) return gradientCache;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  const g = c.createLinearGradient ? c.createLinearGradient(0, 0, 0, 256) : null;
  if (g && typeof g.addColorStop === 'function') {
    for (const s of SKY_GRADIENT) g.addColorStop(s.at, s.color);
    c.fillStyle = g;
  } else {
    c.fillStyle = SKY_GRADIENT[SKY_GRADIENT.length - 2].color;
  }
  c.fillRect(0, 0, 64, 256);
  gradientCache = new T.CanvasTexture(canvas);
  gradientCache.colorSpace = T.SRGBColorSpace;
  gradientCache.name = 'Lane 12 sky gradient';
  return gradientCache;
}
