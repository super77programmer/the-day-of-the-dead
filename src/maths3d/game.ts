/**
 * "The Night the Bridge Forgot" — the page controller.
 *
 * The maths lives in ./path.mjs, the world in ./scene.ts, the no-WebGL view in
 * ./fallback.ts. This file owns the story, the workbench, feedback, sound,
 * saved progress and the crossing.
 */
import {routeFunctions, routeGraphSVG} from '../academics/route-graph.mjs';
import {
  SPAN_TARGETS,
  SPAN_COUNT,
  PIERS,
  GOAL,
  SLOPE_STEP,
  SLOPE_MIN,
  SLOPE_MAX,
  CURVE_STEP,
  CURVE_MIN,
  CURVE_MAX,
  APEX_OFFSETS,
  WIDTHS,
  createBridge,
  buildSpan,
  checkSpan,
  bridgeReport,
  crossBridge,
  fmt,
  serializeBridge,
  hydrateBridge,
  apexCandidate,
} from './path.mjs';
import { createBridgeScene, type BridgeScene } from './scene';
import { createBridgeFallback, type BridgeFallback } from './fallback';

type View = BridgeScene | BridgeFallback;

type Settings = {
  sound: boolean;
  motion: boolean;
  plan: boolean;
  view: '3d' | '2d';
};

const BRIDGE_KEY = 'dde.maths3d.bridge.v1';
const SETTINGS_KEY = 'dde.maths3d.settings.v1';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const roundTo = (value: number, step: number) => Math.round(value / step) * step;

