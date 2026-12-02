// Shared audio manager: one AudioContext for the whole app so weak hardware
// isn't overwhelmed by overlapping contexts from multiple modules.

let context: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
  if (context) return context;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    context = new AC();
  } catch {
    return null;
  }
  return context;
}

export function resumeSharedAudio(): void {
  const ctx = getSharedAudioContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function closeSharedAudio(): void {
  if (context) {
    try {
      context.close();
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
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {}
}
