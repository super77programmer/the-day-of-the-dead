/**
 * Calle Taxi · the entry hook
 * ===========================
 *
 * The mode chooser and every other piece of entry flow live in `src/main.ts`, which the
 * taxi lane must not edit. So the taxi mode ships its own card and its own opener here,
 * and asks for nothing else.
 *
 * To wire Calle Taxi into the chooser, the integrator does three small things:
 *
 *   1. import the hook:
 *        import {TAXI_ENTRY, taxiCardHtml, isTaxiRequest, openCalleTaxi} from './taxi/entry-hook.mjs';
 *   2. render the card next to the three existing ones, inside `.mode-list`:
 *        ${taxiCardHtml()}
 *   3. route the click, in the same place `academic-tour` / `free-roam` / `data-files`
 *      are routed, and honour a deep link on boot:
 *        if (mode === TAXI_ENTRY.id) openCalleTaxi({world, announce});
 *        // and in the boot branch: `else if (isTaxiRequest(location.search)) openCalleTaxi({world});`
 *
 * Everything is optional and additive: the page also stands alone at `/taxi.html`, and
 * `?mode=calle-taxi` is only read here, never written into main.ts.
 *
 * No DOM is touched at import time, so `tests/taxi-core.test.mjs` can read this module
 * in jsdom, or in bare node, without a page.
 */

/** The one description of the taxi entry: card, deep link and page path all come from here. */
export const TAXI_ENTRY = Object.freeze({
  id: 'calle-taxi',
  num: '4',
  label: 'Calle Taxi',
  desc: 'Drive the marigold cab · pick up at the kerb stands, cross the six-span avenue, earn petals before the candle is out',
  path: '/taxi.html',
  deepLink: 'mode=calle-taxi',
  title: 'Calle Taxi — a Día de Muertos driving shift',
  ariaLabel: 'Open Calle Taxi, the town driving mode',
});

/** Message the taxi page posts to its host when a shift ends. */
export const TAXI_SHIFT_MESSAGE = 'calle-taxi-shift';

/** True when the visitor asked for the taxi mode with a URL, e.g. `/?mode=calle-taxi`. */
export function isTaxiRequest(search) {
  return typeof search === 'string' && search.includes(TAXI_ENTRY.deepLink);
}

/**
 * The iframe address. `embed=1` switches the taxi page to the compact above-the-fold
 * layout for 1366 × 768 and 1920 × 1080, and a `quality` choice is carried through so
 * the local run scripts do not have to know about this mode in particular.
 */
export function taxiSrc({embed = true, search = '', extra = ''} = {}) {
  const params = new URLSearchParams();
  if (embed) params.set('embed', '1');
  try {
    const quality = new URLSearchParams(search).get('quality');
    if (quality) params.set('quality', quality);
    const seed = new URLSearchParams(search).get('seed');
    if (seed) params.set('seed', seed);
  } catch { /* a host without URLSearchParams keeps the plain address */ }
  const query = params.toString();
  return `${TAXI_ENTRY.path}${query ? `?${query}` : ''}${extra}`;
}

/**
 * The chooser card, in the chooser's own shape (`mode-btn`, `mode-num`, `mode-desc`),
 * so it inherits the styling of the three cards beside it instead of adding any.
 */
export function taxiCardHtml(entry = TAXI_ENTRY) {
  return `<button type="button" data-mode="${entry.id}" class="mode-btn">
    <span class="mode-num">${entry.num}</span><div><strong>${entry.label}</strong><p class="mode-desc">${entry.desc}</p></div>
  </button>`;
}

/**
 * Append the card to any container and wire it. Returns the button, so a host page can
 * remove it again. `onOpen` is called with the entry; without one the card simply walks
 * the browser to the page.
 */
