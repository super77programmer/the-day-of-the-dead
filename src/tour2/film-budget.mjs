/**
 * FILM BUDGET — keeps the woman-with-lantern arrival (Marisol's film) light.
 *
 * The arrival is a short, fixed-path camera move. Nothing in the film needs a fresh
 * sun-shadow map on every frame: the sun does not move, and the shadows of residents
 * change slowly. So while the film plays, the shadow map is refreshed on every
 * `every`-th frame instead of every frame, and it is restored to the live setting
 * when the film ends. The tour itself (after the film) keeps full shadows.
 *
 * Pure and renderer-agnostic: it only reads and writes `renderer.shadowMap`, so it is
 * testable with a plain object and never touches the scene graph.
 */

/** Refresh the sun's shadow map on one frame in this many while the film plays. */
export const FILM_SHADOW_EVERY = 4;

/**
 * @param {{shadowMap?:{autoUpdate:boolean;needsUpdate:boolean}}|null|undefined} renderer
 * @param {number} [every]
 */
export function createShadowPacer(renderer, every = FILM_SHADOW_EVERY) {
  const shadowMap = renderer?.shadowMap;
  const interval = Math.max(1, Math.floor(every) || 1);
  let active = false;
  let saved = true;
  let frame = 0;
  return {
    /** True while the film's shadow budget is in force. */
    get active() {
      return active;
    },
    /** Frames between shadow refreshes while active. */
    get every() {
      return interval;
    },
    /** Start the film budget. Returns false when there is no shadow map to pace. */
    begin() {
      if (!shadowMap || active) return false;
      active = true;
      saved = shadowMap.autoUpdate;
      frame = 0;
      shadowMap.autoUpdate = false;
      shadowMap.needsUpdate = true; // one fresh map at the start of the film
      return true;
    },
    /**
     * Call once per rendered frame. The decision applies to the next render, so the
     * shadow map is refreshed on frames 0, every, 2*every, …
     */
    tick() {
      if (!shadowMap || !active) return;
      shadowMap.autoUpdate = frame % interval === 0;
      frame += 1;
    },
    /** End the film budget and restore the live shadow setting. */
    end() {
      if (!shadowMap || !active) return;
      active = false;
      shadowMap.autoUpdate = saved;
      shadowMap.needsUpdate = true;
    },
  };
}
