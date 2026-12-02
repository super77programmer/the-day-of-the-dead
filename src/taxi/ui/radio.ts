/**
 * The taxi radio.
 *
 * Three stations, all of them synthesised in the browser from oscillators and one small
 * noise buffer that is generated locally. No recording, no sample library, no third-party
 * audio file and no borrowed station name ships with this module: the loops are written as
 * note patterns and rendered with the Web Audio API.
 *
 *   Marigold Hour  - marimba waltz over a walking bass, 92 beats a minute
 *   Calle Lenta    - slow pads with a low pulse, 64 beats a minute
 *   Ruta Dorada    - bright plucks and a shuffle, 104 beats a minute
 *
 * The radio shares the project's single AudioContext (see `src/audio-manager.ts`) so it can
 * never add a second audio graph to a weak machine. Scheduling is a small look-ahead loop:
 * notes are queued a fraction of a second early, one interval timer runs while the radio is
 * actually playing, and muting or hiding the tab stops it completely.
 */

import { makeElement, readStored, setAttribute, setClass, setText, writeStored } from './dom';
import { getSharedAudioContext, getSharedMasterDestination, resumeSharedAudio } from '../../audio-manager';

export type RadioStationId = 'marigold-hour' | 'calle-lenta' | 'ruta-dorada';

export interface TaxiRadioStation {
  id: RadioStationId;
  name: string;
  /** One line about what the station sounds like. */
  blurb: string;
  bpm: number;
}

/** The three stations, in the order they appear on the dial. */
export const TAXI_RADIO_STATIONS: TaxiRadioStation[] = [
  { id: 'marigold-hour', name: 'Marigold Hour', blurb: 'marimba waltz · 92 bpm', bpm: 92 },
  { id: 'calle-lenta', name: 'Calle Lenta', blurb: 'slow pads · 64 bpm', bpm: 64 },
  { id: 'ruta-dorada', name: 'Ruta Dorada', blurb: 'bright plucks · 104 bpm', bpm: 104 },
];

/** The audio connection the radio uses. Injectable so it can be driven by a test. */
export interface RadioAudioPort {
  /** The audio context to schedule against, or null when there is none. */
  context(): AudioContext | null;
  /** Where the radio's own bus connects. */
  destination(): AudioNode | null;
  /** Resume a context that a browser suspended. */
  resume(): void;
}

/** The default port: the project's shared audio context and master bus. */
export function sharedRadioAudio(): RadioAudioPort {
  return {
    context: () => getSharedAudioContext(),
    destination: () => getSharedMasterDestination(),
    resume: () => resumeSharedAudio(),
  };
}

export interface TaxiRadioOptions {
  /** Document used to build the panel. */
  doc: Document;
  /** Audio connection; defaults to the shared project context. */
  audio?: RadioAudioPort;
  /** Where the mute choice is remembered. */
  storage?: Storage | null;
  /** Station selected on the dial. */
  station?: RadioStationId;
  /** Start muted. */
  muted?: boolean;
  onStationChange?: (id: RadioStationId) => void;
  onMuteChange?: (muted: boolean) => void;
}

export interface TaxiRadioHandle {
  element: HTMLElement;
  /** The station on the dial. */
  readonly station: RadioStationId;
  /** True while the radio is silenced. */
  readonly muted: boolean;
  /** True while notes are being scheduled. */
  readonly playing: boolean;
  /** Choose a station; this also starts the radio if it was off. */
  select(id: RadioStationId): void;
  /** Silence or unsilence the radio. */
  setMuted(muted: boolean): void;
  /** Start playing (also resumes a suspended audio context). */
  play(): void;
  /** Stop playing without forgetting the station. */
  pause(): void;
  /** Called from the first user gesture so a browser will let the radio make a sound. */
  unlock(): void;
  dispose(): void;
}

const MUTE_KEY = 'dde.taxi.radio.muted.v1';

/* ── the patterns ─────────────────────────────────────────────────────────── */

type VoiceName = 'marimba' | 'pluck' | 'bass' | 'pad' | 'hat';

