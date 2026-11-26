import { RHYTHM_CHARTS } from './data.mjs';

/**
 *Builds a note chart for the chosen difficulty from RHYTHM_CHARTS.
 */
export function buildRhythmChart(difficultyId = 'standard') {
  const diff = RHYTHM_CHARTS.difficulties[difficultyId] ?? RHYTHM_CHARTS.difficulties.standard;
  const notes = [];
  RHYTHM_CHARTS.baseNotes.forEach((n, idx) => {
    if (idx % diff.stepEvery !== 0) return;
    notes.push({
      id: `note_${notes.length}`,
      time: n.time,
      lane: n.lane,
      hz: n.hz,
      judged: false,
      result: null, // 'perfect' | 'good' | 'miss'
    });
    if (diff.addSyncopation && idx % 4 === 2 && n.time < 21.5) {
      notes.push({
        id: `note_${notes.length}`,
        time: +(n.time + 0.25).toFixed(3),
        lane: (n.lane + 1) % 4,
        hz: n.hz * 1.25,
        judged: false,
        result: null,
      });
    }
  });
  notes.sort((a, b) => a.time - b.time);
  return {
    difficulty: diff,
    durationSec: RHYTHM_CHARTS.durationSec,
    notes,
  };
}

/**
 * Lightweight WebAudio synthesizer for Acoustic Guitar & Festival Percussion.
 * Gracefully degrades to silent no-op in headless/Node environments without AudioContext.
 */