function readStore<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be unavailable; the game still works for this visit */
  }
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function mountBridgeGame(root: HTMLElement) {
  const canvas = document.getElementById('mg-canvas') as HTMLCanvasElement;
  const fallbackHost = document.getElementById('mg-fallback-host') as HTMLElement;
  const hud = document.getElementById('mg-hud') as HTMLElement;
  const panelBody = document.getElementById('mg-panel-body') as HTMLElement;
  const live = document.getElementById('mg-live') as HTMLElement;
  const intro = document.getElementById('mg-intro') as HTMLElement;
  const crossing = document.getElementById('mg-crossing') as HTMLElement;
  const crossingStatus = document.getElementById('mg-crossing-status') as HTMLElement;
  const crossingDetail = document.getElementById('mg-crossing-detail') as HTMLElement;
  const crossingStop = document.getElementById('mg-crossing-stop') as HTMLButtonElement;
  const crossingAgain = document.getElementById('mg-crossing-again') as HTMLButtonElement;
  const storyButton = document.getElementById('mg-story') as HTMLButtonElement;
  const crossButton = document.getElementById('mg-cross') as HTMLButtonElement;
  const planButton = document.getElementById('mg-plan') as HTMLButtonElement;
  const motionButton = document.getElementById('mg-motion') as HTMLButtonElement;
  const soundButton = document.getElementById('mg-sound') as HTMLButtonElement;
  const replayButton = document.getElementById('mg-replay') as HTMLButtonElement;

  const savedSettings = readStore<Partial<Settings>>(SETTINGS_KEY) || {};
  const settings: Settings = {
    sound: savedSettings.sound !== false,
    motion: savedSettings.motion ?? !prefersReducedMotion(),
    plan: savedSettings.plan !== false,
    view: savedSettings.view === '2d' ? '2d' : '3d',
  };

  const savedBridge = readStore<any>(BRIDGE_KEY);
  const bridge: any = savedBridge ? hydrateBridge(savedBridge) : createBridge();
  if (Number.isInteger(savedBridge?.active)) {
    bridge.active = clamp(savedBridge.active, 0, SPAN_COUNT - 1);
  }

  let view: View | null = null;
  let usingFallback = false;
  let fallbackReason = '';
  let showingCertificate = !!bridge.won;
  let failedSpan: number | null = null;
  let lastValidity: boolean[] = [];
  let walking = false;

  // ------------------------------------------------------------------ sound
  let audio: AudioContext | null = null;
  function audioContext(): AudioContext | null {
    if (!settings.sound) return null;
    try {
      if (!audio) {
        const Ctor = window.AudioContext || (window as any).webkitAudioContext;
        if (!Ctor) return null;
        audio = new Ctor();
      }
      if (audio.state === 'suspended') void audio.resume();
      return audio;
    } catch {
      return null;
    }
  }
  function tone(frequency: number, duration = 0.16, type: OscillatorType = 'sine', delay = 0, volume = 0.05) {
    const ctx = audioContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
  const sound = {
    seal() { tone(587.33, 0.14, 'sine', 0, 0.05); tone(880, 0.22, 'sine', 0.07, 0.04); },
    nudge() { tone(392, 0.07, 'sine', 0, 0.03); },
    fall() { tone(130.81, 0.4, 'triangle', 0, 0.07); tone(98, 0.5, 'sine', 0.08, 0.05); },
    win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.34, 'sine', i * 0.13, 0.055)); },
  };

  // ------------------------------------------------------------------- save
  function save() {
    writeStore(BRIDGE_KEY, {...serializeBridge(bridge), active: bridge.active});
    writeStore(SETTINGS_KEY, settings);
  }

  // ------------------------------------------------------------------- view
  function mountView() {
    view?.dispose();
    view = null;
    usingFallback = false;
    if (settings.view === '2d') {
      usingFallback = true;
      fallbackReason = 'You chose the 2D view.';
    } else {
      let scene: BridgeScene | null = null;
      try {
        scene = createBridgeScene(canvas);
      } catch {
        scene = null;
      }
      if (scene) {
        view = scene;
      } else {
        usingFallback = true;
        fallbackReason = 'This device could not start WebGL, so the page is showing its 2D fallback.';
      }
    }
    if (!view) {
      view = createBridgeFallback(fallbackHost);
    }
    canvas.hidden = usingFallback;
    fallbackHost.hidden = !usingFallback;
    view.setReducedMotion(!settings.motion);
    view.setPlanOverlay(settings.plan);
    view.update(bridge, bridge.active);
    view.focus(bridge.active);
    updateViewPill();
  }

  function updateViewPill() {
    const pill = hud.querySelector<HTMLButtonElement>('#mg-view-pill');
    if (!pill) return;
    pill.textContent = usingFallback ? '2D fallback view' : '3D view · WebGL';
    pill.setAttribute('aria-pressed', String(usingFallback));
    pill.title = usingFallback
      ? 'Switch back to the 3D bridge'
      : 'Switch to the 2D fallback view (for devices without WebGL)';
    pill.dataset.mode = usingFallback ? '2d' : '3d';
  }

  // -------------------------------------------------------------- rendering
  function hudHtml() {
    const span = bridge.spans[bridge.active];
    const target = SPAN_TARGETS[bridge.active];
    const report = bridgeReport(bridge);
    const dots = bridge.spans.map((entry: any, index: number) => {
      const ok = entry.sealed && report.spans[index].ok;
      const state = entry.sealed ? (ok ? 'sealed' : 'broken') : 'open';
      return `<li class="mg-dot mg-dot--${state}" data-active="${index === bridge.active}">
        <span class="mg-dot__num">${index + 1}</span>
        <span class="mg-dot__label">${state === 'sealed' ? 'sealed' : state === 'broken' ? 'needs work' : 'open'}</span>
      </li>`;
    }).join('');
    return `
      <div class="mg-hud__row">
        <p class="mg-hud__span">Span <b>${bridge.active + 1}</b> of ${SPAN_COUNT}
          <span class="mg-hud__range">${fmt(target.lo)} m &rarr; ${fmt(target.hi)} m</span></p>
        <button type="button" class="mg-pill" id="mg-view-pill" aria-pressed="${usingFallback}"></button>
      </div>
      <ol class="mg-dots">${dots}</ol>
      <p class="mg-hud__goal">${report.sealed} of ${SPAN_COUNT} sealed · cross to <b class="mg-mono">(${GOAL[0]}, ${GOAL[1]})</b></p>
      ${usingFallback ? `<p class="mg-hud__fallback">${fallbackReason}</p>` : ''}
    `;
  }

  function spanStripHtml() {
    const report = bridgeReport(bridge);
    return `<div class="mg-strip" role="group" aria-label="Choose a span">${bridge.spans.map((entry: any, index: number) => {
      const ok = entry.sealed && report.spans[index].ok;
      const state = entry.sealed ? (ok ? 'sealed' : 'broken') : 'open';
      const label = `Span ${index + 1}, ${SPAN_TARGETS[index].lo} to ${SPAN_TARGETS[index].hi} metres, ${
        state === 'sealed' ? 'sealed and matching the plan' : state === 'broken' ? 'sealed but not matching the plan' : 'not sealed yet'}`;
      return `<button type="button" class="mg-chip mg-chip--${state}" data-action="select" data-value="${index}"
        aria-label="${label}" aria-current="${index === bridge.active}">
        <span class="mg-chip__num">${index + 1}</span>
        <span class="mg-chip__mark" aria-hidden="true">${state === 'sealed' ? '✓' : state === 'broken' ? '!' : '·'}</span>
      </button>`;
    }).join('')}</div>`;
  }

  function workbenchHtml() {
    const span = bridge.spans[bridge.active];
    const target = SPAN_TARGETS[bridge.active];
    const isArch = span.shape === 'arch';
    const archHelp = target.shape === 'arch'
      ? 'This span hangs: the plan marks an apex above the gap.'
      : 'This span is straight: the plan marks a line between the piers.';
    const apexButtons = isArch ? `
      <div class="mg-field">
        <span class="mg-label" id="mg-apex-label">Apex marked by the survey</span>
        <div class="mg-seg" role="group" aria-labelledby="mg-apex-label">
          ${APEX_OFFSETS.map((offset) => {
            const candidate = apexCandidate(target, offset);
            return `<button type="button" class="mg-opt" data-action="apex" data-value="${offset}"
              aria-pressed="${span.apexOffset === offset}"
              aria-label="Apex at x = ${fmt(candidate.h)}, height ${fmt(candidate.k)} metres">
              <b>${fmt(candidate.h)} m</b><span aria-hidden="true">↑ ${fmt(candidate.k)} m</span>
            </button>`;
          }).join('')}
        </div>
      </div>` : '';

    return `
      ${spanStripHtml()}
      <div class="mg-card">
        <div class="mg-card__head">
          <p class="mg-eyebrow">Span ${bridge.active + 1} · piers at ${fmt(target.lo)} m and ${fmt(target.hi)} m</p>
          <h3 class="mg-card__title">${isArch ? 'A hanging arch' : 'A straight span'}
            <span class="mg-card__ports">${fmt(target.portLeft)} m &rarr; ${fmt(target.portRight)} m</span></h3>
          <p class="mg-spec" id="mg-spec">${archHelp} The plan marks heights at both piers, and the apex of this arch.</p>
        </div>

        <div class="mg-controls">
          <div class="mg-field">
            <span class="mg-label" id="mg-shape-label">Shape</span>
            <div class="mg-seg" role="group" aria-labelledby="mg-shape-label">
              <button type="button" class="mg-opt" data-action="shape" data-value="line"
                aria-pressed="${!isArch}">Straight span</button>
              <button type="button" class="mg-opt" data-action="shape" data-value="arch"
                aria-pressed="${isArch}">Hanging arch</button>
            </div>
          </div>

          <div class="mg-field">
            <span class="mg-label" id="mg-reach-label">Reach across the gap</span>
            <div class="mg-seg" role="group" aria-labelledby="mg-reach-label">
              ${WIDTHS.map((width) => `<button type="button" class="mg-opt" data-action="width" data-value="${width}"
                aria-pressed="${span.width === width}">${width} m</button>`).join('')}
            </div>
          </div>

          ${apexButtons}

          ${isArch
            ? `<div class="mg-field">
                <label class="mg-label" for="mg-curve">Curvature <span class="mg-mono">a</span></label>
                <div class="mg-slider">
                  <input type="range" id="mg-curve" min="${CURVE_MIN}" max="${CURVE_MAX}" step="${CURVE_STEP}"
                    value="${span.curve}" aria-describedby="mg-curve-help">
                  <output class="mg-out" id="mg-curve-out" for="mg-curve">${fmt(span.curve)}</output>
                </div>
                <p class="mg-help" id="mg-curve-help">Negative values hang the arch downwards. Arrow keys change it by ${CURVE_STEP}.</p>
              </div>`
            : `<div class="mg-field">
                <label class="mg-label" for="mg-slope">Slope <span class="mg-mono">m</span></label>
                <div class="mg-slider">
                  <input type="range" id="mg-slope" min="${SLOPE_MIN}" max="${SLOPE_MAX}" step="${SLOPE_STEP}"
                    value="${span.slope}" aria-describedby="mg-slope-help">
                  <output class="mg-out" id="mg-slope-out" for="mg-slope">${fmt(span.slope)}</output>
                </div>
                <p class="mg-help" id="mg-slope-help">The span always starts on the left pier, so the slope alone decides where it lands.</p>
              </div>`}
        </div>

        <div class="mg-readout">
          <p class="mg-eqn" id="mg-eqn"></p>
          <p class="mg-domain" id="mg-domain"></p>
          <ul class="mg-checks" id="mg-checks"></ul>
        </div>

        <div class="mg-actions">
          <button type="button" class="mg-btn mg-btn--primary" data-action="seal" id="mg-seal">Seal this span</button>
          <button type="button" class="mg-btn mg-btn--ghost" data-action="next" id="mg-next">Next span &rarr;</button>
        </div>
        <p class="mg-help mg-seal-hint" id="mg-seal-hint"></p>

        <details class="mg-work">
          <summary>Show the working for this span</summary>
          <div class="mg-work__body">
            <p class="mg-work__eq">${target.equation} <span class="mg-work__domain">on ${target.domain}</span></p>
            <ol>${(target.work as string[]).map((line) => `<li>${line}</li>`).join('')}</ol>
            <p class="mg-help">Range: ${target.range}. This is the working printed on Task Sheet 2.</p>
          </div>
        </details>
      </div>
    `;
  }

  function certificateHtml() {
    const report = bridgeReport(bridge);
    const rows = routeFunctions.map((fn: any) => `
      <tr>
        <td class="mg-cert__id">f${fn.id}</td>
        <td class="mg-cert__eq">${fn.equation}</td>
        <td>${fn.domain}</td>
        <td>${fn.range}</td>
      </tr>`).join('');
    const joins = PIERS.slice(1, -1).map((pier, index) => {
      const left = SPAN_TARGETS[index];
      const right = SPAN_TARGETS[index + 1];
      return `<li>At <b>x = ${fmt(pier.x)}</b>, f${index + 1} gives <b>${fmt(left.portRight)} m</b> and f${index + 2} gives <b>${fmt(right.portLeft)} m</b> — the deck meets.</li>`;
    }).join('');
    return `
      <div class="mg-cert">
        <p class="mg-eyebrow">Task Sheet 2 · complete</p>
        <h3 class="mg-cert__title" tabindex="-1" id="mg-cert-title">The procession crossed.</h3>
        <p>Six spans, one continuous path from <b class="mg-mono">(0, 0)</b> to <b class="mg-mono">(24, 2)</b>.
          Every shared pier has the same height on both sides, so there is no step and no gap.</p>
        <table class="mg-cert__table">
          <caption class="mg-sr">The six functions with their domains and ranges</caption>
          <thead><tr><th scope="col">Span</th><th scope="col">Function</th><th scope="col">Domain</th><th scope="col">Range</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <h4 class="mg-cert__sub">The joins</h4>
        <ul class="mg-cert__joins">${joins}</ul>
        <div class="mg-cert__graph">${routeGraphSVG({ width: 780, height: 320, label: 'Graph of the six connected functions from x = 0 to x = 24' })}</div>
        <details class="mg-work">
          <summary>Every derivation, as printed on the sheet</summary>
          <ol class="mg-cert__work">
            ${routeFunctions.map((fn: any) => `<li><b>${fn.equation}</b> on ${fn.domain}
              <ul>${fn.work.map((line: string) => `<li>${line}</li>`).join('')}</ul></li>`).join('')}
          </ol>
        </details>
        <div class="mg-actions">
          <button type="button" class="mg-btn mg-btn--primary" data-action="cross">Cross again</button>
          <button type="button" class="mg-btn mg-btn--ghost" data-action="inspect">Inspect the spans</button>
        </div>
        <p class="mg-help">${report.sealed} of ${SPAN_COUNT} spans sealed · ${bridge.crossings} crossing${bridge.crossings === 1 ? '' : 's'} attempted.</p>
      </div>
    `;
  }

  function renderPanel(rebuild = true) {
    if (rebuild) {
      panelBody.innerHTML = showingCertificate ? certificateHtml() : workbenchHtml();
    }
    syncPanel();
  }

  function syncPanel() {
    const span = bridge.spans[bridge.active];
    const target = SPAN_TARGETS[bridge.active];
    const check = checkSpan(span);
    const curve = buildSpan(span);
    const equation = document.getElementById('mg-eqn');
    if (!equation) return;

    equation.textContent = `f${target.id}: ${curve.equation}`;
    const domain = document.getElementById('mg-domain');
    if (domain) domain.textContent = `on ${curve.domain}`;

    const checks = document.getElementById('mg-checks');
    if (checks) {
      // Met marks stay one line; only the marks still open explain themselves,
      // which keeps the workbench inside a 768 px laptop screen.
      checks.innerHTML = check.checks.map((entry: any) => `
        <li class="mg-check ${entry.ok ? 'is-ok' : 'is-todo'}">
          <span class="mg-check__mark" aria-hidden="true">${entry.ok ? '✓' : '·'}</span>
          <span class="mg-check__label">${entry.label}</span>
          <span class="mg-sr">${entry.ok ? 'met' : 'not met'}</span>
          ${entry.ok ? '' : `<span class="mg-check__detail">${entry.detail}</span>`}
        </li>`).join('');
    }

    const slopeOut = document.getElementById('mg-slope-out') as HTMLOutputElement | null;
    if (slopeOut) slopeOut.textContent = fmt(span.slope);
    const curveOut = document.getElementById('mg-curve-out') as HTMLOutputElement | null;
    if (curveOut) curveOut.textContent = fmt(span.curve);

    const seal = document.getElementById('mg-seal') as HTMLButtonElement | null;
    const hint = document.getElementById('mg-seal-hint');
    if (seal) {
      const open = check.checks.filter((entry: any) => !entry.ok).length;
      seal.disabled = !check.ok;
      seal.textContent = span.sealed ? 'Reopen this span' : 'Seal this span';
      if (span.sealed) seal.disabled = false;
      if (hint) {
        hint.textContent = span.sealed
          ? 'This span is sealed. Reopen it to change its numbers.'
          : check.ok
            ? 'All the plan\u2019s marks are met. Seal it.'
            : `${open} mark${open === 1 ? '' : 's'} still open. The deck is drawn as a ghost until you seal it.`;
      }
    }

    document.querySelectorAll<HTMLElement>('[data-action="shape"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === span.shape));
    });
    document.querySelectorAll<HTMLElement>('[data-action="width"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.value) === span.width));
    });
    document.querySelectorAll<HTMLElement>('[data-action="apex"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.value) === span.apexOffset));
    });

    canvas.setAttribute('aria-label', `Night valley with six piers. Span ${bridge.active + 1} is ${
      span.sealed ? 'sealed' : 'not sealed'}; its deck currently runs from ${fmt(curve.at(curve.lo))} metres at x = ${fmt(curve.lo)} to ${fmt(curve.at(curve.hi))} metres at x = ${fmt(curve.hi)}.`);
  }

  function render(rebuild = true, focusSelector?: string) {
    hud.innerHTML = hudHtml();
    updateViewPill();
    renderPanel(rebuild);
    view?.update(bridge, bridge.active);
    syncToolbar();
    if (focusSelector) {
      panelBody.querySelector<HTMLElement>(focusSelector)?.focus();
    }
  }

  function syncToolbar() {
    planButton.setAttribute('aria-pressed', String(settings.plan));
    motionButton.setAttribute('aria-pressed', String(settings.motion));
    motionButton.textContent = settings.motion ? 'Full motion' : 'Reduced motion';
    soundButton.setAttribute('aria-pressed', String(settings.sound));
    soundButton.textContent = settings.sound ? 'Sound' : 'Muted';
    crossButton.disabled = walking;
  }

  function announce(message: string) {
    live.textContent = '';
    window.setTimeout(() => { live.textContent = message; }, 30);
  }

  // --------------------------------------------------------------- editing
  function selectSpan(index: number, focusTarget: 'chip' | 'workbench' = 'chip') {
    if (walking) return;
    bridge.active = clamp(index, 0, SPAN_COUNT - 1);
    showingCertificate = false;
    view?.focus(bridge.active);
    render(true, focusTarget === 'chip'
      ? `[data-action="select"][data-value="${bridge.active}"]`
      : '[data-action="shape"]');
    save();
    const target = SPAN_TARGETS[bridge.active];
    announce(`Span ${bridge.active + 1}, piers at ${fmt(target.lo)} and ${fmt(target.hi)} metres. ${target.shape === 'line' ? 'The plan draws a straight line here.' : 'The plan draws a hanging arch here.'}`);
  }

  function setShape(shape: 'line' | 'arch') {
    const span = bridge.spans[bridge.active];
    if (span.shape === shape) return;
    span.shape = shape;
    span.sealed = false;
    showingCertificate = false;
    sound.nudge();
    render(true);
    save();
    announce(`${shape === 'line' ? 'Straight span' : 'Hanging arch'} chosen for span ${bridge.active + 1}. It is no longer sealed.`);
  }

  function setWidth(width: number) {
    const span = bridge.spans[bridge.active];
    if (span.width === width) return;
    span.width = width;
    span.sealed = false;
    sound.nudge();
    render(true);
    save();
    const gap = Math.abs(SPAN_TARGETS[bridge.active].width - width);
    announce(width === SPAN_TARGETS[bridge.active].width
      ? `Span ${bridge.active + 1} reaches the next pier.`
      : `Span ${bridge.active + 1} now covers ${width} metres, leaving ${fmt(gap)} metres of the gap open.`);
  }

  function setSlope(value: number) {
    const span = bridge.spans[bridge.active];
    span.slope = roundTo(clamp(value, SLOPE_MIN, SLOPE_MAX), SLOPE_STEP);
    afterParameterChange(`Slope ${fmt(span.slope)}.`);
  }

  function setCurve(value: number) {
    const span = bridge.spans[bridge.active];
    span.curve = roundTo(clamp(value, CURVE_MIN, CURVE_MAX), CURVE_STEP);
    afterParameterChange(`Curvature ${fmt(span.curve)}.`);
  }

  function setApex(offset: number) {
    const span = bridge.spans[bridge.active];
    if (span.apexOffset === offset) return;
    span.apexOffset = offset;
    const candidate = apexCandidate(SPAN_TARGETS[bridge.active], offset);
    afterParameterChange(`Apex moved to x = ${fmt(candidate.h)}, ${fmt(candidate.k)} metres.`, true);
  }

  function afterParameterChange(message: string, structural = false) {
    const index = bridge.active;
    const before = lastValidity[index];
    const now = checkSpan(bridge.spans[index]).ok;
    if (structural) render(true);
    else syncPanel();
    view?.update(bridge, bridge.active);
    syncHud();
    if (now !== before) {
      lastValidity[index] = now;
      announce(now
        ? `Span ${index + 1} now meets every mark on the plan. Seal it when you are ready.`
        : `Span ${index + 1} no longer meets the plan. ${checkSpan(bridge.spans[index]).message}`);
      if (now) sound.seal();
    } else if (!now) {
      announce(message);
    }
    save();
  }

  function syncHud() {
    hud.innerHTML = hudHtml();
    updateViewPill();
    const strip = panelBody.querySelector('.mg-strip');
    if (strip) strip.outerHTML = spanStripHtml();
  }

  function sealSpan() {
    const span = bridge.spans[bridge.active];
    if (span.sealed) {
      span.sealed = false;
      lastValidity[span.index] = checkSpan(span).ok;
      sound.nudge();
      render(true, '#mg-seal');
      save();
      announce(`Span ${span.index + 1} reopened. The deck is a ghost again.`);
      return;
    }
    const check = checkSpan(span);
    if (!check.ok) {
      announce(check.message);
      panelBody.querySelector<HTMLElement>('#mg-seal')?.focus();
      return;
    }
    span.sealed = true;
    lastValidity[span.index] = true;
    sound.seal();
    const report = bridgeReport(bridge);
    const next = bridge.spans.findIndex((entry: any) => !entry.sealed);
    if (report.solved) {
      render(true);
      save();
      announce('All six spans are sealed and every pier meets. Test the crossing when you are ready.');
      crossButton.focus();
      return;
    }
    if (next >= 0) {
      bridge.active = next;
      view?.focus(next);
    }
    render(true, '#mg-seal');
    save();
    announce(`Span ${span.index + 1} sealed.${next >= 0 ? ` Now span ${next + 1}.` : ''}`);
  }

  // -------------------------------------------------------------- crossing
  function openIntro(focus = true) {
    intro.hidden = false;
    if (focus) (document.getElementById('mg-begin') as HTMLButtonElement | null)?.focus();
  }

  function closeIntro() {
    intro.hidden = true;
    const slider = panelBody.querySelector<HTMLElement>('#mg-slope, #mg-curve, [data-action="shape"]');
    slider?.focus();
  }

  function testCrossing() {
    if (walking) return;
    const result = crossBridge(bridge);
    bridge.attempts = (bridge.attempts || 0) + 1;
    failedSpan = result.ok ? null : result.spanIndex;
    showingCertificate = false;
    render(true);
    crossing.hidden = false;
    crossingAgain.hidden = true;
    crossingStop.hidden = false;
    crossingStop.textContent = 'Stop';
    crossingDetail.textContent = '';

    if (!result.path.length) {
      crossingStatus.textContent = `They cannot step on: ${result.reason}`;
      crossingStop.hidden = true;
      crossingAgain.hidden = false;
      crossingAgain.focus();
      crossingAgain.textContent = 'Back to the workbench';
      announce(result.reason);
      save();
      return;
    }

    crossingStatus.textContent = result.ok
      ? 'The procession is crossing…'
      : 'The deck is not finished — they will walk as far as it goes.';
    crossingStop.focus();
    walking = true;
    syncToolbar();
    view?.walk(result.path, result.ok, (ok: boolean) => {
      walking = false;
      syncToolbar();
      if (ok) {
        bridge.won = true;
        bridge.crossings = (bridge.crossings || 0) + 1;
        showingCertificate = true;
        crossingStatus.textContent = 'They crossed.';
        crossingDetail.textContent = 'Every pier meets, and the far pier is reached at exactly 2 m.';
        crossingStop.hidden = true;
        crossingAgain.hidden = false;
        crossingAgain.textContent = 'Close';
        crossingAgain.focus();
        sound.win();
        render(true);
        announce('The procession crossed from 0, 0 to 24, 2. Task Sheet 2 is complete.');
      } else {
        sound.fall();
        crossingStatus.textContent = result.stopX === null ? 'The procession stopped.' : `They stopped at x = ${fmt(result.stopX)}.`;
        crossingDetail.textContent = result.reason;
        crossingStop.hidden = true;
        crossingAgain.hidden = false;
        crossingAgain.textContent = 'Try again';
        crossingAgain.focus();
        announce(`${crossingStatus.textContent} ${result.reason}`);
      }
      save();
    });
  }

  function stopCrossing() {
    view?.clearWalk();
    walking = false;
    syncToolbar();
    crossing.hidden = true;
    crossButton.focus();
  }

  // ------------------------------------------------------------- listeners
  panelBody.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!button || walking) return;
    const action = button.dataset.action;
    const value = button.dataset.value;
    switch (action) {
      case 'select': selectSpan(Number(value)); break;
      case 'shape': setShape(value as 'line' | 'arch'); break;
      case 'width': setWidth(Number(value)); break;
      case 'apex': setApex(Number(value)); break;
      case 'seal': sealSpan(); break;
      case 'next': selectSpan((bridge.active + 1) % SPAN_COUNT); break;
      case 'cross': testCrossing(); break;
      case 'inspect': showingCertificate = false; render(true); announce('Editing the spans. The bridge is complete; change anything and test again.'); break;
      default: break;
    }
  });

  panelBody.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.id === 'mg-slope') setSlope(Number(input.value));
    if (input.id === 'mg-curve') setCurve(Number(input.value));
  });

  panelBody.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.id === 'mg-slope' || input.id === 'mg-curve') save();
  });

  crossButton.addEventListener('click', testCrossing);
  storyButton.addEventListener('click', () => openIntro());
  document.getElementById('mg-begin')?.addEventListener('click', closeIntro);
  crossingStop.addEventListener('click', stopCrossing);
  crossingAgain.addEventListener('click', () => {
    crossing.hidden = true;
    if (showingCertificate) {
      panelBody.querySelector<HTMLElement>('#mg-cert-title')?.focus();
      return;
    }
    const unsealed = bridge.spans.findIndex((span: any) => !span.sealed);
    const culprit = unsealed >= 0 ? unsealed : failedSpan;
    if (culprit !== null && culprit >= 0) {
      selectSpan(culprit, 'workbench');
    } else {
      crossButton.focus();
    }
  });

  planButton.addEventListener('click', () => {
    settings.plan = !settings.plan;
    planButton.setAttribute('aria-pressed', String(settings.plan));
    view?.setPlanOverlay(settings.plan);
    save();
    announce(settings.plan ? 'Plan line shown.' : 'Plan line hidden.');
  });

  motionButton.addEventListener('click', () => {
    settings.motion = !settings.motion;
    view?.setReducedMotion(!settings.motion);
    syncToolbar();
    save();
    announce(settings.motion ? 'Full motion.' : 'Reduced motion: the camera cuts instead of gliding, and petals stop drifting.');
  });

  soundButton.addEventListener('click', () => {
    settings.sound = !settings.sound;
    if (settings.sound) sound.nudge();
    syncToolbar();
    save();
    announce(settings.sound ? 'Sound on.' : 'Sound off.');
  });

  replayButton.addEventListener('click', () => {
    if (walking) stopCrossing();
    bridge.spans = createBridge().spans;
    bridge.active = 0;
    bridge.won = false;
    bridge.attempts = 0;
    bridge.crossings = 0;
    showingCertificate = false;
    failedSpan = null;
    lastValidity = [];
    view?.clearWalk();
    view?.focus(0);
    render(true);
    save();
    sound.nudge();
    announce('A fresh bridge. All six spans are open again.');
    panelBody.querySelector<HTMLElement>('[data-action="shape"]')?.focus();
  });

  hud.addEventListener('click', (event) => {
    const pill = (event.target as HTMLElement).closest<HTMLElement>('#mg-view-pill');
    if (!pill) return;
    settings.view = usingFallback ? '3d' : '2d';
    mountView();
    render(true);
    save();
    announce(usingFallback ? 'Showing the 2D fallback view.' : 'Back to the 3D bridge.');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !intro.hidden) {
      closeIntro();
    }
  });

  // ------------------------------------------------------------------ boot
  intro.hidden = !!savedBridge;
  render(true);
  mountView();
  lastValidity = bridge.spans.map((span: any) => checkSpan(span).ok);
  if (usingFallback) {
    announce(`The 3D bridge could not start. ${fallbackReason} You can still build and cross.`);
  }
  window.addEventListener('pagehide', save);
}
