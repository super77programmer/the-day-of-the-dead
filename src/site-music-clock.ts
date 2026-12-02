// Timing published by the site music engine so visuals and other voices can lock to its beat grid.
// Plain module state: no AudioContext is created or touched by reading it.

export type SiteMusicClock = {
  /** True while the site score is actually scheduled and audible (not muted, paused or stopped). */
  playing: boolean;
  /** Increments whenever the beat grid changes (new track, restarted score or resumed origin). */
  epoch: number;
  /** AudioContext time of beat 0 of the score. Bars are three beats long. */
  origin: number;
  bpm: number;
  trackId: string;
  chords: number[][];
  harmony: number[];
  /** Current site master gain target (already includes volume and the listener's distance to the stage). */
  level: number;
  /** Reads the AudioContext clock that `origin` refers to. Null until the engine has started. */
  clockTime: (() => number) | null;
};

let clock: SiteMusicClock = {
  playing: false,
  epoch: 0,
  origin: 0,
  bpm: 92,
  trackId: '',
  chords: [],
  harmony: [],
  level: 0,
  clockTime: null,
};

export function siteMusicClock(): SiteMusicClock {
  return clock;
}

/** Merge a partial update. Any change to the origin, tempo or track starts a new beat grid. */
export function publishSiteMusicClock(next: Partial<Omit<SiteMusicClock, 'epoch'>>): void {
  const retime =
    (next.origin !== undefined && next.origin !== clock.origin) ||
    (next.bpm !== undefined && next.bpm !== clock.bpm) ||
    (next.trackId !== undefined && next.trackId !== clock.trackId);
  clock = { ...clock, ...next, epoch: clock.epoch + (retime ? 1 : 0) };
}
