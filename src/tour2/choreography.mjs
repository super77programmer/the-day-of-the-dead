/**
 * Mid-tour choreography — the authored timing behind the intermediate stops.
 *
 * The tour2 director sequences the stops; this module describes *how* each stop
 * should feel once the visitor arrives there:
 *
 *  - **Framing** — an interior stop is a room a few metres wide and an exterior
 *    stop is a street or a courtyard. The camera lane may decorate an exterior
 *    arrival with a wider dolly than an interior one; the same amplitude in a
 *    parlour puts the lens through a wall. The approved viewpoints themselves are
 *    untouched: this only scales the *decoration* around them.
 *  - **Reveal** — a character who appears between two frames reads as a pop.
 *    The reveal envelope below is pure timing: it raises and turns a rig in over a
 *    authored number of seconds, using the rig's own transform. No animation asset
 *    is rewritten and no new rig ships.
 *  - **Transitions** — the Share an Evening stop is the busiest in the town (a
 *    five-piece band, supper, dancing, Abuela with her portrait) and it is the
 *    one stop the visitor returns to twice. Its approach, hold and departure each
 *    get an authored duration so the camera never has to guess.
 *
 * Pure data and arithmetic: no Three.js, no DOM, so it can be unit-tested and
 * audited headlessly.
 */

import {LETTERING_COPY} from '../world/lettering-copy.mjs';

/** The two kinds of place the tour visits. */
export const FRAMING_KIND={INTERIOR:'interior',EXTERIOR:'exterior'};

/**
 * Which stops are rooms and which are open air. The list covers the guided
 * journey's stops; anything unknown is treated as an exterior, because the
 * exterior framing is the safe default for a wide dolly.
 */
export const STOP_FRAMING={
  threshold:FRAMING_KIND.EXTERIOR,
  street:FRAMING_KIND.EXTERIOR,
  home:FRAMING_KIND.INTERIOR,
  'music-salon':FRAMING_KIND.INTERIOR,
  'hearth-parlor':FRAMING_KIND.INTERIOR,
  family:FRAMING_KIND.INTERIOR,
  playroom:FRAMING_KIND.INTERIOR,
  'west-study':FRAMING_KIND.INTERIOR,
  overlook:FRAMING_KIND.INTERIOR,
  celebration:FRAMING_KIND.EXTERIOR,
  plazuela:FRAMING_KIND.EXTERIOR,
  'everyday-street':FRAMING_KIND.EXTERIOR,
  plaza:FRAMING_KIND.EXTERIOR,
  crossing:FRAMING_KIND.EXTERIOR,
  market:FRAMING_KIND.EXTERIOR,
  'artisan-courtyard':FRAMING_KIND.EXTERIOR,
  workshop:FRAMING_KIND.INTERIOR,
  kitchen:FRAMING_KIND.INTERIOR,
  preparation:FRAMING_KIND.INTERIOR,
  avenue:FRAMING_KIND.EXTERIOR,
  cemetery:FRAMING_KIND.EXTERIOR,
  tomb:FRAMING_KIND.INTERIOR,
  tombs:FRAMING_KIND.EXTERIOR,
  graves:FRAMING_KIND.EXTERIOR,
  garden:FRAMING_KIND.EXTERIOR,
};

/**
 * How much of the camera lane's amplitude a stop allows.
 *
 * `1` is the full exterior move. A parlour allows a little over a third of it:
 * the salon is barely three metres across, and a 0.42 m sideways swing plus a
 * 0.52 m dolly would take the lens through the plaster.
 */
export const FRAMING_SCALE={
  [FRAMING_KIND.EXTERIOR]:1,
  [FRAMING_KIND.INTERIOR]:.34,
};

/** The framing of a stop. Unknown stops are exteriors. */
export function framingFor(stopId){
  return STOP_FRAMING[stopId]??FRAMING_KIND.EXTERIOR;
}

/** The camera-lane amplitude a stop allows. */
export function framingScale(stopId){
  return FRAMING_SCALE[framingFor(stopId)]??FRAMING_SCALE[FRAMING_KIND.EXTERIOR];
}

/**
 * The authored character reveal.
 *
 * A rig that is simply switched on between two frames is a pop. The envelope
 * below raises the rig a little, turns it into place and settles it, over a
 * duration the stop can override. It is deliberately small: the reveal should
 * read as "she was already there", not as a special effect.
 */
export const REVEAL={
  /** Seconds the reveal takes. */
  seconds:.62,
  /** How far the rig rises as it settles, in metres. A step, not a leap. */
  rise:.035,
  /** How far the rig turns into place, in radians. */
  turn:.55,
  /** The scale the rig starts at (it settles at 1). */
  scaleFrom:.97,
};

const smooth=(u)=>{const p=Math.min(1,Math.max(0,u));return p*p*(3-2*p);};

/**
 * The reveal envelope at `seconds` into a reveal.
 *
 * Returns the offsets to apply to a rig's own transform: a vertical rise, a yaw
 * offset and a scale. At t = 0 the rig is at its lowest, turned away and slightly
 * small; at t = 1 it sits exactly on its authored pose.
 */
export function revealFrame(seconds,duration=REVEAL.seconds){
  const span=Math.max(.001,Number.isFinite(duration)?duration:REVEAL.seconds);
  const u=Math.min(1,Math.max(0,(Number.isFinite(seconds)?seconds:0)/span));
  const eased=smooth(u);
  return {
    progress:u,
    /** Metres the rig is still below its pose. */
    rise:REVEAL.rise*(1-eased),
    /** Radians the rig is still turned away from its pose. */
    turn:REVEAL.turn*(1-eased),
    /** The scale multiplier for the rig right now. */
    scale:REVEAL.scaleFrom+(1-REVEAL.scaleFrom)*eased,
  };
}

/**
 * The Share an Evening stop.
 *
 * It is the busiest place in the town and the tour passes through it twice: once
 * on the way to the Plazuela and once on the way to the procession. Each pass
 * gets its own authored duration so the camera is never guessing how long to
 * hold.
 */
export const CELEBRATION={
  id:'celebration',
  /** Seconds the camera holds the courtyard on the first pass. */
  holdSeconds:5.4,
  /** Seconds the courtyard takes to come into view on the approach. */
  approachSeconds:2.2,
  /** Seconds the camera takes to leave for the Plazuela. */
  departSeconds:1.6,
  /**
   * The lettering that names the stop, and the bilingual handover it performs.
   * It comes from the shared copy, so the sign in the town and the tour's own
   * line can never drift apart.
   */
  lettering:LETTERING_COPY['celebration'],
};

/**
 * The state of the Share an Evening transition at a given moment.
 *
 * `approach`  the courtyard is coming into view;
 * `hold`      the camera rests on the courtyard;
 * `depart`    the camera is leaving for the Plazuela.
 */
export function celebrationTransition(phase,seconds=0){
  const duration=phase==='approach'?CELEBRATION.approachSeconds
    :phase==='depart'?CELEBRATION.departSeconds
    :CELEBRATION.holdSeconds;
  const u=Math.min(1,Math.max(0,(Number.isFinite(seconds)?seconds:0)/Math.max(.001,duration)));
  return {phase,progress:u,duration};
}
