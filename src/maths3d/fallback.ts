/**
 * The no-WebGL fallback: the same bridge, drawn as SVG.
 *
 * This exists only for machines where the 3D scene cannot start (WebGL
 * blocked, reduced hardware). It uses the same model and the same controls;
 * it is not the main experience and the page says so plainly.
 */
import {SPAN_TARGETS,PIERS,TOTAL_SPAN,buildSpan,checkSpan} from './path.mjs';

export interface BridgeFallback {
  kind: '2d';
  update(bridge: any, active: number): void;
  focus(index: number): void;
  resetCamera(): void;
  walk(path: number[][], ok: boolean, onDone?: (ok: boolean) => void): void;
  clearWalk(): void;
  setReducedMotion(value: boolean): void;
  setPlanOverlay(value: boolean): void;
  dispose(): void;
}

const WIDTH = 760;
const HEIGHT = 300;
const PAD = {left: 42, right: 42, top: 30, bottom: 52};
const SVG_NS = 'http://www.w3.org/2000/svg';

const sx = (x: number) => PAD.left + (x / TOTAL_SPAN) * (WIDTH - PAD.left - PAD.right);
const sy = (y: number) => HEIGHT - PAD.bottom - ((y + 2) / 8) * (HEIGHT - PAD.top - PAD.bottom);

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

export function createBridgeFallback(container: HTMLElement): BridgeFallback {
  const figure = document.createElement('figure');
  figure.className = 'bridge-fallback';
  const svg = el('svg', {
    viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
    class: 'bridge-fallback__svg',
    role: 'img',
    'aria-label': 'Plan-style view of the bridge',
  });
  const defs = el('defs');
  defs.innerHTML = `
    <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1b1428"/><stop offset="100%" stop-color="#2a1d33"/>
    </linearGradient>`;
  const sky = el('rect', {x: 0, y: 0, width: WIDTH, height: HEIGHT, fill: 'url(#fb-sky)'});
  const grid = el('g', {class: 'fb-grid'});
  for (let x = 0; x <= TOTAL_SPAN; x += 4) {
    grid.append(el('line', {x1: sx(x), y1: sy(6), x2: sx(x), y2: sy(-2), class: 'fb-gridline'}));
    const xTick = el('text', {x: sx(x), y: HEIGHT - 22, class: 'fb-tick', 'text-anchor': 'middle'});
    xTick.textContent = String(x);
    grid.append(xTick);
  }
  for (let y = 0; y <= 6; y += 2) {
    grid.append(el('line', {x1: sx(0), y1: sy(y), x2: sx(TOTAL_SPAN), y2: sy(y), class: 'fb-gridline'}));
    const label = el('text', {x: sx(0) - 8, y: sy(y) + 4, class: 'fb-tick', 'text-anchor': 'end'});
    label.textContent = String(y);
    grid.append(label);
  }
  const piers = el('g', {class: 'fb-piers'});
  const decks = el('g', {class: 'fb-decks'});
  const plan = el('g', {class: 'fb-plan'});
  const walker = el('circle', {r: 6, class: 'fb-walker', opacity: 0});
  const note = el('text', {x: WIDTH / 2, y: 22, class: 'fb-note', 'text-anchor': 'middle'});
  note.textContent = '2D fallback \u00b7 the 3D bridge needs WebGL';
  svg.append(defs, sky, grid, piers, decks, plan, walker);
  figure.append(svg, note);
  container.replaceChildren(figure);

  PIERS.forEach((pier) => {
    const top = sy(pier.y);
    const base = sy(-2);
    piers.append(el('rect', {
      x: sx(pier.x) - 5, y: top, width: 10, height: base - top,
      class: 'fb-pier', rx: 2,
    }));
    const cap = el('circle', {cx: sx(pier.x), cy: top - 8, r: 4, class: 'fb-lantern'});
    piers.append(cap);
  });

  let bridge: any = null;
  let active = 0;
  let showPlan = true;
  let reduced = false;
  let walkTimer = 0;

  function draw() {
    if (!bridge) return;
    decks.replaceChildren();
    plan.replaceChildren();
    const report = bridge.spans.map((span: any) => checkSpan(span));
    bridge.spans.forEach((span: any, index: number) => {
      const curve = buildSpan(span);
      const points: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const x = curve.lo + (curve.hi - curve.lo) * (i / 24);
        points.push(`${sx(x).toFixed(1)},${sy(curve.at(x)).toFixed(1)}`);
      }
      const poly = el('polyline', {
        points: points.join(' '),
        class: `fb-deck ${span.sealed ? (report[index].ok ? 'is-sealed' : 'is-wrong') : 'is-open'}`,
        'data-span': index,
      });
      if (index === active) poly.classList.add('is-active');
      decks.append(poly);
      if (span.sealed) {
        const marker = el('text', {x: sx(curve.lo + 0.3), y: sy(curve.at(curve.lo + 0.3)) - 8, class: 'fb-eq'});
        marker.textContent = `${index + 1}`;
        decks.append(marker);
      }
    });
    if (showPlan) {
      const target = SPAN_TARGETS[active];
      const points: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const x = target.lo + (target.hi - target.lo) * (i / 24);
        points.push(`${sx(x).toFixed(1)},${sy(target.at(x) - 0.35).toFixed(1)}`);
      }
      plan.append(el('polyline', {points: points.join(' '), class: 'fb-planline'}));
    }
    svg.setAttribute('aria-label', `Bridge plan. ${report[active].ok ? 'Span ' + (active + 1) + ' matches the survey.' : 'Span ' + (active + 1) + ' does not match the survey yet.'}`);
  }

  function update(nextBridge: any, nextActive: number) {
    bridge = nextBridge;
    active = nextActive;
    draw();
  }

  function walk(path: number[][], ok: boolean, onDone?: (ok: boolean) => void) {
    window.clearTimeout(walkTimer);
    if (!path.length) return;
    let i = 0;
    const step = () => {
      if (i >= path.length) {
        if (ok) {
          walker.classList.add('is-home');
          onDone?.(true);
        } else {
          walker.classList.add('is-falling');
          walkTimer = window.setTimeout(() => {
            walker.setAttribute('opacity', '0');
            walker.classList.remove('is-falling');
            onDone?.(false);
          }, 700);
        }
        return;
      }
      const [x, y] = path[i];
      walker.setAttribute('cx', String(sx(x)));
      walker.setAttribute('cy', String(sy(y)));
      walker.setAttribute('opacity', '1');
      i += reduced ? 6 : 2;
      walkTimer = window.setTimeout(step, reduced ? 16 : 34);
    };
    step();
  }

  function clearWalk() {
    window.clearTimeout(walkTimer);
    walker.setAttribute('opacity', '0');
    walker.classList.remove('is-falling', 'is-home');
  }

  return {
    kind: '2d',
    update,
    focus(index: number) {
      active = index;
      draw();
    },
    resetCamera() { draw(); },
    walk,
    clearWalk,
    setReducedMotion(value: boolean) { reduced = value; },
    setPlanOverlay(value: boolean) { showPlan = value; draw(); },
    dispose() { window.clearTimeout(walkTimer); figure.remove(); },
  };
}
