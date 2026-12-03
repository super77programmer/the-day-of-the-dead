/**
 * Renderer diagnostics for the performance lane (lane 01).
 *
 * `frame()` is called once per composed frame, inside the single render callback in runtime.ts, while
 * renderer.info still holds that frame's counts (renderWithFrameCounters turns autoReset off). Every
 * SAMPLE frames it publishes a snapshot to window.__renderStats. Nothing here allocates per frame except
 * the small frame-time ring, and the light count (a scene traversal) runs only every LIGHT_EVERY frames.
 *
 * Fields are facts read from the renderer. They are not a GPU timing capture: frameMs is the wall-clock
 * interval between rendered frames, and the GPU name is what the driver reports, which does not prove
 * which GPU ran the frame (powerPreference is only a request).
 */
export const RENDER_STATS_KEY = '__renderStats';
export const SAMPLE = 30;
export const LIGHT_EVERY = 60;

/** The driver's unmasked renderer and vendor strings, from the context the renderer already owns. */
export function readGpuInfo(gl) {
  if (!gl || typeof gl.getExtension !== 'function') return {renderer: '', vendor: '', source: 'unavailable'};
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  if (!ext) return {renderer: '(masked)', vendor: '(masked)', source: 'masked'};
  return {
    renderer: String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)),
    vendor: String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)),
    source: 'WEBGL_debug_renderer_info',
  };
}

/** Visible lights under the given roots. Each light is one program variant input, so it is worth reporting. */
/** @param {...any} roots */
export function countVisibleLights(...roots) {
  let n = 0;
  for (const root of roots) if (root) root.traverseVisible(o => { if (o.isLight) n++; });
  return n;
}

const defaultPublish = snapshot => {
  if (typeof window !== 'undefined') window[RENDER_STATS_KEY] = snapshot;
};

export function createRenderStats({renderer, preset = 'adaptive', powerPreference = 'high-performance', publish = defaultPublish}) {
  const gl = typeof renderer.getContext === 'function' ? renderer.getContext() : null;
  const attrs = gl && typeof gl.getContextAttributes === 'function' ? gl.getContextAttributes() || {} : {};
  const gpu = readGpuInfo(gl);
  const ring = [];
  let frames = 0, callbacks = 0, last = 0, lights = 0, snapshot = null;
  return {
    get snapshot() { return snapshot; },
    /** Call from every requestAnimationFrame callback that reaches the scheduler (duplicate loops show up here). */
    noteCallback() { callbacks++; },
    /** Call once per rendered frame, after the render calls and before renderWithFrameCounters returns. */
    /** @param {number} nowMs @param {{info: any, scenes?: any[], profile?: any, quality?: string, adaptiveTier?: number, bloom?: boolean, shadowSize?: number, shadowsOn?: boolean, bufferWidth?: number, bufferHeight?: number}} f */
    frame(nowMs, {info, scenes = /** @type {any[]} */ ([]), profile = {}, quality = 'auto', adaptiveTier = 0, bloom = false, shadowSize = 0, shadowsOn = false, bufferWidth = 0, bufferHeight = 0}) {
      frames++;
      if (last) { ring.push(nowMs - last); if (ring.length > SAMPLE) ring.shift(); }
      last = nowMs;
      if (frames % LIGHT_EVERY === 1) lights = countVisibleLights(...scenes);
      if (frames % SAMPLE !== 0 || !info) return;
      const n = ring.length || 1;
      const mean = ring.reduce((a, b) => a + b, 0) / n;
      snapshot = {
        frames,
        rafCallbacks: callbacks,
        callbacksPerFrame: frames ? +(callbacks / frames).toFixed(3) : 0,
        fps: mean > 0 ? +(1000 / mean).toFixed(1) : 0,
        frameMsMean: +mean.toFixed(2),
        frameMsMax: +Math.max(0, ...ring).toFixed(2),
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        points: info.render.points,
        lines: info.render.lines,
        programs: info.programs ? info.programs.length : 0,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        activeLights: lights,
        shadowsOn,
        shadowSize,
        pixelRatio: profile.ratio ?? null,
        bufferWidth,
        bufferHeight,
        quality,
        adaptiveTier,
        preset,
        bloom,
        msaaContext: attrs.antialias === true,
        powerPreference,
        gpu,
      };
      publish(snapshot);
    },
  };
}
