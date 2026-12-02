import {
  BAR_SECONDS, BEAT_SECONDS, OPERA_CUES, SCORE_BARS,
  scoreCycleSeconds, operaScoreAt,
} from './opera-score.mjs';

/**
 * The stage dance: one readable cycle of four phrases, timed to the 96 bpm performance score.
 *
 * The four phrases — entrada, aria, zapateado, finale — crossfade smoothly across the cycle and
 * keep every performer inside their own clear floor patch facing the audience.
 */
export const BEATS_PER_CYCLE = SCORE_BARS * 4;
const smoothstep = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

export const beatAngle = (cycle, beats, phase) => (2 * Math.PI * cycle) / (beats * BEAT_SECONDS) + phase;

export const DANCE_PHRASES = ['entrada', 'aria', 'zapateado', 'finale'];

const cueBar = (act) => {
  const cue = OPERA_CUES.find((c) => c.act === act);
  if (!cue) throw new Error(`opera score has no '${act}' cue`);
  return cue.bar;
};
const PHRASE_START_BAR = cueBar('dance');
const PHRASE_END_BAR = cueBar('lower');

export function phraseBlend(seconds) {
  const bar = scoreCycleSeconds(seconds) / BAR_SECONDS;
  const span = PHRASE_END_BAR - PHRASE_START_BAR;
  const u = Math.min(1, Math.max(0, (bar - PHRASE_START_BAR) / span)) * DANCE_PHRASES.length;
  const index = Math.floor(u) % DANCE_PHRASES.length;
  return {
    from: index,
    to: (index + 1) % DANCE_PHRASES.length,
    mix: smoothstep(u - Math.floor(u)),
    bar,
    name: DANCE_PHRASES[index],
  };
}

export function phrasePose(name, cycle, phase) {
  const a = (beats) => beatAngle(cycle, beats, phase);
  const lift = (beats, amount) => Math.max(0, Math.sin(a(beats))) * amount;
  switch (name) {
    case 'entrada':
      return {
        step: a(2),
        dx: Math.sin(a(8)) * 0.16, dz: Math.sin(a(4)) * 0.07,
        rise: lift(2, 0.020), yaw: Math.sin(a(16)) * 0.22,
        sway: Math.sin(a(4)) * 0.045, head: Math.sin(a(8)) * 0.14,
        leftArm: -0.46 - (0.5 + 0.5 * Math.sin(a(16))) * 0.40,
        rightArm: 0.46 + (0.5 + 0.5 * Math.sin(a(16))) * 0.40,
        elbow: -0.46 - Math.sin(a(8)) * 0.18,
        skirt: Math.sin(a(4) - 0.35) * 0.075,
      };
    case 'aria':
      return {
        step: a(16),
        dx: Math.sin(a(32)) * 0.07, dz: Math.sin(a(16)) * 0.04,
        rise: lift(16, 0.008), yaw: Math.sin(a(32)) * 0.12,
        sway: Math.sin(a(8)) * 0.055, head: Math.sin(a(4)) * 0.20,
        leftArm: -1.02 - Math.sin(a(8)) * 0.10,
        rightArm: 1.02 + Math.sin(a(8) + 0.6) * 0.10,
        elbow: -0.72 - Math.sin(a(8)) * 0.14,
        skirt: Math.sin(a(16) - 0.35) * 0.045,
      };
    case 'zapateado':
      return {
        step: a(1),
        dx: Math.sin(a(4)) * 0.11, dz: Math.sin(a(2)) * 0.09,
        rise: lift(1, 0.026), yaw: Math.sin(a(8)) * 0.30,
        sway: Math.sin(a(2)) * 0.030, head: Math.sin(a(4)) * 0.10,
        leftArm: -0.34 - Math.max(0, Math.sin(a(2))) * 0.16,
        rightArm: 0.34 + Math.max(0, Math.sin(a(2) + Math.PI)) * 0.16,
        elbow: -0.84 - Math.max(0, Math.sin(a(1))) * 0.22,
        skirt: Math.sin(a(2) - 0.35) * 0.095,
      };
    case 'finale':
    default:
      return {
        step: a(2),
        dx: Math.sin(a(8)) * 0.18, dz: Math.sin(a(4)) * 0.08,
        rise: lift(2, 0.032), yaw: Math.sin(a(8)) * 0.28,
        sway: Math.sin(a(4)) * 0.050, head: Math.sin(a(2)) * 0.16,
        leftArm: -0.42 - (0.5 + 0.5 * Math.sin(a(32))) * 0.62,
        rightArm: 0.42 + (0.5 + 0.5 * Math.sin(a(32))) * 0.62,
        elbow: -0.40 - Math.sin(a(4)) * 0.24,
        skirt: Math.sin(a(4) - 0.35) * 0.105,
      };
  }
}

function mixPose(from, to, mix) {
  return Object.fromEntries(Object.keys(from).map((key) => [key, from[key] + (to[key] - from[key]) * mix]));
}

export function theatreDancePose(seconds, phase = 0) {
  const time = Number.isFinite(seconds) ? seconds : 0;
  const offset = Number.isFinite(phase) ? phase : 0;
  const cycle = scoreCycleSeconds(time);
  const blend = phraseBlend(time);
  const pose = mixPose(
    phrasePose(DANCE_PHRASES[blend.from], cycle, offset),
    phrasePose(DANCE_PHRASES[blend.to], cycle, offset),
    blend.mix,
  );
  pose.mix = blend.mix;
  pose.beat = operaScoreAt(time).beat;
  return pose;
}
