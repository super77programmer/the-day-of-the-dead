/** Persistent lighting metadata for each authored production environment.
 *
 * These entries describe source-of-truth scene rigs and budgets. They do not claim
 * that node tests measured exposure or rendered image quality.
 */
export const ENVIRONMENT_LIGHTING = Object.freeze({
  'living-town': Object.freeze({
    label: 'Living town and traversal districts',
    rig: 'runtime living HemisphereLight + DirectionalLight; Light Lane emissives',
    scene: 'scene',
    mood: 'living-dusk-night',
    preArrivalReady: true,
    persistent: true,
    activateOnArrival: false,
    shadowCasters: { high: 1, low: 0 },
    practicalPointLightPool: 4,
    distantSources: 'emissive windows, lantern instances and glow proxies',
  }),
  'afterlife-city': Object.freeze({
    label: 'World of the Dead city, terrace, opera and skyline',
    rig: 'eager afterlife HemisphereLight + DirectionalLight; emissive city sources',
    scene: 'afterlifeScene',
    mood: 'timeless-blue-hour',
    preArrivalReady: true,
    persistent: true,
    activateOnArrival: false,
    shadowCasters: { high: 0, low: 0 },
    practicalPointLightPool: 0,
    distantSources: 'emissive facades, lanterns and additive proxies',
  }),
  'memorial-market': Object.freeze({ label: 'Mercado de Recuerdos', rig: 'living-town', scene: 'scene', preset: 'night-practical', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  'supper-court': Object.freeze({ label: 'Patio del Pan y Atole', rig: 'living-town', scene: 'scene', preset: 'candle-warm', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  cathedral: Object.freeze({ label: 'Cathedral of the Lanterns', rig: 'living-town', scene: 'scene', preset: 'night-practical', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  offerings: Object.freeze({ label: 'The room of memories', rig: 'living-town', scene: 'scene', preset: 'candle-warm', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  'candle-home': Object.freeze({ label: 'The candle maker’s home', rig: 'living-town', scene: 'scene', preset: 'candle-warm', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  'music-home': Object.freeze({ label: 'The musicians’ home', rig: 'living-town', scene: 'scene', preset: 'candle-warm', preArrivalReady: true, persistent: true, activateOnArrival: false }),
  tomb: Object.freeze({ label: 'The guitarist’s mausoleum', rig: 'living-town', scene: 'scene', preset: 'night-practical', preArrivalReady: true, persistent: true, activateOnArrival: false }),
});

export const LIGHTING_ENVIRONMENT_IDS = Object.freeze(Object.keys(ENVIRONMENT_LIGHTING));

export function validateLightingEnvironment(id) {
  const config = ENVIRONMENT_LIGHTING[id];
  if (!config) return { valid: false, reason: `unknown environment: ${id}` };
  if (!config.preArrivalReady || !config.persistent || config.activateOnArrival) {
    return { valid: false, reason: `${id} is not persistently ready before arrival` };
  }
  if (config.shadowCasters && (config.shadowCasters.high > 1 || config.shadowCasters.low > 1)) {
    return { valid: false, reason: `${id} exceeds the shadow-caster target` };
  }
  if ((config.practicalPointLightPool ?? 0) > 4) {
    return { valid: false, reason: `${id} exceeds the fixed practical-light pool` };
  }
  return { valid: true, reason: '' };
}

export function validateAllLightingEnvironments() {
  return LIGHTING_ENVIRONMENT_IDS.map(id => ({ id, ...validateLightingEnvironment(id) }));
}
