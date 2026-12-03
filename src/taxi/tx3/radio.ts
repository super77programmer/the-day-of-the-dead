/**
 * tx3 lane · RADIO — three original synthesised Web Audio stations for the
 * night-shift taxi, plus short host and news chatter text for the HUD ticker.
 *
 * Everything here is generated live with the Web Audio API: no samples, no
 * copied melodies. Each station is a small original step-sequenced loop
 * (bass, lead, percussion) built from oscillators and one shared white-noise
 * buffer, scheduled with the standard look-ahead pattern so the loop stays
 * seamless and cheap: only nodes inside a ~180 ms window exist at a time,
 * every voice frees itself on end, and a voice cap keeps worst-case load
 * bounded (instanced-style budgeting for audio).
 *
 * `createRadio(audioCtx)` is the lane contract. Pass `{manual:true}` to
 * disable the internal interval and drive scheduling with `update()` (tests
 * do this with a mock AudioContext).
 */

export interface TaxiRadioStation {
  readonly id: string;
  readonly name: string;
  readonly genre: string;
  readonly bpm: number;
}

export interface RadioChatter {
  readonly kind: 'host' | 'news';
  readonly speaker: string;
  readonly text: string;
}

export interface TaxiRadioOptions {
  /** When true, no interval is started; call `update()` yourself. */
  readonly manual?: boolean;
  /** Hard cap on simultaneously sounding voices. Default 24. */
  readonly voiceCap?: number;
}

