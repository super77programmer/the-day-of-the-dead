import {getSharedAudioContext, getSharedMasterDestination} from '../../audio-manager.ts';

/**
 * Crash sound hooks, synthesized with Web Audio. No audio files are loaded: a
 * short decaying noise burst gives the crunch, a low sine gives the body thump,
 * and a brief triangle partial gives the metal ring. `crashVoice` holds the
 * pure mapping from impact severity to those parameters.
 */
export interface CrashVoice {
  duration: number;
  noiseGain: number;
  noiseHz: number;
  thumpHz: number;
  thumpGain: number;
  clankHz: number;
  clankGain: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Harder hits: longer, louder, darker crunch and a deeper thump. */
export function crashVoice(severity: number, maxSeverity = 18): CrashVoice {
  const s = clamp01((Number.isFinite(severity) ? severity : 0) / Math.max(1, maxSeverity));
  return {
    duration: 0.36 + 0.5 * s,
    noiseGain: 0.18 + 0.55 * s,
    noiseHz: 2600 - 1300 * s,
    thumpHz: 120 - 55 * s,
    thumpGain: 0.16 + 0.6 * s,
    clankHz: 1100 - 300 * s,
    clankGain: 0.04 + 0.2 * s,
  };
}

export interface CrashSynth {
  /** Plays a crash for a closing speed in m/s. Returns false when nothing was started. */
  onImpact(severity: number): boolean;
  setVoices(count: number): void;
  setEnabled(on: boolean): void;
  readonly active: number;
  readonly played: number;
  dispose(): void;
}

export interface CrashSynthOptions {
  /** Audio context source; defaults to the app's shared context. */
  getContext?: () => AudioContext | null;
  /** Output node; defaults to the shared limiter. */
  getDestination?: () => AudioNode | null;
  voices?: number;
  /** Shortest gap between two crashes, in milliseconds. */
  minIntervalMs?: number;
  now?: () => number;
}

/** Impacts below this closing speed (m/s) are too small to sound like a crash. */
export const CRASH_SOUND_MIN_SPEED = 1.5;

export function createCrashSynth(options: CrashSynthOptions = {}): CrashSynth {
  const getContext = options.getContext ?? getSharedAudioContext;
  const getDestination = options.getDestination ?? getSharedMasterDestination;
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const minInterval = options.minIntervalMs ?? 70;
  let voices = Math.max(1, Math.floor(options.voices ?? 4));
  let enabled = true;
  let active = 0;
  let played = 0;
  let lastAt = -Infinity;
  let noise: {ctx: AudioContext; buffer: AudioBuffer} | null = null;

  const noiseFor = (ctx: AudioContext): AudioBuffer => {
    if (noise && noise.ctx === ctx) return noise.buffer;
    const seconds = 0.6;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate * seconds)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x2f6e2b1;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      data[i] = ((seed >>> 0) / 2147483648 - 1) * Math.exp((-i / data.length) * 5);
    }
    noise = {ctx, buffer};
    return buffer;
  };

  return {
    onImpact(severity) {
      if (!enabled || !(severity >= CRASH_SOUND_MIN_SPEED)) return false;
      const t = now();
      if (t - lastAt < minInterval || active >= voices) return false;
      let ctx: AudioContext | null = null;
      try {
        ctx = getContext();
      } catch {
        ctx = null;
      }
      // A suspended context (no user gesture yet) would queue silence; skip rather than stack.
      if (!ctx || ctx.state === 'suspended' || ctx.state === 'closed') return false;
      const dest = (() => {
        try {
          return getDestination() ?? ctx.destination;
        } catch {
          return ctx.destination;
        }
      })();
      const v = crashVoice(severity);
      try {
        const start = ctx.currentTime + 0.005;
        active++;
        lastAt = t;

        const src = ctx.createBufferSource();
        src.buffer = noiseFor(ctx);
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = v.noiseHz;
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(v.noiseGain, start);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + v.duration);
        src.connect(lowpass).connect(noiseGain).connect(dest);
        src.onended = () => {
          active = Math.max(0, active - 1);
        };
        src.start(start, 0, v.duration);

        const thump = ctx.createOscillator();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(v.thumpHz, start);
        thump.frequency.exponentialRampToValueAtTime(38, start + 0.26);
        const thumpGain = ctx.createGain();
        thumpGain.gain.setValueAtTime(v.thumpGain, start);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
        thump.connect(thumpGain).connect(dest);
        thump.start(start);
        thump.stop(start + 0.32);

        const clank = ctx.createOscillator();
        clank.type = 'triangle';
        clank.frequency.setValueAtTime(v.clankHz, start);
        clank.frequency.exponentialRampToValueAtTime(v.clankHz * 0.55, start + 0.12);
        const clankGain = ctx.createGain();
        clankGain.gain.setValueAtTime(v.clankGain, start);
        clankGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
        clank.connect(clankGain).connect(dest);
        clank.start(start);
        clank.stop(start + 0.16);

        played++;
        return true;
      } catch {
        // A context that refuses nodes must never break the drive.
        active = Math.max(0, active - 1);
        return false;
      }
    },
    setVoices(count) {
      voices = Math.max(1, Math.floor(count));
    },
    setEnabled(on) {
      enabled = !!on;
    },
    get active() {
      return active;
    },
    get played() {
      return played;
    },
    dispose() {
      enabled = false;
      noise = null;
    },
  };
}