export function mountTaxiCard(root, {entry = TAXI_ENTRY, onOpen} = {}) {
  if (!root) return null;
  const holder = document.createElement('div');
  holder.innerHTML = taxiCardHtml(entry);
  const card = holder.firstElementChild;
  if (!card) return null;
  card.dataset.taxiCard = entry.id;
  card.setAttribute('title', entry.ariaLabel);
  card.addEventListener('click', () => {
    if (typeof onOpen === 'function') { onOpen(entry); return; }
    window.location.assign(taxiSrc({embed: false}));
  });
  root.append(card);
  return card;
}

/**
 * A shift-result listener: the taxi page posts `TAXI_SHIFT_MESSAGE` to its parent when
 * the candle goes out, so a host can mark a stop complete or log a score. Returns an
 * unsubscribe function; origin-checking mirrors what the rally modal already does.
 */
export function onTaxiShift(handler, {origin = window.location.origin} = {}) {
  if (typeof handler !== 'function' || typeof window === 'undefined') return () => {};
  const listen = event => {
    if (origin && event.origin !== origin) return;
    const data = event.data;
    if (!data || data.type !== TAXI_SHIFT_MESSAGE) return;
    handler(data);
  };
  window.addEventListener('message', listen);
  return () => window.removeEventListener('message', listen);
}

/**
 * Open the taxi mode over the top of a running world. `world` may expose
 * `setPaused(boolean)` — the same contract the maths rally modal uses — so the town
 * stops rendering while the cab is driving. Returns `{close, frame, dialog}`.
 */
export function openCalleTaxi({world, onShift, onClose, entry = TAXI_ENTRY, search = ''} = {}) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', entry.title);
  dialog.className = 'ct-host-modal';
  dialog.innerHTML = `<div class="ct-host-shell">
    <iframe title="${entry.title}" src="${taxiSrc({embed: true, search})}" allowfullscreen></iframe>
    <p class="ct-host-note">Drive every kerb stand you like — the meter keeps its own score. ${entry.label}</p>
    <div class="ct-host-actions"><button type="button" class="ct-host-close" aria-label="Close ${entry.label}">&#10005; Close</button></div>
  </div>`;
  document.body.append(dialog);
  const frame = dialog.querySelector('iframe');
  const previousPause = world?.paused === true;
  world?.setPaused?.(true);
  const unsubscribe = typeof onShift === 'function' ? onTaxiShift(onShift) : () => {};
  const close = () => {
    unsubscribe();
    dialog.removeEventListener('close', close);
    if (dialog.open) dialog.close();
    dialog.remove();
    world?.setPaused?.(previousPause);
    if (typeof onClose === 'function') onClose();
  };
  dialog.querySelector('.ct-host-close')?.addEventListener('click', close);
  dialog.addEventListener('cancel', close);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  return {close, frame, dialog};
}

/** Styles the host modal needs. One call, one injection, no stylesheet on the page. */
export function injectTaxiModalStyles(documentRef = typeof document === 'undefined' ? null : document) {
  if (!documentRef || documentRef.getElementById('calle-taxi-modal-style')) return;
  const style = documentRef.createElement('style');
  style.id = 'calle-taxi-modal-style';
  style.textContent = `dialog.ct-host-modal{width:min(1500px,96vw);height:min(88vh,1040px);padding:0;border:1px solid #6b4a63;border-radius:16px;background:#120d1c;color:#fff4df}
dialog.ct-host-modal::backdrop{background:#08050cd0;backdrop-filter:blur(3px)}
dialog.ct-host-modal .ct-host-shell{display:grid;grid-template-rows:minmax(0,1fr) auto auto;height:100%;gap:6px;padding:8px}
dialog.ct-host-modal iframe{width:100%;height:100%;border:0;display:block;border-radius:11px;background:#100c17}
dialog.ct-host-modal .ct-host-note{margin:0;font-size:12px;color:#c9b6a0}
dialog.ct-host-modal .ct-host-actions{display:flex;justify-content:flex-end}
dialog.ct-host-modal .ct-host-close{border:1px solid #6b4a63;border-radius:9px;background:#241a2b;color:#ffe1a6;padding:7px 13px;font:600 12px/1 inherit;cursor:pointer}`;
  documentRef.head.append(style);
}

export default TAXI_ENTRY;
