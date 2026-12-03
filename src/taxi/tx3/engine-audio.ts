/**
 * tx3 lane · AUDIO — engine drone and horn for the night-shift taxi.
 *
 * All sound is synthesised live with the Web Audio API (no samples): a small
 * fixed voice set — two detuned saws, a sub sine and one filtered noise layer
 * for road texture — tuned by rpm / throttle / speed, plus a two-tone horn
 * that ducks the radio. Persistent node count is constant (~8), so the cost
 * is predictable on the 80 fps budget; parameter changes use setTargetAtTime
 * so nothing clicks.
 *
 * `createEngineAudio(audioCtx)` is the lane contract alongside createRadio.
 */

export interface TaxiEngineAudio {
  readonly running: boolean;
  /** 0..1 normalized engine speed (idle → redline). */
  setRpm(rpm01: number): void;
  /** 0..1 throttle pedal. */
  setThrottle(throttle01: number): void;
  /** km/h — drives road / wind noise. */
  setSpeed(kph: number): void;
  /** Held horn: on = sound starts, off = releases. */
  horn(on: boolean): void;
  /** One honk of `durationS` (default 0.4 s). */
  honk(durationS?: number): void;
  /** 0..1 master volume. */
  setVolume(volume: number): void;
  /** 0..1 amount the engine bus ducks while the horn sounds (default 0.35). */
  setHornDuck(amount: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

const SILENCE = 0.0001;

export function createEngineAudio(audioCtx: AudioContext): TaxiEngineAudio {
  const ctx = audioCtx;

  const master = ctx.createGain();
  master.gain.value = 0.5;
  let output: AudioNode = master;
  let limiter: DynamicsCompressorNode | null = null;
  if (typeof ctx.createDynamicsCompressor === 'function') {
    try {
      limiter = ctx.createDynamicsCompressor();
      if (limiter.threshold) limiter.threshold.value = -12;
      if (limiter.ratio) limiter.ratio.value = 6;
      if (limiter.attack) limiter.attack.value = 0.004;
      if (limiter.release) limiter.release.value = 0.12;
      master.connect(limiter);
      output = limiter;
    } catch {
      limiter = null;
      output = master;
    }
  }
  output.connect(ctx.destination);

  // ---- Engine voices (persistent, constant count) -------------------------
  const engineBus = ctx.createGain();
  engineBus.gain.value = 0;
  engineBus.connect(master);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 700;
  lowpass.Q.value = 0.8;
  lowpass.connect(engineBus);

  const mkSaw = (freq: number, detune: number): OscillatorNode => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    try {
      osc.detune.value = detune;
    } catch {
      /* mock contexts may not expose detune */
    }
    osc.connect(lowpass);
    return osc;
  };

  const sawA = mkSaw(44, 0);
  const sawB = mkSaw(44, 9);
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.value = 22;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.55;
  sub.connect(subGain);
  subGain.connect(engineBus);

  // Road texture: looping noise through a bandpass.
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 620;
  noiseFilter.Q.value = 0.9;
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);

