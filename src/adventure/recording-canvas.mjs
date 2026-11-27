/**
 * A stable, fixed-size capture surface. WebGL's default drawing buffer is discarded
 * after compositing, so copy it synchronously from the host's post-render callback.
 * Repainting the last frame keeps timestamps advancing during a stationary shot.
 * The timer never reads the WebGL canvas after its render callback has returned.
 */
export function createRecordingCanvas(source, { document: doc = document, setInterval: schedule = setInterval, clearInterval: cancel = clearInterval, onError = () => {} } = {}) {
  if (!source.width || !source.height) throw new Error('The 3D canvas has no visible size.');
  const canvas = doc.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context || typeof canvas.captureStream !== 'function') throw new Error('Canvas recording is unavailable in this browser.');
  let frames = 0, stopped = false, timer;
  function fail(error) {
    if (stopped) return;
    dispose();
    onError(error);
  }
  function captureFrame() {
    if (stopped) return;
    try {
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      frames++;
    } catch (error) { fail(error); }
  }
  function startHeartbeat() {
    if (stopped || timer !== undefined) return;
    timer = schedule(() => {
      if (!frames || stopped) return;
      try { context.drawImage(canvas, 0, 0); } catch (error) { fail(error); }
    }, 100);
  }
  function dispose() {
    if (stopped) return;
    stopped = true;
    if (timer !== undefined) cancel(timer);
    timer = undefined;
  }
  return { canvas, captureFrame, startHeartbeat, dispose, get frames() { return frames; } };
}
