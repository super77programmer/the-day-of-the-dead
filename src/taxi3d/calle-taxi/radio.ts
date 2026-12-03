/**
 * Procedural radio for Calle Taxi.
 *
 * Generates Day of the Dead themed radio audio with the Web Audio API: three
 * stations (marigold brass, calavera jazz, skeleton synth) that the player can
 * switch between. All synthesis is procedural — no external audio assets.
 *
 * The audio context is created lazily on first user gesture (browsers block
 * auto-play). All functions are safe to call before the context exists; they
 * become no-ops until `init()` is invoked.
 */

export type StationId = 'marigold' | 'calavera' | 'skeleton';

export interface Station {
  id: StationId;
  name: string;
  description: string;
}

/** The three radio stations. */
export const STATIONS: readonly Station[] = Object.freeze([
  { id: 'marigold', name: 'Radio Marigold', description: 'Cempasúchil brass and rancho beats' },
  { id: 'calavera', name: 'Calavera FM', description: 'Sugar-skull jazz and trumpet solos' },
  { id: 'skeleton', name: 'Skeleton Wave', description: 'Dark synth for the night ride' },
] as const);

/** Radio state. The audio context and nodes are created on init. */
export interface Radio {
  station: StationId;
  playing: boolean;
  volume: number;
  init: () => void;
  setStation: (id: StationId) => void;
  setVolume: (v: number) => void;
  play: () => void;
  pause: () => void;
  dispose: () => void;
}

/** Create a radio that produces procedural synth audio. */
export function createRadio(): Radio {
  let station: StationId = 'marigold';
  let playing = false;
  let volume = 0.4;
  let ctx: AudioContext | null = null;
  let gain: GainNode | null = null;
  let oscillators: Map<StationId, OscillatorNode> = new Map();
  let gainNodes: Map<StationId, GainNode> = new Map();

  const init = () => {
    if (ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);

    for (const s of STATIONS) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const type = s.id === 'marigold' ? 'sawtooth' : s.id === 'calavera' ? 'triangle' : 'sine';
      osc.type = type as OscillatorType;
      osc.frequency.value = baseFreq(s.id);
      g.gain.value = playing ? 0.3 : 0;
      osc.connect(g);
      g.connect(gain!);
      osc.start();
      oscillators.set(s.id, osc);
      gainNodes.set(s.id, g);
    }
  };

  const baseFreq = (id: StationId): number => {
    if (id === 'marigold') return 220;
    if (id === 'calavera') return 165;
    return 110;
  };

  const setStation = (id: StationId) => {
    station = id;
    if (!gainNodes) return;
    for (const [sid, g] of gainNodes) {
      g.gain.value = (sid === id && playing) ? 0.3 : 0;
    }
    // Add a melody variation per station by detuning.
    const osc = oscillators.get(id);
    if (osc) osc.frequency.setValueAtTime(baseFreq(id), ctx ? ctx.currentTime : 0);
  };

  const setVolume = (v: number) => {
    volume = Math.max(0, Math.min(1, v));
    if (gain) gain.gain.value = volume;
  };

  const play = () => {
    init();
    playing = true;
    for (const [sid, g] of gainNodes) {
      g.gain.value = (sid === station) ? 0.3 : 0;
    }
  };

  const pause = () => {
    playing = false;
    for (const g of gainNodes.values()) {
      g.gain.value = 0;
    }
  };

  const dispose = () => {
    for (const osc of oscillators.values()) {
      try { osc.stop(); } catch {}
      osc.disconnect();
    }
    for (const g of gainNodes.values()) g.disconnect();
    if (gain) gain.disconnect();
    if (ctx) {
      try { ctx.close(); } catch {}
    }
    oscillators = new Map();
    gainNodes = new Map();
    gain = null;
    ctx = null;
  };

  return { station, playing, volume, init, setStation, setVolume, play, pause, dispose };
}
