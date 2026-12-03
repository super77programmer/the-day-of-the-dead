/**
 * The cab radio. Three original stations, all synthesised here from oscillators and envelopes:
 * no samples, no recordings, no third-party material. The state machine is pure; the renderers
 * return Float32Array PCM that the page can hand to a Web Audio buffer.
 */
import {createRng} from './rng';

export interface Station {
  id: string;
  name: string;
  bpm: number;
  /** Root frequency in Hz. */
  root: number;
  /** Scale degrees as semitone offsets from the root. */
  scale: number[];
  /** Melody pattern as scale-degree indices. */
  melody: number[];
  /** Timbre of the lead voice. */
  voice: 'bell' | 'pluck' | 'brass';
}

export const STATIONS: Station[] = [
  {id: 'cempasuchil', name: 'Radio Cempasúchil', bpm: 96, root: 196, scale: [0, 2, 4, 7, 9], melody: [0, 2, 4, 2, 1, 3, 4, 2], voice: 'brass'},
  {id: 'calaca', name: 'Calaca FM', bpm: 118, root: 146.83, scale: [0, 3, 5, 7, 10], melody: [0, 1, 2, 4, 3, 2, 1, 0], voice: 'pluck'},
  {id: 'papel', name: 'Papel Picado Radio', bpm: 84, root: 220, scale: [0, 2, 3, 7, 8], melody: [4, 3, 2, 0, 1, 2, 3, 4], voice: 'bell'},
];

export interface RadioState {
  on: boolean;
  station: number;
}

export function createRadio(on = true): RadioState {
  return {on, station: 0};
}

export function nextStation(r: RadioState): RadioState {
  return {...r, station: (r.station + 1) % STATIONS.length};
}

export function toggleRadio(r: RadioState): RadioState {
  return {...r, on: !r.on};
}

export function currentStation(r: RadioState): Station {
  return STATIONS[r.station]!;
}

const TWO_PI = Math.PI * 2;

/** One note: an envelope-shaped voice. Written into `out` starting at `start`. */
function addNote(out: Float32Array, start: number, sampleRate: number, freq: number, dur: number, voice: Station['voice'], gain: number): void {
  const n = Math.min(out.length - start, Math.floor(dur * sampleRate));
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    let env: number, wave: number;
    if (voice === 'bell') {
      env = Math.exp(-t * 4.5);
      wave = Math.sin(TWO_PI * freq * t) + 0.3 * Math.sin(TWO_PI * freq * 2.76 * t);
    } else if (voice === 'pluck') {
      env = Math.exp(-t * 7);
      wave = Math.sin(TWO_PI * freq * t) * 0.8 + Math.sin(TWO_PI * freq * 2 * t) * 0.2;
    } else {
      // brass: a short attack and a soft sawtooth built from three harmonics
      env = Math.min(1, t * 40) * Math.exp(-t * 2.2);
      wave = Math.sin(TWO_PI * freq * t) + 0.5 * Math.sin(TWO_PI * freq * 2 * t) + 0.25 * Math.sin(TWO_PI * freq * 3 * t);
    }
    out[start + i] += env * wave * gain;
  }
}

/** A plain bass pulse on the beat. */
function addBass(out: Float32Array, start: number, sampleRate: number, freq: number, dur: number, gain: number): void {
  const n = Math.min(out.length - start, Math.floor(dur * sampleRate));
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 3);
    out[start + i] += env * Math.sin(TWO_PI * freq * t) * gain;
  }
}

/**
 * Renders `bars` bars (4 beats each) of a station loop as mono PCM, normalised to a peak of 0.8.
 * Deterministic: the same station and arguments always give the same samples.
 */
export function renderStationLoop(station: Station, sampleRate: number, bars: number): Float32Array {
  const beat = 60 / station.bpm;
  const total = Math.floor(bars * 4 * beat * sampleRate);
  const out = new Float32Array(total);
  const rng = createRng(station.id.length * 977 + station.bpm);
  for (let bar = 0; bar < bars; bar++) {
    for (let step = 0; step < 8; step++) {
      const degree = station.melody[(bar * 8 + step) % station.melody.length]!;
      const semis = station.scale[degree % station.scale.length]! + 12 * Math.floor(degree / station.scale.length);
      const freq = station.root * 2 * Math.pow(2, semis / 12);
      const start = Math.floor((bar * 4 + step * 0.5) * beat * sampleRate);
      addNote(out, start, sampleRate, freq, beat * 0.5, station.voice, 0.35 + rng.next() * 0.05);
    }
    for (let b = 0; b < 4; b++) {
      const start = Math.floor((bar * 4 + b) * beat * sampleRate);
      addBass(out, start, sampleRate, station.root / 2, beat * 0.9, 0.3);
    }
  }
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]!));
  if (peak > 0) {
    const k = 0.8 / peak;
    for (let i = 0; i < out.length; i++) out[i] = out[i]! * k;
  }
  return out;
}

/** Two-tone cab horn: about 0.6 s. */
export function renderHorn(sampleRate: number): Float32Array {
  const n = Math.floor(0.6 * sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 80) * Math.min(1, (0.6 - t) * 20);
    const square = (f: number) => (Math.sin(TWO_PI * f * t) >= 0 ? 1 : -1);
    out[i] = env * 0.35 * (square(392) + square(494)) * 0.5;
  }
  return out;
}

/** Short noise burst for a crash: about 0.4 s, with a fast decay. */
export function renderCrash(sampleRate: number, seed = 7): Float32Array {
  const n = Math.floor(0.4 * sampleRate);
  const out = new Float32Array(n);
  const rng = createRng(seed);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    lp += 0.25 * (rng.next() * 2 - 1 - lp);
    out[i] = lp * Math.exp(-t * 11) * 0.9;
  }
  return out;
}