export interface TaxiRadio {
  readonly stations: readonly TaxiRadioStation[];
  readonly stationIndex: number;
  readonly playing: boolean;
  readonly volume: number;
  readonly muted: boolean;
  /** Voices currently sounding (≤ voiceCap). */
  activeVoices(): number;
  readonly voiceCap: number;
  /** Steps scheduled since play() — used by the numeric report. */
  readonly scheduledSteps: number;
  play(): void;
  stop(): void;
  next(): void;
  prev(): void;
  setStation(index: number): void;
  /** 0..1 */
  setVolume(volume: number): void;
  mute(muted: boolean): void;
  /** Current chatter line, rotating host → news → host … over wall-clock time. */
  chatter(): RadioChatter;
  /** One scheduler tick. Safe to call at any rate; cheap when nothing is due. */
  update(): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Original compositions. Semitones are relative to each station's root.
// ---------------------------------------------------------------------------

interface NoteSpec {
  readonly step: number;
  readonly dur: number;
  readonly semi: number;
  readonly oct: number;
  readonly gain: number;
  readonly type: OscillatorType;
}

interface DrumHit {
  readonly step: number;
  readonly kind: 'kick' | 'hat' | 'guiro' | 'snare';
  readonly gain: number;
}

interface PatternSpec {
  readonly bpm: number;
  readonly rootHz: number;
  readonly steps: number;
  readonly notes: readonly NoteSpec[];
  readonly drums: readonly DrumHit[];
}

/** Cempasúchil FM — “Marigold Cumbia” · original 2-bar cumbia-flavoured loop (A minor). */
const PATTERN_CUMBIA: PatternSpec = {
  bpm: 104,
  rootHz: 220,
  steps: 32,
  notes: [
    // Bass line (triangle), one octave below the root.
    { step: 0, dur: 2.2, semi: 0, oct: -1, gain: 0.16, type: 'triangle' },
    { step: 3, dur: 1.8, semi: 0, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 6, dur: 1.8, semi: 3, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 8, dur: 2.2, semi: 0, oct: -1, gain: 0.16, type: 'triangle' },
    { step: 11, dur: 1.8, semi: 7, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 14, dur: 1.8, semi: 3, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 16, dur: 2.2, semi: 0, oct: -1, gain: 0.16, type: 'triangle' },
    { step: 19, dur: 1.8, semi: 0, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 22, dur: 1.8, semi: 5, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 24, dur: 2.2, semi: 3, oct: -1, gain: 0.16, type: 'triangle' },
    { step: 27, dur: 1.8, semi: 7, oct: -1, gain: 0.13, type: 'triangle' },
    { step: 30, dur: 1.8, semi: 5, oct: -1, gain: 0.13, type: 'triangle' },
    // Marimba-ish lead (sine, quick decay), A minor pentatonic motif.
    { step: 0, dur: 1.2, semi: 0, oct: 0, gain: 0.12, type: 'sine' },
    { step: 2, dur: 1.2, semi: 3, oct: 0, gain: 0.11, type: 'sine' },
    { step: 4, dur: 1.2, semi: 5, oct: 0, gain: 0.12, type: 'sine' },
    { step: 6, dur: 1.2, semi: 7, oct: 0, gain: 0.11, type: 'sine' },
    { step: 8, dur: 1.6, semi: 5, oct: 0, gain: 0.12, type: 'sine' },
    { step: 11, dur: 1.2, semi: 3, oct: 0, gain: 0.1, type: 'sine' },
    { step: 13, dur: 1.2, semi: 0, oct: 0, gain: 0.11, type: 'sine' },
    { step: 15, dur: 1.2, semi: 3, oct: 0, gain: 0.1, type: 'sine' },
    { step: 16, dur: 1.2, semi: 7, oct: 0, gain: 0.12, type: 'sine' },
    { step: 18, dur: 1.2, semi: 5, oct: 0, gain: 0.11, type: 'sine' },
    { step: 20, dur: 1.2, semi: 3, oct: 0, gain: 0.12, type: 'sine' },
    { step: 22, dur: 1.2, semi: 2, oct: 0, gain: 0.11, type: 'sine' },
    { step: 24, dur: 1.6, semi: 0, oct: 0, gain: 0.12, type: 'sine' },
    { step: 27, dur: 1.2, semi: 3, oct: 0, gain: 0.1, type: 'sine' },
    { step: 29, dur: 1.2, semi: 5, oct: 0, gain: 0.11, type: 'sine' },
    { step: 31, dur: 1.0, semi: 7, oct: 0, gain: 0.1, type: 'sine' },
    // Offbeat montuno stabs (square, short) — root + fifth dyads.
    { step: 2, dur: 0.6, semi: 12, oct: 0, gain: 0.05, type: 'square' },
    { step: 2, dur: 0.6, semi: 19, oct: 0, gain: 0.045, type: 'square' },
    { step: 10, dur: 0.6, semi: 15, oct: 0, gain: 0.05, type: 'square' },
    { step: 10, dur: 0.6, semi: 22, oct: 0, gain: 0.045, type: 'square' },
    { step: 18, dur: 0.6, semi: 12, oct: 0, gain: 0.05, type: 'square' },
    { step: 18, dur: 0.6, semi: 19, oct: 0, gain: 0.045, type: 'square' },
    { step: 26, dur: 0.6, semi: 15, oct: 0, gain: 0.05, type: 'square' },
    { step: 26, dur: 0.6, semi: 22, oct: 0, gain: 0.045, type: 'square' },
  ],
  drums: [
    { step: 0, kind: 'kick', gain: 0.2 },
    { step: 8, kind: 'kick', gain: 0.18 },
    { step: 16, kind: 'kick', gain: 0.2 },
    { step: 24, kind: 'kick', gain: 0.18 },
    { step: 4, kind: 'hat', gain: 0.05 },
    { step: 12, kind: 'hat', gain: 0.05 },
    { step: 20, kind: 'hat', gain: 0.05 },
    { step: 28, kind: 'hat', gain: 0.05 },
    { step: 2, kind: 'guiro', gain: 0.07 },
    { step: 6, kind: 'guiro', gain: 0.06 },
    { step: 10, kind: 'guiro', gain: 0.07 },
    { step: 14, kind: 'guiro', gain: 0.06 },
    { step: 18, kind: 'guiro', gain: 0.07 },
    { step: 22, kind: 'guiro', gain: 0.06 },
    { step: 26, kind: 'guiro', gain: 0.07 },
    { step: 30, kind: 'guiro', gain: 0.06 },
    { step: 15, kind: 'snare', gain: 0.08 },
    { step: 31, kind: 'snare', gain: 0.08 },
  ],
};

/** Xibalba Radio — “Well of Echoes” · original dark synth loop (D harmonic minor). */
const PATTERN_XIBALBA: PatternSpec = {
  bpm: 92,
  rootHz: 146.83,
  steps: 32,
  notes: [
    // Sub bass (sine), long and low.
    { step: 0, dur: 7.5, semi: 0, oct: -1, gain: 0.2, type: 'sine' },
    { step: 16, dur: 7.5, semi: 0, oct: -1, gain: 0.2, type: 'sine' },
    // Arp (square) — D harmonic minor: D F G A Bb C# D.
    { step: 0, dur: 1.1, semi: 0, oct: 0, gain: 0.09, type: 'square' },
    { step: 2, dur: 1.1, semi: 3, oct: 0, gain: 0.08, type: 'square' },
    { step: 4, dur: 1.1, semi: 5, oct: 0, gain: 0.08, type: 'square' },
    { step: 6, dur: 1.1, semi: 7, oct: 0, gain: 0.09, type: 'square' },
    { step: 8, dur: 1.1, semi: 8, oct: 0, gain: 0.08, type: 'square' },
    { step: 10, dur: 1.1, semi: 11, oct: 0, gain: 0.08, type: 'square' },
    { step: 12, dur: 1.1, semi: 10, oct: 0, gain: 0.09, type: 'square' },
    { step: 14, dur: 1.1, semi: 7, oct: 0, gain: 0.08, type: 'square' },
    { step: 16, dur: 1.1, semi: 0, oct: 1, gain: 0.09, type: 'square' },
    { step: 18, dur: 1.1, semi: 11, oct: 0, gain: 0.08, type: 'square' },
    { step: 20, dur: 1.1, semi: 8, oct: 0, gain: 0.08, type: 'square' },
    { step: 22, dur: 1.1, semi: 7, oct: 0, gain: 0.09, type: 'square' },
    { step: 24, dur: 1.1, semi: 5, oct: 0, gain: 0.08, type: 'square' },
    { step: 26, dur: 1.1, semi: 3, oct: 0, gain: 0.08, type: 'square' },
    { step: 28, dur: 1.1, semi: 0, oct: 0, gain: 0.09, type: 'square' },
    { step: 30, dur: 1.1, semi: -1, oct: 0, gain: 0.08, type: 'square' },
    // Slow pad (saw), one chord per bar: D minor + A above.
    { step: 0, dur: 15, semi: 0, oct: 1, gain: 0.035, type: 'sawtooth' },
    { step: 0, dur: 15, semi: 7, oct: 1, gain: 0.03, type: 'sawtooth' },
    { step: 16, dur: 15, semi: 3, oct: 1, gain: 0.035, type: 'sawtooth' },
    { step: 16, dur: 15, semi: 10, oct: 1, gain: 0.03, type: 'sawtooth' },
  ],
  drums: [
    { step: 0, kind: 'kick', gain: 0.22 },
    { step: 12, kind: 'kick', gain: 0.12 },
    { step: 16, kind: 'kick', gain: 0.22 },
    { step: 28, kind: 'kick', gain: 0.12 },
    { step: 6, kind: 'hat', gain: 0.035 },
    { step: 14, kind: 'hat', gain: 0.035 },
    { step: 22, kind: 'hat', gain: 0.035 },
    { step: 30, kind: 'hat', gain: 0.035 },
    { step: 8, kind: 'snare', gain: 0.05 },
    { step: 24, kind: 'snare', gain: 0.05 },
  ],
};

/** Alebrije Beat — “Plaza Electro” · original bright pentatonic loop (A major pentatonic). */
const PATTERN_ALEBRIJE: PatternSpec = {
  bpm: 118,
  rootHz: 220,
  steps: 32,
  notes: [
    // Bouncy bass (square).
    { step: 0, dur: 1.4, semi: 0, oct: -1, gain: 0.15, type: 'square' },
    { step: 4, dur: 1.0, semi: 0, oct: -1, gain: 0.12, type: 'square' },
    { step: 7, dur: 1.0, semi: 7, oct: -1, gain: 0.12, type: 'square' },
    { step: 10, dur: 1.4, semi: 0, oct: -1, gain: 0.15, type: 'square' },
    { step: 14, dur: 1.0, semi: 4, oct: -1, gain: 0.12, type: 'square' },
    { step: 16, dur: 1.4, semi: 0, oct: -1, gain: 0.15, type: 'square' },
    { step: 20, dur: 1.0, semi: 0, oct: -1, gain: 0.12, type: 'square' },
    { step: 23, dur: 1.0, semi: 9, oct: -1, gain: 0.12, type: 'square' },
    { step: 26, dur: 1.4, semi: 7, oct: -1, gain: 0.15, type: 'square' },
    { step: 30, dur: 1.0, semi: 4, oct: -1, gain: 0.12, type: 'square' },
    // Blips (sine), major pentatonic sparkle.
    { step: 2, dur: 0.8, semi: 12, oct: 0, gain: 0.1, type: 'sine' },
    { step: 5, dur: 0.8, semi: 16, oct: 0, gain: 0.09, type: 'sine' },
    { step: 8, dur: 0.8, semi: 19, oct: 0, gain: 0.1, type: 'sine' },
    { step: 11, dur: 0.8, semi: 21, oct: 0, gain: 0.09, type: 'sine' },
    { step: 13, dur: 0.8, semi: 19, oct: 0, gain: 0.1, type: 'sine' },
    { step: 15, dur: 0.8, semi: 16, oct: 0, gain: 0.09, type: 'sine' },
    { step: 18, dur: 0.8, semi: 12, oct: 0, gain: 0.1, type: 'sine' },
    { step: 21, dur: 0.8, semi: 19, oct: 0, gain: 0.09, type: 'sine' },
    { step: 24, dur: 0.8, semi: 24, oct: 0, gain: 0.1, type: 'sine' },
    { step: 27, dur: 0.8, semi: 21, oct: 0, gain: 0.09, type: 'sine' },
    { step: 29, dur: 0.8, semi: 19, oct: 0, gain: 0.1, type: 'sine' },
    { step: 31, dur: 0.8, semi: 16, oct: 0, gain: 0.09, type: 'sine' },
    // Marimba counter-melody (triangle), lower octave.
    { step: 0, dur: 1.2, semi: 0, oct: 0, gain: 0.08, type: 'triangle' },
    { step: 6, dur: 1.2, semi: 4, oct: 0, gain: 0.07, type: 'triangle' },
    { step: 12, dur: 1.2, semi: 7, oct: 0, gain: 0.08, type: 'triangle' },
    { step: 16, dur: 1.2, semi: 9, oct: 0, gain: 0.08, type: 'triangle' },
    { step: 22, dur: 1.2, semi: 7, oct: 0, gain: 0.07, type: 'triangle' },
    { step: 28, dur: 1.2, semi: 4, oct: 0, gain: 0.08, type: 'triangle' },
  ],
  drums: [
    { step: 0, kind: 'kick', gain: 0.22 },
    { step: 4, kind: 'kick', gain: 0.14 },
    { step: 8, kind: 'kick', gain: 0.2 },
    { step: 12, kind: 'kick', gain: 0.14 },
    { step: 16, kind: 'kick', gain: 0.22 },
    { step: 20, kind: 'kick', gain: 0.14 },
    { step: 24, kind: 'kick', gain: 0.2 },
    { step: 28, kind: 'kick', gain: 0.14 },
    { step: 2, kind: 'hat', gain: 0.04 },
    { step: 6, kind: 'hat', gain: 0.04 },
    { step: 10, kind: 'hat', gain: 0.04 },
    { step: 14, kind: 'hat', gain: 0.05 },
    { step: 18, kind: 'hat', gain: 0.04 },
    { step: 22, kind: 'hat', gain: 0.04 },
    { step: 26, kind: 'hat', gain: 0.04 },
    { step: 30, kind: 'hat', gain: 0.05 },
    { step: 15, kind: 'snare', gain: 0.07 },
    { step: 31, kind: 'snare', gain: 0.08 },
    { step: 2, kind: 'guiro', gain: 0.045 },
    { step: 10, kind: 'guiro', gain: 0.045 },
    { step: 18, kind: 'guiro', gain: 0.045 },
    { step: 26, kind: 'guiro', gain: 0.045 },
  ],
};

const STATIONS: readonly { station: TaxiRadioStation; pattern: PatternSpec }[] = [
  {
    station: { id: 'cempasuchil', name: 'Cempasúchil FM', genre: 'Marigold cumbia', bpm: 104 },
    pattern: PATTERN_CUMBIA,
  },
  {
    station: { id: 'xibalba', name: 'Xibalba Radio', genre: 'Well of echoes · night synth', bpm: 92 },
    pattern: PATTERN_XIBALBA,
  },
  {
    station: { id: 'alebrije', name: 'Alebrije Beat', genre: 'Plaza electro', bpm: 118 },
    pattern: PATTERN_ALEBRIJE,
  },
];

// ---------------------------------------------------------------------------
// Chatter — short original host and news lines for the HUD ticker.
// ---------------------------------------------------------------------------

interface ChatterSet {
  readonly host: { speaker: string; lines: readonly string[] };
  readonly news: { speaker: string; lines: readonly string[] };
}

const CHATTER: Record<string, ChatterSet> = {
  cempasuchil: {
    host: {
      speaker: 'DJ Marisol',
      lines: [
        'DJ Marisol here — the flower sellers left marigolds along the kerb, so mind the pedals.',
        'This one goes out to every driver still circling the plaza at this hour.',
        'If you hear the güiro, you are close to the bandstand. Wave from me.',
      ],
    },
    news: {
      speaker: 'Night desk',
      lines: [
        'Night desk: the Cempasúchil Bridge stays lit until dawn for the procession rehearsals.',
        'Night desk: panadería deliveries run late — expect fares carrying warm bread.',
        'Night desk: the canal path is narrow tonight; the alebrijes are racing again.',
      ],
    },
  },
  xibalba: {
    host: {
      speaker: 'La Bruja',
      lines: [
        'La Bruja speaking from below the static. The dead keep excellent time.',
        'Requests? Send them down the well. We play whatever the echoes bring back.',
        'Slow down on the old stones, drivers. Even the ghosts look both ways.',
      ],
    },
    news: {
      speaker: 'Underworld news',
      lines: [
        'Underworld news: the Portal al Mictlán queue is moving — bring something to read.',
        'Underworld news: candle wax on Calle de los Espíritus — take the slow lane.',
        'Underworld news: tonight’s moon is late. Nobody tell the procession.',
      ],
    },
  },
  alebrije: {
    host: {
      speaker: 'Xolo the Navigator',
      lines: [
        'Xolo here — if it glows, it goes, and tonight everything glows.',
        'Send a howl to the night-shift drivers keeping the lanes warm.',
        'Second gear, big smile, small streets. That is the whole trick.',
      ],
    },
    news: {
      speaker: 'Alebrije wire',
      lines: [
        'Alebrije wire: a jaguar-moth set a new lap record around the plaza fountain.',
        'Alebrije wire: rain of petals expected after midnight. Romantic — terrible for brakes.',
        'Alebrije wire: the Galería de Alebrijes is open late. Bring your own wings.',
      ],
    },
  },
};

/** Seconds each chatter slot stays on the ticker. */
const CHATTER_SLOT_S = 15;

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

const LOOKAHEAD_S = 0.18;
const TICK_MS = 40;
const DEFAULT_VOICE_CAP = 24;
const SILENCE = 0.0001; // exponential ramps must target > 0

interface ScheduledVoice {
  readonly stopAt: number;
  kill(): void;
}

export function createRadio(audioCtx: AudioContext, options: TaxiRadioOptions = {}): TaxiRadio {
  const ctx = audioCtx;
  const voiceCap = Math.max(4, options.voiceCap ?? DEFAULT_VOICE_CAP);

  // Output chain: station bus → gentle limiter → destination.
  const bus = ctx.createGain();
  bus.gain.value = 0.9;
  let limiter: DynamicsCompressorNode | null = null;
  let output: AudioNode = bus;
  if (typeof ctx.createDynamicsCompressor === 'function') {
    try {
      limiter = ctx.createDynamicsCompressor();
      if (limiter.threshold) limiter.threshold.value = -14;
      if (limiter.knee) limiter.knee.value = 16;
      if (limiter.ratio) limiter.ratio.value = 5;
      if (limiter.attack) limiter.attack.value = 0.006;
      if (limiter.release) limiter.release.value = 0.18;
      bus.connect(limiter);
      output = limiter;
    } catch {
      limiter = null;
      output = bus;
    }
  }
  output.connect(ctx.destination);

  // One shared white-noise buffer for every percussive hit (merged resource).
  let noiseBuffer: AudioBuffer | null = null;
  if (typeof ctx.createBuffer === 'function') {
    try {
      const length = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.5));
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      noiseBuffer = null;
    }
  }

  let stationIndex = 0;
  let playing = false;
  let volume = 0.8;
  let muted = false;
  let step = 0;
  let nextStepTime = 0;
  let scheduledSteps = 0;
  let disposed = false;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  const voices: ScheduledVoice[] = [];
  const chatterStart = ctx.currentTime;

  const stepDur = (): number => {
    const { bpm } = STATIONS[stationIndex].pattern;
    return 60 / bpm / 4; // sixteenth notes
  };

  const pruneVoices = (): void => {
    const now = ctx.currentTime;
    for (let i = voices.length - 1; i >= 0; i -= 1) {
      if (voices[i].stopAt <= now) voices.splice(i, 1);
    }
  };

  const trackVoice = (stopAt: number, kill: () => void): void => {
    voices.push({ stopAt, kill });
    // Voice stealing keeps the worst case bounded.
    while (voices.length > voiceCap) {
      const stolen = voices.shift();
      try {
        stolen?.kill();
      } catch {
        /* already stopped */
      }
    }
  };

  const applyVolume = (): void => {
    const target = muted ? 0 : Math.max(0, Math.min(1, volume)) * 0.9;
    const now = ctx.currentTime;
    try {
      bus.gain.setTargetAtTime(target, now, 0.04);
    } catch {
      bus.gain.value = target;
    }
  };

  const tone = (time: number, spec: NoteSpec, rootHz: number): void => {
    const freq = rootHz * Math.pow(2, (spec.semi + 12 * spec.oct) / 12);
    const durS = spec.dur * stepDur();
    try {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(freq, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(SILENCE, time);
      env.gain.linearRampToValueAtTime(spec.gain, time + 0.008);
      env.gain.setTargetAtTime(SILENCE, time + 0.02, Math.max(0.03, durS * 0.35));
      osc.connect(env);
      env.connect(bus);
      osc.start(time);
      osc.stop(time + durS + 0.12);
      trackVoice(time + durS + 0.12, () => {
        try {
          osc.stop();
        } catch {
          /* already stopped */
        }
      });
    } catch {
      /* an un-schedulable voice is dropped, never a crash */
    }
  };

  const drum = (time: number, hit: DrumHit): void => {
    try {
      if (hit.kind === 'kick') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, time);
        osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);
        const env = ctx.createGain();
        env.gain.setValueAtTime(hit.gain, time);
        env.gain.exponentialRampToValueAtTime(SILENCE, time + 0.16);
        osc.connect(env);
        env.connect(bus);
        osc.start(time);
        osc.stop(time + 0.2);
        trackVoice(time + 0.2, () => {
          try {
            osc.stop();
          } catch {
            /* already stopped */
          }
        });
        return;
      }
      // Hats, güiro and snare: filtered bursts of the shared noise buffer.
      const durS = hit.kind === 'guiro' ? 0.07 : hit.kind === 'snare' ? 0.13 : 0.045;
      const filterHz = hit.kind === 'snare' ? 1900 : hit.kind === 'guiro' ? 3200 : 7200;
      if (noiseBuffer && typeof ctx.createBufferSource === 'function') {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterHz;
        filter.Q.value = hit.kind === 'guiro' ? 3.5 : 1.1;
        const env = ctx.createGain();
        env.gain.setValueAtTime(hit.gain, time);
        env.gain.exponentialRampToValueAtTime(SILENCE, time + durS);
        src.connect(filter);
        filter.connect(env);
        env.connect(bus);
        src.start(time, Math.random() * 0.2);
        src.stop(time + durS + 0.03);
        trackVoice(time + durS + 0.03, () => {
          try {
            src.stop();
          } catch {
            /* already stopped */
          }
        });
      } else {
        // Degraded fallback (no createBuffer): a very short high tone burst.
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = filterHz / 4;
        const env = ctx.createGain();
        env.gain.setValueAtTime(hit.gain * 0.7, time);
        env.gain.exponentialRampToValueAtTime(SILENCE, time + durS);
        osc.connect(env);
        env.connect(bus);
        osc.start(time);
        osc.stop(time + durS + 0.03);
        trackVoice(time + durS + 0.03, () => {
          try {
            osc.stop();
          } catch {
            /* already stopped */
          }
        });
      }
    } catch {
      /* dropped percussion, never a crash */
    }
  };

  const scheduleStep = (stepIndex: number, time: number): void => {
    const { pattern } = STATIONS[stationIndex];
    for (const note of pattern.notes) {
      if (note.step === stepIndex) tone(time, note, pattern.rootHz);
    }
    for (const hit of pattern.drums) {
      if (hit.step === stepIndex) drum(time, hit);
    }
    scheduledSteps += 1;
  };

  const update = (): void => {
    if (!playing || disposed) return;
    pruneVoices();
    const now = ctx.currentTime;
    let guard = 0;
    while (nextStepTime < now + LOOKAHEAD_S && guard < 64) {
      if (nextStepTime < now) nextStepTime = now + 0.02; // recover from tab-sleep
      scheduleStep(step, nextStepTime);
      nextStepTime += stepDur();
      step = (step + 1) % STATIONS[stationIndex].pattern.steps;
      guard += 1;
    }
  };

  const startInterval = (): void => {
    if (options.manual || intervalId !== null || disposed) return;
    intervalId = setInterval(() => {
      try {
        update();
      } catch {
        /* a scheduling hiccup must never break the loop */
      }
    }, TICK_MS);
  };

  const stopInterval = (): void => {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };

  const stopRadio = (): void => {
    playing = false;
    stopInterval();
  };

  applyVolume();

  return {
    get stations() {
      return STATIONS.map((entry) => entry.station);
    },
    get stationIndex() {
      return stationIndex;
    },
    get playing() {
      return playing;
    },
    get volume() {
      return volume;
    },
    get muted() {
      return muted;
    },
    get voiceCap() {
      return voiceCap;
    },
    get scheduledSteps() {
      return scheduledSteps;
    },
    activeVoices() {
      pruneVoices();
      return voices.length;
    },
    play() {
      if (disposed || playing) return;
      playing = true;
      nextStepTime = ctx.currentTime + 0.06;
      step = 0;
      startInterval();
      update();
    },
    stop() {
      stopRadio();
    },
    next() {
      this.setStation(stationIndex + 1);
    },
    prev() {
      this.setStation(stationIndex - 1);
    },
    setStation(index: number) {
      if (disposed) return;
      const count = STATIONS.length;
      stationIndex = ((Math.trunc(index) % count) + count) % count;
      step = 0;
      if (playing) nextStepTime = ctx.currentTime + 0.06;
    },
    setVolume(value: number) {
      volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
      applyVolume();
    },
    mute(on: boolean) {
      muted = !!on;
      applyVolume();
    },
    chatter(): RadioChatter {
      const set = CHATTER[STATIONS[stationIndex].station.id] ?? CHATTER.cempasuchil;
      const elapsed = Math.max(0, ctx.currentTime - chatterStart);
      const slot = Math.floor(elapsed / CHATTER_SLOT_S);
      const isHost = slot % 2 === 0;
      const pool = isHost ? set.host : set.news;
      const text = pool.lines[Math.floor(slot / 2) % pool.lines.length];
      return { kind: isHost ? 'host' : 'news', speaker: pool.speaker, text };
    },
    update,
    dispose() {
      if (disposed) return;
      disposed = true;
      stopRadio();
      for (const voice of voices.splice(0)) {
        try {
          voice.kill();
        } catch {
          /* already stopped */
        }
      }
      try {
        bus.disconnect();
      } catch {
        /* already disconnected */
      }
      try {
        limiter?.disconnect();
      } catch {
        /* already disconnected */
      }
    },
  };
}
