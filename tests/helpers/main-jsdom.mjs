// Boots the real src/main.ts under jsdom, for mode-controller tests.
// Each test file runs in its own process, so each file boots once with its own URL.
// Only browser APIs that jsdom lacks are stubbed; the app code is unchanged.
import {JSDOM} from 'jsdom';
import {sourceURL} from './source-loader.mjs';

const GLOBALS = [
  'document', 'location', 'localStorage', 'sessionStorage', 'HTMLElement', 'HTMLIFrameElement',
  'HTMLButtonElement', 'HTMLInputElement', 'Element', 'Node', 'MouseEvent', 'KeyboardEvent',
  'PointerEvent', 'getComputedStyle', 'matchMedia', 'requestAnimationFrame', 'cancelAnimationFrame',
  'MutationObserver', 'DOMParser', 'HTMLDialogElement', 'HTMLCanvasElement', 'Image', 'getSelection',
  'devicePixelRatio', 'innerWidth', 'innerHeight', 'history', 'screen', 'HTMLAnchorElement',
];
// Node ships its own AbortController/Event classes, which jsdom's addEventListener rejects, so these
// are always replaced with the jsdom versions.
const FORCED = ['AbortController', 'AbortSignal', 'Event', 'EventTarget', 'DOMException', 'CustomEvent'];

let booted = null;

/** Boots main.ts once per process. `search` is the query string, e.g. '?no3d' or '?mode=data-files&no3d'. */
export async function bootMain(search = '?no3d') {
  if (booted) return booted;
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: `http://localhost/${search}`, pretendToBeVisual: true,
  });
  const w = dom.window;
  for (const n of GLOBALS) {
    if (!(n in globalThis) || n === 'document' || n === 'location') {
      Object.defineProperty(globalThis, n, {configurable: true, get: () => w[n], set() {}});
    }
  }
  for (const n of FORCED) Object.defineProperty(globalThis, n, {configurable: true, writable: true, value: w[n]});
  globalThis.window = w;
  globalThis.ResizeObserver ??= class {observe() {} unobserve() {} disconnect() {}};
  globalThis.IntersectionObserver ??= class {observe() {} unobserve() {} disconnect() {}};
  w.matchMedia ||= () => ({matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}});
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  for (const m of ['showModal', 'show']) w.HTMLDialogElement.prototype[m] ||= function () {this.setAttribute('open', '');};
  w.HTMLDialogElement.prototype.close ||= function () {this.removeAttribute('open');};

  globalThis.__APP_BUILD__ ??= 'test-build';
  const url = await sourceURL(new URL('../../src/main.ts', import.meta.url).pathname);
  await import(url);
  booted = {window: w, document: w.document, close};
  return booted;

  /** Stops jsdom's animation frames and GSAP's ScrollTrigger polling so the test process can exit. */
  async function close() {
    const {ScrollTrigger} = await import('gsap/ScrollTrigger');
    ScrollTrigger.disable(false);
    ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    w.close();
  }
}

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Visibility of an element by id: true when hidden, false when shown, null when missing. */
export function hidden(document, id) {
  const el = document.getElementById(id);
  return el ? el.hidden : null;
}

/** Snapshot of the mode-controller state visible to a student. */
export function modeState(document) {
  return {
    mode: document.body.dataset.mode ?? '',
    chooserHidden: hidden(document, 'mode-chooser'),
    dataFilesHidden: hidden(document, 'data-files'),
    worldHidden: hidden(document, 'world'),
    experienceHidden: hidden(document, 'experience'),
    menuHidden: hidden(document, 'site-menu-button'),
    announcement: document.getElementById('announcement')?.textContent ?? '',
  };
}
