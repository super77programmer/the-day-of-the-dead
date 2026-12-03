/**
 * Frame-time, FPS, draw-call and memory diagnostics.
 *
 * Samples one rendered frame at a time. A `read` callback supplies the
 * renderer's counters (Three.js `renderer.info` style: `render.calls`,
 * `render.triangles`, `memory.geometries`, `memory.textures`, `programs`);
 * when no renderer exists `read` returns zeros, which keeps the collector
 * usable headless and in tests.
 *
 * Keeps rolling minima/maxima/means for frame time and draw calls, peak
 * memory counters, and an exponentially-smoothed FPS estimate. Nothing here
 * allocates per frame beyond the fixed sample ring, and no sample is ever
 * dropped silently: `overflow` counts samples discarded when the ring is full.
 *
 * @param {{read?: () => Record<string, unknown>, ring?: number}} opts
 */
export function createRenderDiagnostics({ read, ring = 120 } = {}) {
  const samples = new Array(Math.max(1, Math.floor(ring)));
  let at = 0, filled = 0;
  let frameMin = Infinity, frameMax = 0, frameSum = 0, frameCount = 0;
  let drawMin = Infinity, drawMax = 0, drawSum = 0, drawCount = 0;
  let triMin = Infinity, triMax = 0, triSum = 0, triCount = 0;
  let peakGeometries = 0, peakTextures = 0, peakPrograms = 0;
  let smoothedFps = 0, smoothedFrameMs = 0;
  let overflow = 0, totalSamples = 0;
  const targetFrame = 1 / Math.max(1, Math.min(144, 60));

  function push(dt, r) {
    const sample = {
      dt: Number.isFinite(dt) && dt > 0 ? dt : 0,
      calls: Number.isFinite(r?.calls) ? r.calls : 0,
      triangles: Number.isFinite(r?.triangles) ? r.triangles : 0,
      geometries: Number.isFinite(r?.geometries) ? r.geometries : 0,
      textures: Number.isFinite(r?.textures) ? r.textures : 0,
      programs: Number.isFinite(r?.programs) ? r.programs : 0,
    };
    totalSamples++;
    if (filled < samples.length) filled++;
    else overflow++;
    samples[at] = sample;
    at = (at + 1) % samples.length;

    frameCount++;
    frameSum += dt;
    frameMin = Math.min(frameMin, dt);
    frameMax = Math.max(frameMax, dt);
    drawCount++;
    drawSum += sample.calls;
    drawMin = Math.min(drawMin, sample.calls);
    drawMax = Math.max(drawMax, sample.calls);
    triCount++;
    triSum += sample.triangles;
    triMin = Math.min(triMin, sample.triangles);
    triMax = Math.max(triMax, sample.triangles);
    peakGeometries = Math.max(peakGeometries, sample.geometries);
    peakTextures = Math.max(peakTextures, sample.textures);
    peakPrograms = Math.max(peakPrograms, sample.programs);

    const fps = dt > 0 ? 1 / dt : 0;
    smoothedFps = smoothedFps ? smoothedFps * 0.95 + fps * 0.05 : fps;
    smoothedFrameMs =
      smoothedFrameMs ? smoothedFrameMs * 0.95 + dt * 1000 * 0.05 : dt * 1000;
  }

  const mean = (sum, count) => (count > 0 ? sum / count : 0);

  return {
    get filled() {
      return filled;
    },
    get overflow() {
      return overflow;
    },
    /** Sample one rendered frame. `read()` supplies current renderer counters. */
    sample(dt) {
      const r = typeof read === 'function' ? read() : {};
      push(dt, r);
      return this.snapshot();
    },
    snapshot() {
      const count = filled;
      const now = performance.now();
      return {
        frameTimeMs: {
          min: frameCount > 0 ? frameMin * 1000 : 0,
          max: frameCount > 0 ? frameMax * 1000 : 0,
          mean: mean(frameSum, frameCount) * 1000,
          samples: frameCount,
        },
        fps: {
          smoothed: smoothedFps,
          fromSamples: count > 0 ? 1 / mean(frameSum, frameCount) : 0,
          targetFps: 1 / targetFrame,
        },
        frameMs: {
          smoothed: smoothedFrameMs,
          budgetMs: targetFrame * 1000,
        },
        drawCalls: {
          min: drawCount > 0 ? drawMin : 0,
          max: drawCount > 0 ? drawMax : 0,
          mean: mean(drawSum, drawCount),
          samples: drawCount,
        },
        triangles: {
          min: triCount > 0 ? triMin : 0,
          max: triCount > 0 ? triMax : 0,
          mean: mean(triSum, triCount),
          samples: triCount,
        },
        memory: {
          geometries: peakGeometries,
          textures: peakTextures,
          programs: peakPrograms,
        },
        ring: { capacity: samples.length, filled, overflow, totalSamples },
        timestamp: now,
      };
    },
    reset() {
      samples.length = 0;
      at = 0;
      filled = 0;
      frameMin = Infinity;
      frameMax = 0;
      frameSum = 0;
      frameCount = 0;
      drawMin = Infinity;
      drawMax = 0;
      drawSum = 0;
      drawCount = 0;
      triMin = Infinity;
      triMax = 0;
      triSum = 0;
      triCount = 0;
      peakGeometries = 0;
      peakTextures = 0;
      peakPrograms = 0;
      smoothedFps = 0;
      smoothedFrameMs = 0;
      overflow = 0;
      totalSamples = 0;
    },
  };
}
