/**
 * The opera's performance timeline: one table that says what the stage is doing and when.
 *
 * Everything the house does on stage reads from here - the grand drape, the dancers' phrases, the
 * singers' and players' breathing - so they share one pulse instead of each running its own unrelated
 * sine wave against the world clock. Before this, the pianist's arms ran at `time*5`, the crooner's
 * jaw at `time*8.1` and the dancers at `time*1.65`: three tempos with no common beat, so nothing on
 * stage could ever agree with the music playing over it, and none of it could be re-timed for a
 * different song without editing animation code.
 *
 * TIMING IS DELIBERATELY REPLACEABLE. Cue times are expressed in BARS, not seconds, and every second
 * value in the file is derived from OPERA_BPM and BEATS_PER_BAR. To re-time the whole show for a
 * different track, change the tempo and the bar numbers; nothing downstream restates a duration.
 *
 * NO RECORDING IS BUNDLED AND NONE IS DOWNLOADED. `OPERA_SCORE_TRACK` is null on purpose: the app
 * ships no audio for this performance, because no licensed recording has been cleared for it. The
 * visitor is meant to supply a track; when one is chosen, set OPERA_SCORE_TRACK to its URL and align
 * these cue bars to it. The world never fetches, embeds or synthesises music on its own, and the
 * performance must still read correctly with the track absent - which is why the cues are visual and
 * rhythmic rather than audio-dependent.
 */

/** Set this to a cleared recording's URL when one is supplied. Until then the show runs silent. */
export const OPERA_SCORE_TRACK = null;

export const OPERA_BPM = 96;
export const BEATS_PER_BAR = 4;
/** One beat, in seconds. At 96 bpm that is 0.625 s. */
export const BEAT_SECONDS = 60 / OPERA_BPM;
/** One bar, in seconds. Four beats: 2.5 s. */
export const BAR_SECONDS = BEAT_SECONDS * BEATS_PER_BAR;

/**
 * The show, as a list of cues in bars. Order matters: `operaScoreAt` reports the last cue at or
 * before the current bar, so this table is also the caption track a tour interface could show.
 *
 * The curtain is driven by the 'raise' and 'lower' cues rather than by its own numbers, so moving a
 * cue moves the curtain with it.
 */
export const OPERA_CUES = [
  {bar: 0, act: 'overture', name: 'The house settles'},
  {bar: 4, act: 'raise', name: 'The curtain rises'},
  {bar: 6, act: 'dance', name: 'The dancers enter'},
  {bar: 14, act: 'aria', name: 'The singer takes the aria'},
  {bar: 22, act: 'answer', name: 'Guitar and piano answer'},
  {bar: 30, act: 'finale', name: 'The whole company joins'},
  {bar: 34, act: 'lower', name: 'The curtain falls'},
  {bar: 38, act: 'close', name: 'The house lights come up'},
];

/** How many bars the drape takes to part, and to close again. Long enough to read as a reveal. */
export const RAISE_BARS = 2;
export const LOWER_BARS = 2;
/** The show loops on this many bars, so a visitor arriving at any moment catches it mid-cycle. */
export const SCORE_BARS = OPERA_CUES[OPERA_CUES.length - 1].bar + 2;
/** One whole cycle, in seconds. Derived, never restated. */
export const SCORE_SECONDS = SCORE_BARS * BAR_SECONDS;

const smoothstep = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

const cueBar = (act) => {
  const cue = OPERA_CUES.find((c) => c.act === act);
  if (!cue) throw new Error(`opera score has no '${act}' cue`);
  return cue.bar;
};

/** Seconds into the current cycle, for any world time. Negative and non-finite input is clamped. */
export function scoreCycleSeconds(seconds) {
  const t = Number.isFinite(seconds) ? seconds : 0;
  const cycle = t - Math.floor(t / SCORE_SECONDS) * SCORE_SECONDS;
  return cycle < 0 ? cycle + SCORE_SECONDS : cycle;
}

/**
 * How far the grand drape is parted: 0 closed, 1 fully open.
 *
 * Declared by the 'raise' and 'lower' cues so the reveal can be re-timed by moving a cue. The drape is
 * closed for the overture and after the fall, open for the whole performance between them.
 */
