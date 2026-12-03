/**
 * The presentation clock. The presenter window owns it and broadcasts snapshots; the audience
 * window applies them. Every function takes `now`, so the sync rules can be tested without a browser.
 */
export function createGuideTimer() {
  return { running: false, startedAt: 0, banked: 0, sectionAt: 0 };
}

export function guideElapsed(timer, now) {
  return timer.banked + (timer.running ? (now - timer.startedAt) / 1000 : 0);
}

export function toggleGuideTimer(timer, now) {
  if (timer.running) {
    timer.banked = guideElapsed(timer, now);
    timer.running = false;
  } else {
    timer.startedAt = now;
    timer.running = true;
  }
  return timer;
}

export function resetGuideTimer(timer) {
  timer.running = false;
  timer.banked = 0;
  timer.sectionAt = 0;
  return timer;
}

/** A section change starts its own stopwatch on the same clock, so "used" time is measured from it. */
export function markGuideSection(timer, now) {
  timer.sectionAt = guideElapsed(timer, now);
  return timer.sectionAt;
}

/**
 * The snapshot sent to the other window. `banked` is the live elapsed time: a snapshot taken while the
 * clock runs must carry the time so far, or the other window would restart it from a stale base.
 */
export function guideTimerSnapshot(timer, now) {
  return { type: 'timer', running: timer.running, banked: guideElapsed(timer, now), sectionAt: timer.sectionAt };
}

export function applyGuideTimerSnapshot(timer, data, now) {
  timer.running = !!data.running;
  timer.banked = data.banked;
  timer.sectionAt = data.sectionAt;
  timer.startedAt = timer.running ? now : 0;
  return timer;
}