  let noiseSrc: AudioBufferSourceNode | null = null;
  if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
    try {
      const length = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 1));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;
      noiseSrc.connect(noiseFilter);
    } catch {
      noiseSrc = null;
    }
  }

  // ---- State -------------------------------------------------------------
  let running = false;
  let disposed = false;
  let volume = 0.5;
  let hornDuck = 0.35;
  let rpm01 = 0;
  let throttle01 = 0;
  let speedKph = 0;
  let hornHold: { gain: GainNode; stopAt: number | null; kill(): void } | null = null;

  const ramp = (param: AudioParam, value: number, tc = 0.06): void => {
    try {
      param.setTargetAtTime(value, ctx.currentTime, tc);
    } catch {
      param.value = value;
    }
  };

  const applyEngine = (): void => {
    const baseHz = 38 + rpm01 * 96;
    ramp(sawA.frequency, baseHz, 0.09);
    ramp(sawB.frequency, baseHz * 1.006, 0.09);
    ramp(sub.frequency, baseHz * 0.5, 0.09);
    ramp(lowpass.frequency, 520 + throttle01 * 1500 + rpm01 * 400, 0.1);
    ramp(engineBus.gain, running ? 0.16 + throttle01 * 0.12 + rpm01 * 0.1 : 0, 0.12);
    const wind = Math.max(0, Math.min(1, speedKph / 130));
    ramp(noiseGain.gain, running ? wind * 0.05 + throttle01 * 0.012 : 0, 0.15);
    ramp(noiseFilter.frequency, 420 + wind * 900, 0.15);
  };

  const applyMaster = (): void => {
    ramp(master.gain, Math.max(0, Math.min(1, volume)) * (hornHold ? 1 - hornDuck : 1), 0.05);
  };

  const startVoices = (): void => {
    const t = ctx.currentTime;
    for (const osc of [sawA, sawB, sub]) {
      try {
        osc.start(t);
      } catch {
        /* already started */
      }
    }
    if (noiseSrc) {
      try {
        noiseSrc.start(t, Math.random() * 0.4);
      } catch {
        /* already started */
      }
    }
  };

  const hornOn = (): void => {
    if (disposed || hornHold) return;
    try {
      const t = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(SILENCE, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.03);
      gain.connect(master);
      const parts: OscillatorNode[] = [];
      for (const [type, freq] of [['square', 370], ['square', 466.16]] as [OscillatorType, number][]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start(t);
        parts.push(osc);
      }
      const kill = (): void => {
        for (const osc of parts) {
          try {
            osc.stop();
          } catch {
            /* already stopped */
          }
        }
        try {
          gain.disconnect();
        } catch {
          /* already disconnected */
        }
      };
      hornHold = { gain, stopAt: null, kill };
      applyMaster();
    } catch {
      /* horn is best-effort */
    }
  };

  const hornOff = (): void => {
    const hold = hornHold;
    if (!hold) return;
    hornHold = null;
    const t = ctx.currentTime;
    try {
      hold.gain.gain.cancelScheduledValues(t);
      hold.gain.gain.setTargetAtTime(SILENCE, t, 0.05);
    } catch {
      /* mock contexts */
    }
    hold.stopAt = t + 0.25;
    const kill = hold.kill;
    setTimeout(kill, 300);
    applyMaster();
  };

  applyEngine();

  return {
    get running() {
      return running;
    },
    setRpm(value: number) {
      rpm01 = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
      applyEngine();
    },
    setThrottle(value: number) {
      throttle01 = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
      applyEngine();
    },
    setSpeed(kph: number) {
      speedKph = Math.max(0, Number.isFinite(kph) ? kph : 0);
      applyEngine();
    },
    horn(on: boolean) {
      if (on) hornOn();
      else hornOff();
    },
    honk(durationS = 0.4) {
      hornOn();
      const ms = Math.max(40, Math.min(2000, durationS * 1000));
      setTimeout(() => {
        if (hornHold) hornOff();
      }, ms);
    },
    setVolume(value: number) {
      volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
      applyMaster();
    },
    setHornDuck(amount: number) {
      hornDuck = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
      applyMaster();
    },
    start() {
      if (disposed || running) return;
      running = true;
      startVoices();
      applyEngine();
    },
    stop() {
      running = false;
      applyEngine();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      running = false;
      if (hornHold) {
        hornHold.kill();
        hornHold = null;
      }
      for (const osc of [sawA, sawB, sub]) {
        try {
          osc.stop();
        } catch {
          /* already stopped */
        }
      }
      if (noiseSrc) {
        try {
          noiseSrc.stop();
        } catch {
          /* already stopped */
        }
      }
      for (const node of [engineBus, lowpass, subGain, noiseGain, noiseFilter, master]) {
        try {
          node.disconnect();
        } catch {
          /* already disconnected */
        }
      }
      try {
        limiter?.disconnect();
      } catch {
        /* already disconnected */
      }
    },
  };
}