interface RadioNote {
  /** Offset from the start of the step, in beats. */
  at: number;
  /** Length of the note, in beats. */
  beats: number;
  /** Frequency in hertz. */
  freq: number;
  voice: VoiceName;
  /** Peak level override for this note. */
  peak?: number;
}

/** One step of the loop; a step is an eighth note. */
type RadioStep = RadioNote[];

const PENTATONIC = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
const MAJOR = [0, 2, 4, 5, 7, 9];

const A3 = 220;
const D3 = 146.83;
const G3 = 196;

/** Frequency of a scale degree, wrapping into higher octaves. */
function degree(scale: number[], base: number, index: number): number {
  const semis = scale[index % scale.length] + 12 * Math.floor(index / scale.length);
  return base * Math.pow(2, semis / 12);
}

/**
 * Marigold Hour: a marimba tune in three.
 *
 * Twelve eighth notes make two bars of 3/4: a bass on the first beat of each bar, soft
 * chords on the second and third, and the marimba figure floating over the top.
 */
function marigoldHour(): RadioStep[] {
  const scale = PENTATONIC;
  const figure = [0, 2, 4, 2, 3, 1, 0, 2, 4, 3, 1, 0];
  const steps: RadioStep[] = [];
  for (let index = 0; index < 12; index++) {
    const notes: RadioStep = [];
    const deg = figure[index];
    notes.push({ at: 0, beats: 0.5, freq: degree(scale, A3, deg), voice: 'marimba' });
    notes.push({ at: 0, beats: 0.5, freq: degree(scale, A3, deg) * 2, voice: 'marimba', peak: 0.16 });
    if (index === 0 || index === 6) notes.push({ at: 0, beats: 1, freq: degree(scale, A3, 0) / 2, voice: 'bass' });
    if (index === 2 || index === 4 || index === 8 || index === 10) {
      notes.push({ at: 0, beats: 0.5, freq: degree(scale, A3, 0), voice: 'pad', peak: 0.1 });
      notes.push({ at: 0, beats: 0.5, freq: degree(scale, A3, 2), voice: 'pad', peak: 0.09 });
      notes.push({ at: 0, beats: 0.5, freq: degree(scale, A3, 4), voice: 'pad', peak: 0.08 });
    }
    if (index % 2 === 1) notes.push({ at: 0, beats: 0.25, freq: 0, voice: 'hat', peak: 0.1 });
    steps.push(notes);
  }
  return steps;
}

/** Calle Lenta: slow pads, a low pulse and three sparse plucks. */
function calleLenta(): RadioStep[] {
  const scale = MINOR;
  const steps: RadioStep[] = [];
  for (let index = 0; index < 16; index++) {
    const notes: RadioStep = [];
    if (index === 0 || index === 8) {
      const root = index === 0 ? 0 : 3;
      notes.push({ at: 0, beats: 4, freq: degree(scale, D3, root), voice: 'pad' });
      notes.push({ at: 0, beats: 4, freq: degree(scale, D3, root + 2), voice: 'pad' });
      notes.push({ at: 0, beats: 4, freq: degree(scale, D3, root + 4), voice: 'pad' });
      notes.push({ at: 0, beats: 2, freq: degree(scale, D3, 0) / 2, voice: 'bass' });
    }
    if (index === 4 || index === 10) notes.push({ at: 0, beats: 1, freq: degree(scale, D3, 4), voice: 'pluck', peak: 0.2 });
    if (index === 6 || index === 14) notes.push({ at: 0, beats: 1, freq: degree(scale, D3, 2), voice: 'pluck', peak: 0.2 });
    steps.push(notes);
  }
  return steps;
}

