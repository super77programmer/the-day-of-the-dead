import {getAudioMixSettings} from './audio-mix-settings.mjs';

// Shared audio manager: one AudioContext for the whole app so weak hardware
// isn't overwhelmed by overlapping contexts from multiple modules.

let context: AudioContext | null = null;
let limiter: DynamicsCompressorNode | null = null;

export function getSharedAudioContext(): AudioContext | null {
  if (context && context.state !== 'closed') return context;
  context = null;
  limiter = null;
  const g = (typeof window !== 'undefined' ? window : globalThis) as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AC = g.AudioContext || g.webkitAudioContext;
  if (!AC) return null;
  try {
    context = new AC();
  } catch {
    return null;
  }
  return context;
}

/** Shared soft-limiting output bus so overlapping music, ambience and SFX never clip. */
export function getSharedMasterDestination(): AudioNode | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  if (limiter) return limiter;
  if (typeof ctx.createDynamicsCompressor === 'function') {
    try {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.15;
      comp.connect(ctx.destination);
      limiter = comp;
      return limiter;
    } catch {}
  }
  return ctx.destination;
}

export function resumeSharedAudio(): void {
  const ctx = getSharedAudioContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

export function closeSharedAudio(): void {
  if (limiter) {
    try {
      limiter.disconnect();
    } catch {}
    limiter = null;
  }
  if (context) {
    try {
      void context.close();
    } catch {}
    context = null;
  }
}

export function sharedBeep(
  freq = 700,
  dur = 0.18,
  type: OscillatorType = 'sine',
  vol = 0.055,
): void {
  if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(dur) || dur <= 0) return;
  const mix=getAudioMixSettings();
  const clampedVol = Math.max(0, Math.min(0.22, Number.isFinite(vol) ? vol : 0))*mix.effects;
  if (mix.muted||clampedVol <= 0.0001) return;
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  if (ctx.state !== 'running') {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return;
  }
  try {
    const now = ctx.currentTime;
    const attack = Math.min(0.01, dur * 0.2);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(clampedVol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const dest = getSharedMasterDestination() ?? ctx.destination;
    if ((type === 'sawtooth' || type === 'square') && typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {}
      };
    } else {
      osc.connect(gain);
      gain.connect(dest);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    }
    osc.start(now);
    osc.stop(now + dur + 0.01);
  } catch {}
}
