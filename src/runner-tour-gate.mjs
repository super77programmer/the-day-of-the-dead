// Portable host-side contract for the 3D maths runner. This is not a renderer
// or a replacement game. Pass only the source of the current iframe.
export function createRunnerTourGate({origin, source, token, now, onComplete}) {
  let level = 1;
  let attempts = 0;
  let startedAt;
  let done = false;
  let watching = false;
  let disposed = false;
  const state = () => {
    const canWatch = !disposed && !done && !watching && startedAt !== undefined &&
      (attempts >= 3 || now() - startedAt >= 240000);
    return {level, attempts, canWatch, watching, done};
  };
  function complete(assisted) {
    done = true;
    onComplete({assisted});
  }
  return {
    state,
    receive(event) {
      const data = event.data;
      if (disposed || done || event.origin !== origin || event.source !== source ||
          !data || data.channel !== 'path-runner/v1' || data.token !== token) return false;
      if (data.type === 'watch-finished' && watching) {
        complete(true);
        return true;
      }
      if (watching || data.level !== level) return false;
      if (data.type === 'started') {
        startedAt ??= now();
        return true;
      }
      if (startedAt === undefined) return false;
      if (data.type === 'crashed') {
        if (data.attempt !== attempts + 1) return false;
        attempts++;
        return true;
      }
      if (data.type === 'level-finished') {
        if (level === 6) complete(false);
        else level++;
        return true;
      }
      return false;
    },
    beginWatch() {
      if (!state().canWatch) return false;
      watching = true;
      return true;
    },
    dispose() { disposed = true; },
  };
}

/** The optional summary is display-only, after the separate ordered gate opens. */
export function readRunnerSummary(event, {origin,source,done}) {
  const m=event.data;
  if (!done || event.origin!==origin || event.source!==source || !m ||
      m.source!=='path-of-remembrance-runner' || m.type!=='runner:complete' ||
      m.version!==1 || m.completed!==true || m.stageCount!==6 ||
      m.stagesCompleted!==6 || !Number.isFinite(m.totalTimeSeconds) ||
      m.totalTimeSeconds<0 || !Number.isSafeInteger(m.retries) || m.retries<0) return null;
  return {seconds:m.totalTimeSeconds,retries:m.retries};
}

/** Resolve an opt-in WebGL build on the same origin as the tour. */
export function resolveAcademicRunnerURL(value, base) {
  if (typeof value!=='string' || !value.trim()) return null;
  try {
    const parent=new URL(base);
    const url=new URL(value,parent);
    if ((url.protocol!=='http:' && url.protocol!=='https:') || url.origin!==parent.origin ||
        url.username || url.password || !url.pathname.endsWith('/runner3d.html')) return null;
    return url;
  } catch {return null;}
}