export function createFestivalStageSynth() {
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {GainNode | null} */
  let masterGain = null;
  /** @type {MediaStreamAudioDestinationNode | null} */
  let mediaDest = null;
  /** @type {any} */
  let ambientTimer = null;
  let ambientStep = 0;

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.92;
        masterGain.connect(ctx.destination);
      } catch {
        ctx = null;
        masterGain = null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume?.().catch(() => {});
    }
    return ctx;
  }

  function getOutputNode() {
    const c = ensureContext();
    return masterGain || c?.destination || null;
  }

  let audioClockHealthy = true;

  async function resumeContext() {
    const c = ensureContext();
    if (!c) return null;
    if (c.state === 'suspended' && typeof c.resume === 'function') {
      await Promise.race([c.resume().catch(() => {}), new Promise(r => setTimeout(r, 120))]);
    }
    const t0 = c.currentTime;
    await new Promise(r => setTimeout(r, 55));
    audioClockHealthy = c.state === 'running' && c.currentTime > t0;
    return c;
  }

  function getAudioStream() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || !audioClockHealthy || typeof c.createMediaStreamDestination !== 'function') return null;
    const existingTrack = mediaDest?.stream?.getAudioTracks?.()?.[0];
    if (!mediaDest || existingTrack?.readyState === 'ended') {
      try {
        mediaDest = c.createMediaStreamDestination();
        if (masterGain) masterGain.connect(mediaDest);
        // Sub-audible DC keepalive so MediaRecorder muxes continuous Opus packets even between musical notes
        if (typeof c.createConstantSource === 'function') {
          const keepAlive = c.createConstantSource();
          keepAlive.offset.value = 0.000001;
          keepAlive.connect(mediaDest);
          keepAlive.start();
        }
      } catch {
        mediaDest = null;
      }
    }
    return mediaDest?.stream ?? null;
  }

  function getAudioTime() {
    const c = ensureContext();
    return c ? c.currentTime : performance.now() / 1000;
  }

  function playGuitarPluck(hz = 329.63, volume = 0.75, duration = 0.55) {
    const c = ensureContext();
    const out = getOutputNode();
    if (!c || !out || volume <= 0.001) return;
    const now = c.currentTime;
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(hz, now);
    osc2.frequency.setValueAtTime(hz * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(540, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.34, volume * 0.32), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
  }

  function playPercussionHit(lane = 0, volume = 0.8) {
    const c = ensureContext();
    const out = getOutputNode();
    if (!c || !out || volume <= 0.001) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();

    if (lane === 0) {
      // Warm Bombo bass drum
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      gain.gain.setValueAtTime(Math.min(0.4, volume * 0.38), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else if (lane === 1) {
      // Woody Cajón slap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
      gain.gain.setValueAtTime(Math.min(0.3, volume * 0.28), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (lane === 2) {
      // Festival Marimba bar
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      gain.gain.setValueAtTime(Math.min(0.28, volume * 0.26), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else {
      // Bright harmonic chime / shaker accent
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
      gain.gain.setValueAtTime(Math.min(0.14, volume * 0.14), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function playSuccessArpeggio(volume = 0.7) {
    const c = ensureContext();
    if (!c || volume <= 0.001) return;
    const notes = [293.66, 369.99, 440.0, 587.33]; // Warm D-major guitar bloom
    notes.forEach((hz, i) => {
      setTimeout(() => playGuitarPluck(hz, volume * 0.72, 0.55), i * 75);
    });
  }

  function playBackingBeat(beatIndex, musicVolume = 0.7) {
    const c = ensureContext();
    if (!c || musicVolume <= 0.001) return;
    // 3/4 waltz pulse: downbeat warm bass, beats 2 & 3 soft chord accompaniment
    const waltzStep = beatIndex % 3;
    const measure = Math.floor(beatIndex / 3) % 4;
    const roots = [146.83, 196.0, 220.0, 146.83]; // D - G - A - D
    const rootHz = roots[measure];
    if (waltzStep === 0) {
      playGuitarPluck(rootHz, musicVolume * 0.55, 0.45);
    } else {
      playGuitarPluck(rootHz * (waltzStep === 1 ? 1.5 : 1.25), musicVolume * 0.35, 0.28);
    }
  }

  function setAmbientScore(enabled, volume = 0.55) {
    if (!enabled) {
      if (ambientTimer !== null) {
        clearInterval(ambientTimer);
        ambientTimer = null;
      }
      return;
    }
    ensureContext();
    if (ambientTimer !== null) return;
    // Warm 3/4 Mexican Nylon-Guitar & Marimba Recuerdo Waltz (Am - F - C - E7)
    const progression = [
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [130.81, 196.0, 261.63, 329.63],
      [164.81, 246.94, 329.63, 415.3],
    ];
    const tickWaltz = () => {
      const chord = progression[Math.floor(ambientStep / 6) % progression.length];
      const beat = ambientStep % 6;
      if (beat === 0) {
        playGuitarPluck(chord[0], volume * 0.58, 0.85);
      } else if (beat === 2) {
        playGuitarPluck(chord[1], volume * 0.42, 0.52);
        playGuitarPluck(chord[2], volume * 0.38, 0.52);
      } else if (beat === 4) {
        playGuitarPluck(chord[3], volume * 0.46, 0.62);
      } else if (beat === 5 && ambientStep % 12 === 11) {
        playGuitarPluck(chord[3] * 1.25, volume * 0.34, 0.45);
      }
      ambientStep++;
    };
    tickWaltz();
    ambientTimer = setInterval(tickWaltz, 430);
  }

  return {
    getAudioTime,
    getAudioStream,
    resumeContext,
    playGuitarPluck,
    playPercussionHit,
    playSuccessArpeggio,
    playBackingBeat,
    setAmbientScore,
    dispose() {
      setAmbientScore(false);
      if (ctx && typeof ctx.close === 'function') {
        ctx.close().catch(() => {});
      }
      ctx = null;
      masterGain = null;
      mediaDest = null;
    },
  };
}

/**
 * Deterministic Rhythm of the Dead session controller synced to an audio timeline.
 * Supports pause/resume without drift, calibration offset, practice mode, and accessibility assist.
 * @param {{
 *   instrument?: string;
 *   difficulty?: string;
 *   practice?: boolean;
 *   assist?: boolean;
 *   calibrationMs?: number;
 *   musicVolume?: number;
 *   sfxVolume?: number;
 *   synth?: any;
 *   getClockSeconds?: (() => number) | undefined;
 *   onEvent?: ((ev: any) => void) | undefined;
 * }} [options]
 */
export function createRhythmSession({
  instrument = 'guitar',
  difficulty = 'standard',
  practice = false,
  assist = false,
  calibrationMs = 0,
  musicVolume = 0.8,
  sfxVolume = 0.85,
  synth = undefined,
  getClockSeconds = undefined,
  onEvent = undefined,
} = {}) {
  const stageSynth = synth || createFestivalStageSynth();
  const clockFn = getClockSeconds || (() => stageSynth.getAudioTime());
  const chart = buildRhythmChart(difficulty);

  let status = 'idle'; // 'idle' | 'playing' | 'paused' | 'finished'
  let startClock = 0;
  let pauseStartedAt = 0;
  let pausedDuration = 0;
  let lastBeatPlayed = -1;

  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let counts = { perfect: 0, good: 0, miss: 0 };

  function getSongTime() {
    if (status === 'idle') return 0;
    if (status === 'paused') {
      return Math.max(0, pauseStartedAt - startClock - pausedDuration);
    }
    return Math.max(0, clockFn() - startClock - pausedDuration);
  }

  function start() {
    for (const n of chart.notes) {
      n.judged = false;
      n.result = null;
    }
    score = 0;
    combo = 0;
    maxCombo = 0;
    counts = { perfect: 0, good: 0, miss: 0 };
    startClock = clockFn();
    pausedDuration = 0;
    lastBeatPlayed = -1;
    status = 'playing';
    onEvent?.({ type: 'start', songTime: 0 });
  }

  function pause() {
    if (status !== 'playing') return;
    pauseStartedAt = clockFn();
    status = 'paused';
    onEvent?.({ type: 'pause', songTime: getSongTime() });
  }

  function resume() {
    if (status !== 'paused') return;
    pausedDuration += Math.max(0, clockFn() - pauseStartedAt);
    status = 'playing';
    onEvent?.({ type: 'resume', songTime: getSongTime() });
  }

  function computeAccuracy() {
    const totalJudged = counts.perfect + counts.good + counts.miss;
    if (totalJudged === 0) return 100;
    const weighted = counts.perfect * 1.0 + counts.good * 0.65;
    return Math.round((weighted / totalJudged) * 1000) / 10;
  }

  function computeRank(acc) {
    if (acc >= 92) return 'Maestro de Recuerdos (S)';
    if (acc >= 80) return 'Solista Dorado (A)';
    if (acc >= 62) return 'Corazón Festivo (B)';
    return 'Espíritu Unido (Completed)';
  }

  function applyJudgement(note, kind) {
    note.judged = true;
    note.result = kind;
    if (kind === 'perfect') {
      counts.perfect++;
      combo++;
      maxCombo = Math.max(maxCombo, combo);
      const mult = Math.min(4, 1 + Math.floor(combo / 6));
      score += 100 * mult;
    } else if (kind === 'good') {
      counts.good++;
      combo++;
      maxCombo = Math.max(maxCombo, combo);
      const mult = Math.min(4, 1 + Math.floor(combo / 6));
      score += 65 * mult;
    } else {
      counts.miss++;
      combo = 0;
    }
    onEvent?.({
      type: 'judgement',
      note,
      kind,
      score,
      combo,
      maxCombo,
      accuracy: computeAccuracy(),
    });
  }

  /**
   * Player presses a lane (0..3), or -1 for One-Button Accessibility Assist!
   */
  function hitLane(laneIndex) {
    if (status !== 'playing') return null;
    const calibratedTime = getSongTime() - calibrationMs / 1000;
    const perfectSec = chart.difficulty.perfectWindowMs / 1000;
    const goodSec = chart.difficulty.goodWindowMs / 1000;

    // Find closest unjudged note within the Good window
    let candidate = null;
    let bestDelta = Infinity;
    for (const n of chart.notes) {
      if (n.judged) continue;
      if (laneIndex >= 0 && !assist && n.lane !== laneIndex) continue;
      const delta = Math.abs(n.time - calibratedTime);
      if (delta <= goodSec && delta < bestDelta) {
        bestDelta = delta;
        candidate = n;
      }
    }

    const soundLane = candidate ? candidate.lane : Math.max(0, laneIndex);
    const soundHz = candidate ? candidate.hz : RHYTHM_CHARTS.lanes[soundLane]?.guitarHz ?? 329.63;
    if (instrument === 'percussion') {
      stageSynth.playPercussionHit(soundLane, sfxVolume);
    } else {
      stageSynth.playGuitarPluck(soundHz, sfxVolume);
    }

    if (!candidate) {
      return { matched: false, kind: 'early-tap' };
    }

    const kind = bestDelta <= perfectSec ? 'perfect' : 'good';
    applyJudgement(candidate, kind);
    return { matched: true, kind, note: candidate, deltaMs: Math.round(bestDelta * 1000) };
  }

  /**
   * Advances backing beat triggers, auto-assist notes (if enabled), miss windows, and song completion.
   */
  function update() {
    if (status !== 'playing') {
      return getSnapshot();
    }
    const t = getSongTime();
    const calibratedTime = t - calibrationMs / 1000;
    const goodSec = chart.difficulty.goodWindowMs / 1000;

    // Trigger 120 BPM backing accompaniment every 0.5s
    const beatIndex = Math.floor(t / 0.5);
    if (beatIndex > lastBeatPlayed && t < chart.durationSec - 1.0) {
      lastBeatPlayed = beatIndex;
      stageSynth.playBackingBeat(beatIndex, musicVolume);
      onEvent?.({ type: 'beat', beatIndex, songTime: t });
    }

    for (const n of chart.notes) {
      if (n.judged) continue;
      if (assist && calibratedTime >= n.time) {
        if (instrument === 'percussion') {
          stageSynth.playPercussionHit(n.lane, sfxVolume * 0.85);
        } else {
          stageSynth.playGuitarPluck(n.hz, sfxVolume * 0.85);
        }
        applyJudgement(n, 'perfect');
      } else if (calibratedTime - n.time > goodSec) {
        applyJudgement(n, 'miss');
      }
    }

    const allJudged = chart.notes.every(n => n.judged);
    if (t >= chart.durationSec || (allJudged && t >= chart.notes[chart.notes.length - 1].time + 1.2)) {
      status = 'finished';
      const accuracy = computeAccuracy();
      const summary = {
        score,
        accuracy,
        maxCombo,
        counts: { ...counts },
        rank: computeRank(accuracy),
        instrument,
        difficulty,
        practice,
      };
      onEvent?.({ type: 'finish', summary });
    }

    return getSnapshot();
  }

  function getSnapshot() {
    const accuracy = computeAccuracy();
    return {
      status,
      songTime: getSongTime(),
      durationSec: chart.durationSec,
      score,
      combo,
      maxCombo,
      counts: { ...counts },
      accuracy,
      rank: computeRank(accuracy),
      notes: chart.notes,
      instrument,
      difficulty,
      practice,
      assist,
    };
  }

  return {
    start,
    pause,
    resume,
    hitLane,
    update,
    getSnapshot,
    setVolumes(nextMusic, nextSfx) {
      musicVolume = nextMusic;
      sfxVolume = nextSfx;
    },
    setCalibration(ms) {
      calibrationMs = ms;
    },
    setAssist(enabled) {
      assist = Boolean(enabled);
    },
  };
}
