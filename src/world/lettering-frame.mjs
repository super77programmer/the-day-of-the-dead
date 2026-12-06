/**
 * The bilingual handover for the spatial lettering.
 *
 * Two clocks run here and they were tangled together:
 *
 *  - the **chapter clock** decides the language. English leads; after twelve
 *    seconds the Spanish line takes over over two seconds.
 *  - the **entry clock** decides the arrival. A sign fades up when its place
 *    becomes the current chapter.
 *
 * They used to be one clock, and it was restarted every time the camera moved —
 * even by two millimetres. A sign therefore never got to change language while
 * the visitor was walking, and the "Share the evening." lettering at the
 * celebration courtyard could only ever show its English line. The entry fade
 * is now separate, and it runs once per chapter, so a sign cannot flicker.
 */

export function letteringFrame(seconds,reduced=false){
  if(reduced)return {english:1,spanish:0,offset:0};
  const t=Math.max(0,Math.min(1,(seconds-12)/2));
  const mix=t*t*(3-2*t);
  return {english:1-mix,spanish:mix,offset:t===0||t===1?0:Math.sin(mix*Math.PI)*.065};
}

/**
 * The arrival fade of a sign: 0 the moment its place becomes current, 1 once it
 * has settled. Reduced motion skips the fade entirely.
 */
export const LETTERING_ENTRY_SECONDS=.7;
export function letteringEntry(seconds,reduced=false){
  if(reduced)return 1;
  const t=Math.max(0,Math.min(1,(Number.isFinite(seconds)?seconds:0)/LETTERING_ENTRY_SECONDS));
  return t*t*(3-2*t);
}

/** Fade Preparation as the guided phone camera starts turning away. */
export function preparationDepartureOpacity(progress,stopProgress){
  // Keep the entire hold readable. Do not bring the plaque back while the
  // camera swings across it again on the way to the next stop.
  const t=Math.max(0,Math.min(1,(progress-stopProgress-.0003)/.00035));
  return 1-t*t*(3-2*t);
}
