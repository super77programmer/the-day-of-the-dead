/**
 * CALLE TAXI — audio. Node-safe: no AudioContext in headless test runs, so
 * every method is a safe no-op there. In a browser it plays original
 * synthesizer tones (horn, boost, camera flash).
 */

export interface TaxiAudio {
  available: boolean;
  honk: () => void;
  boost: () => void;
  cameraFlash: () => void;
  dispose: () => void;
}

function getAudioContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

export function createAudio(): TaxiAudio {
  const audioCtx = getAudioContext();

  const tone = (freq: number, dur: number, type: OscillatorType = 'square') => {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {
        // ignore; audio is a best-effort extra
      });
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  };

  return {
    available: !!audioCtx,
    honk: () => tone(180, 0.35, 'square'),
    boost: () => tone(900, 0.1, 'sine'),
    cameraFlash: () => tone(1100, 0.2, 'square'),
    dispose: () => {
      try {
        audioCtx?.close();
      } catch {
        // ignore
      }
    },
  };
}