/** Ruta Dorada: a bright ostinato with a shuffle on the hats. */
function rutaDorada(): RadioStep[] {
  const scale = MAJOR;
  const figure = [0, 0, 4, 0, 2, 0, 4, 5, 0, 0, 4, 0, 3, 2, 1, 0];
  const steps: RadioStep[] = [];
  for (let index = 0; index < 16; index++) {
    const notes: RadioStep = [];
    notes.push({ at: 0, beats: 0.5, freq: degree(scale, G3, figure[index]), voice: 'pluck' });
    if (index % 4 === 0) notes.push({ at: 0, beats: 0.5, freq: degree(scale, G3, 0) / 2, voice: 'bass' });
    if (index % 4 === 2) notes.push({ at: 0, beats: 0.5, freq: degree(scale, G3, 4) / 2, voice: 'bass' });
    notes.push({ at: 0, beats: 0.25, freq: 0, voice: 'hat', peak: index % 2 === 0 ? 0.12 : 0.07 });
    steps.push(notes);
  }
  return steps;
}

const PATTERNS: Record<RadioStationId, () => RadioStep[]> = {
  'marigold-hour': marigoldHour,
  'calle-lenta': calleLenta,
  'ruta-dorada': rutaDorada,
};

interface VoiceSpec {
  type: OscillatorType;
  attack: number;
  decay: number;
  peak: number;
  filter?: number;
  detune?: number;
}

const VOICES: Record<VoiceName, VoiceSpec> = {
  marimba: { type: 'triangle', attack: 0.005, decay: 0.34, peak: 0.5, filter: 3200 },
  pluck: { type: 'square', attack: 0.004, decay: 0.16, peak: 0.26, filter: 2100 },
  bass: { type: 'sine', attack: 0.012, decay: 0.5, peak: 0.5 },
  pad: { type: 'sawtooth', attack: 0.35, decay: 1.5, peak: 0.13, filter: 900, detune: -7 },
  hat: { type: 'square', attack: 0.002, decay: 0.05, peak: 0.12, filter: 6200 },
};

/* ── the radio ────────────────────────────────────────────────────────────── */

const LOOKAHEAD_SECONDS = 0.16;
const TICK_MS = 25;
const BUS_LEVEL = 0.6;

