/**
 * The opera's performance timeline: one table that says what the stage is doing and when.
 *
 * Timing is expressed in bars derived from OPERA_BPM and BEATS_PER_BAR so the stage phrases share
 * one musical pulse across the performance cycle.
 */

/** No licensed recording is bundled; set to a cleared track's URL and re-align the cue bars. */
export const OPERA_SCORE_TRACK = null;

export const OPERA_BPM = 96;
export const BEATS_PER_BAR = 4;
/** One beat, in seconds. At 96 bpm that is 0.625 s. */
export const BEAT_SECONDS = 60 / OPERA_BPM;
/** One bar, in seconds. Four beats: 2.5 s. */
export const BAR_SECONDS = BEAT_SECONDS * BEATS_PER_BAR;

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

export const RAISE_BARS = 2;
export const LOWER_BARS = 2;
export const SCORE_BARS = OPERA_CUES[OPERA_CUES.length - 1].bar + 2;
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
    phraseBeats: beat,
    cue,
    act: cue.act,
    cueName: cue.name,
    curtain: curtainOpenness(seconds),
    revealed: bar >= cueBar('raise') + RAISE_BARS && bar < cueBar('lower'),
  };
}

export function performerBar(seconds, phaseBars = 0) {
  return scoreCycleSeconds(seconds) / BAR_SECONDS + phaseBars;
}

export function arrivalCurtain(time, showArrival) {
  return showArrival ? 1 : 0;
}