export function curtainOpenness(seconds) {
  const bar = scoreCycleSeconds(seconds) / BAR_SECONDS;
  const raise = cueBar('raise');
  const lower = cueBar('lower');
  if (bar < raise) return 0;
  if (bar < raise + RAISE_BARS) return smoothstep((bar - raise) / RAISE_BARS);
  if (bar < lower) return 1;
  if (bar < lower + LOWER_BARS) return 1 - smoothstep((bar - lower) / LOWER_BARS);
  return 0;
}

/**
 * The show's state at a moment in world time: where it is in the cycle, which cue is playing, how far
 * the drape is parted, and the musical position the performers should phrase against.
 *
 * `beat` is musical time in beats since the top of the cycle, and `barBeat` is the position inside the
 * current bar (0..BEATS_PER_BAR). Performers take their phrasing from these rather than from raw
 * seconds, which is what makes four dancers and a band agree with each other and with a track once one
 * is supplied.
 */
export function operaScoreAt(seconds) {
  const cycle = scoreCycleSeconds(seconds);
  const bar = cycle / BAR_SECONDS;
  let cue = OPERA_CUES[0];
  for (const c of OPERA_CUES) if (bar >= c.bar) cue = c;
  const beat = cycle / BEAT_SECONDS;
  return {
    cycle,
    bar,
    beat,
    barBeat: beat - Math.floor(beat / BEATS_PER_BAR) * BEATS_PER_BAR,
    /** Musical time for phrasing: beats, so a phrase written in beats survives a tempo change. */
    phraseBeats: beat,
    cue,
    act: cue.act,
    cueName: cue.name,
    curtain: curtainOpenness(seconds),
    /** 0 during the overture and after the fall, 1 while the performance is revealed. */
    revealed: bar >= cueBar('raise') + RAISE_BARS && bar < cueBar('lower'),
  };
}

/**
 * Where a dancer is in the cycle, in bars, offset by their own entrance. Used to stagger the company
 * so they are not four copies of one movement while still sharing the beat.
 */
export function performerBar(seconds, phaseBars = 0) {
  return scoreCycleSeconds(seconds) / BAR_SECONDS + phaseBars;
}

/**
 * Seconds of settled house between a visitor reaching the auditorium and the drape starting to part.
 *
 * One bar. The ambient cycle above is keyed to world time, so a visitor who walks in at the wrong
 * moment arrives to a shut drape and waits for the next cycle - and a guided tour that ends at the
 * reserved seat can end facing a closed stage, having never seen the performance at all. The world
 * therefore floors the drape open on arrival: one bar for the arrival to land, then it gathers.
 */
export const SHOW_LEAD_IN = BAR_SECONDS;

/**
 * The drape's reveal floor for a visitor who has reached the auditorium, in the same 0..1 openness the
 * score reports.
 *
 * This rises once and never falls, so it is applied as `max(ambient curtain, arrival floor)` rather
 * than by re-timing the show. Re-timing was tried first and is wrong: the whole company phrases against
 * `score.cycle`, so wrapping the show time back inside the open window would jump every dancer and
 * musician mid-beat at each wrap, and offsetting it would snap them once at arrival. Flooring the drape
 * keeps the 100 s cycle running untouched - the phrases and the cues keep turning over for a visitor
 * walking the street or sitting through the second act - while the drape simply stops dropping on
 * somebody who is still watching. The two curves share this one smoothstep over this one raise
 * duration, so when the ambient raise happens to begin at the same moment the floor does, the result is
 * a single smooth curve rather than a kinked one.
 *
 * Returns 0 until the visitor has arrived, so callers can pass an unset arrival safely.
 */
export function arrivalCurtain(seconds, arrivalSeconds) {
  if (!Number.isFinite(arrivalSeconds)) return 0;
  const elapsed = (Number.isFinite(seconds) ? seconds : 0) - arrivalSeconds;
  if (elapsed < SHOW_LEAD_IN) return 0;
  return smoothstep((elapsed - SHOW_LEAD_IN) / (RAISE_BARS * BAR_SECONDS));
}