export function createTaxiRadio(options: TaxiRadioOptions): TaxiRadioHandle {
  const { doc } = options;
  const audio: RadioAudioPort = options.audio ?? sharedRadioAudio();
  const storage = options.storage ?? null;

  const element = makeElement(doc, 'section', 'tx-panel tx-radio');
  element.setAttribute('aria-label', 'Taxi radio');

  const head = makeElement(doc, 'div', 'tx-panel-head');
  const title = makeElement(doc, 'h2', 'tx-panel-title', 'Taxi radio');
  const muteButton = makeElement<HTMLButtonElement>(doc, 'button', 'tx-btn tx-radio-mute', 'Mute');
  muteButton.type = 'button';
  muteButton.setAttribute('aria-pressed', 'false');
  head.append(title, muteButton);

  const stations = makeElement(doc, 'div', 'tx-radio-stations');
  stations.setAttribute('role', 'group');
  stations.setAttribute('aria-label', 'Radio station');
  const stationButtons = new Map<RadioStationId, HTMLButtonElement>();
  for (const station of TAXI_RADIO_STATIONS) {
    const button = makeElement<HTMLButtonElement>(doc, 'button', 'tx-btn tx-station');
    button.type = 'button';
    button.dataset.station = station.id;
    button.setAttribute('aria-pressed', 'false');
    const name = makeElement(doc, 'span', 'tx-station-name', station.name);
    const blurb = makeElement(doc, 'span', 'tx-station-blurb', station.blurb);
    button.append(name, blurb);
    button.addEventListener('click', () => handle.select(station.id));
    stations.append(button);
    stationButtons.set(station.id, button);
  }

  const now = makeElement(doc, 'p', 'tx-radio-now');
  const equaliser = makeElement(doc, 'span', 'tx-radio-eq');
  equaliser.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 3; index++) equaliser.append(makeElement(doc, 'i'));
  const status = makeElement(doc, 'span', 'tx-radio-status', 'Radio off');
  status.setAttribute('role', 'status');
  now.append(equaliser, status);

  element.append(head, stations, now);

  let station: RadioStationId = options.station ?? 'marigold-hour';
  let muted = options.muted ?? readStored(storage, MUTE_KEY) === '1';
  let playing = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  let stepIndex = 0;
  let nextTime = 0;
  let bus: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let disposed = false;
  const patternCache = new Map<RadioStationId, RadioStep[]>();

  /** The loop for a station, built once and kept. */
  const patternFor = (id: RadioStationId): RadioStep[] => {
    let pattern = patternCache.get(id);
    if (!pattern) {
      pattern = PATTERNS[id]();
      patternCache.set(id, pattern);
    }
    return pattern;
  };

  const ensureBus = (ctx: AudioContext): GainNode | null => {
    if (bus) return bus;
    const destination = audio.destination();
    if (!destination) return null;
    bus = ctx.createGain();
    bus.gain.value = muted ? 0.0001 : BUS_LEVEL;
    try {
      bus.connect(destination);
    } catch {
      return null;
    }
    return bus;
  };

  const ensureNoise = (ctx: AudioContext): AudioBuffer | null => {
    if (noise) return noise;
    try {
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
      noise = buffer;
      return noise;
    } catch {
      return null;
    }
  };

  /** Schedule one note. */
  const playNote = (ctx: AudioContext, busNode: GainNode, note: RadioNote, when: number, stepDuration: number) => {
    const spec = VOICES[note.voice];
    try {
      let source: AudioScheduledSourceNode;
      let filter: BiquadFilterNode | null = null;
      if (note.voice === 'hat') {
        const buffer = ensureNoise(ctx);
        if (!buffer) return;
        const bufferSource = ctx.createBufferSource();
        bufferSource.buffer = buffer;
        source = bufferSource;
        filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = spec.filter ?? 6000;
      } else {
        const oscillator = ctx.createOscillator();
        oscillator.type = spec.type;
        oscillator.frequency.setValueAtTime(note.freq, when);
        if (spec.detune) oscillator.detune.setValueAtTime(spec.detune, when);
        source = oscillator;
        if (spec.filter) {
          filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(spec.filter, when);
        }
      }
      const gain = ctx.createGain();
      const peak = note.peak ?? spec.peak;
      const length = Math.max(0.05, spec.decay);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), when + spec.attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + spec.attack + length);
      if (filter) {
        source.connect(filter);
        filter.connect(gain);
      } else {
        source.connect(gain);
      }
      gain.connect(busNode);
      source.onended = () => {
        try {
          source.disconnect();
          filter?.disconnect();
          gain.disconnect();
        } catch {
          /* the graph is already gone */
        }
      };
      source.start(when);
      source.stop(when + spec.attack + length + 0.05);
    } catch {
      /* a dropped note must never break the radio */
    }
  };

  /** Queue every note of one step. */
  const scheduleStep = (ctx: AudioContext, busNode: GainNode, step: RadioStep, when: number, stepDuration: number) => {
    for (const note of step) playNote(ctx, busNode, note, when + note.at * stepDuration, stepDuration);
  };

  // One eighth note per step, worked out once for each station.
  const STEP_SECONDS: Record<RadioStationId, number> = TAXI_RADIO_STATIONS.reduce(
    (map, entry) => {
      map[entry.id] = 60 / entry.bpm / 2;
      return map;
    },
    {} as Record<RadioStationId, number>,
  );

  const stepDuration = (id: RadioStationId) => STEP_SECONDS[id] ?? 0.33;

  const pump = () => {
    if (disposed) return;
    const ctx = audio.context();
    if (!ctx || !bus) return;
    if (ctx.state !== 'running') return;
    const horizon = ctx.currentTime + LOOKAHEAD_SECONDS;
    // If the browser suspended the context, the clock jumped. Start again from now
    // instead of dumping every note that was due in the meantime.
    if (nextTime < ctx.currentTime) {
      nextTime = ctx.currentTime + 0.05;
      stepIndex = 0;
    }
    const steps = patternFor(station);
    let guard = 0;
    while (nextTime < horizon && guard++ < 64) {
      scheduleStep(ctx, bus, steps[stepIndex % steps.length], nextTime, stepDuration(station));
      stepIndex = (stepIndex + 1) % steps.length;
      nextTime += stepDuration(station);
    }
  };

  const startTimer = () => {
    if (timer || disposed) return;
    timer = setInterval(pump, TICK_MS);
  };

  const stopTimer = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
  };

  const refresh = () => {
    for (const [id, button] of stationButtons) {
      const active = id === station;
      setAttribute(button, 'aria-pressed', active ? 'true' : 'false');
      setClass(button, 'is-active', active);
    }
    setAttribute(muteButton, 'aria-pressed', muted ? 'true' : 'false');
    setText(muteButton, muted ? 'Unmute' : 'Mute');
    setClass(element, 'is-muted', muted);
    setClass(element, 'is-playing', playing && !muted);
    const found = TAXI_RADIO_STATIONS.find((entry) => entry.id === station);
    setText(
      status,
      muted
        ? 'Radio muted'
        : playing
          ? `${found?.name ?? 'Radio'} · ${found?.blurb ?? ''}`
          : 'Radio off · choose a station',
    );
  };

  const handle: TaxiRadioHandle = {
    element,
    get station() {
      return station;
    },
    get muted() {
      return muted;
    },
    get playing() {
      return playing;
    },
    select(id: RadioStationId) {
      const ctx = audio.context();
      if (!TAXI_RADIO_STATIONS.some((entry) => entry.id === id)) return;
      if (ctx) {
        void ctx.resume?.().catch(() => {});
      }
      audio.resume();
      if (ctx && !bus && !ensureBus(ctx)) return;
      if (id === station) {
        handle.play();
        return;
      }
      if (ctx && bus) {
        // Fade down, change the loop, fade back up: no click, no overlap.
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.linearRampToValueAtTime(0.0001, now + 0.06);
        bus.gain.linearRampToValueAtTime(muted ? 0.0001 : BUS_LEVEL, now + 0.28);
      }
      station = id;
      stepIndex = 0;
      if (!playing) {
        playing = true;
        nextTime = (ctx?.currentTime ?? 0) + 0.08;
      }
      startTimer();
      pump();
      options.onStationChange?.(id);
      refresh();
    },
    setMuted(next: boolean) {
      muted = next;
      writeStored(storage, MUTE_KEY, muted ? '1' : '0');
      const ctx = audio.context();
      if (bus && ctx) {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.linearRampToValueAtTime(muted ? 0.0001 : BUS_LEVEL, now + 0.08);
      }
      if (muted) stopTimer();
      else if (playing) startTimer();
      options.onMuteChange?.(muted);
      refresh();
    },
    play() {
      const ctx = audio.context();
      if (!ctx) return;
      void ctx.resume?.().catch(() => {});
      audio.resume();
      if (!bus) {
        const created = ensureBus(ctx);
        if (!created) return;
      }
      if (!playing) {
        playing = true;
        stepIndex = 0;
        nextTime = ctx.currentTime + 0.08;
      }
      if (muted) {
        bus!.gain.cancelScheduledValues(ctx.currentTime);
        bus!.gain.setValueAtTime(0.0001, ctx.currentTime);
      }
      startTimer();
      pump();
      refresh();
    },
    pause() {
      playing = false;
      stopTimer();
      refresh();
    },
    unlock() {
      const ctx = audio.context();
      if (!ctx) return;
      void ctx.resume?.().catch(() => {});
      audio.resume();
      if (playing) startTimer();
    },
    dispose() {
      disposed = true;
      stopTimer();
      doc.removeEventListener('visibilitychange', onVisibility);
      if (bus) {
        try {
          bus.gain.cancelScheduledValues(0);
          bus.gain.value = 0.0001;
          bus.disconnect();
        } catch {
          /* already disconnected */
        }
        bus = null;
      }
      element.remove();
    },
  };

  muteButton.addEventListener('click', () => handle.setMuted(!muted));

  // A hidden tab throttles timers to once a second, which would make the radio stutter.
  // The radio simply stops while nobody can hear it and picks up again on the way back.
  const onVisibility = () => {
    if (doc.hidden) {
      stopTimer();
    } else if (playing && !muted) {
      const ctx = audio.context();
      if (ctx) nextTime = ctx.currentTime + 0.08;
      startTimer();
    }
  };
  doc.addEventListener('visibilitychange', onVisibility);

  refresh();
  return handle;
}
