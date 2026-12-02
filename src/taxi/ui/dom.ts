/**
 * Small DOM helpers shared by the taxi HUD widgets.
 *
 * Every widget builds its own subtree from the document it is handed, so the HUD can be
 * mounted into any shell (the world page, a preview page, a jsdom test) without reaching for
 * a global `document`. Text is written through `setText`, which skips unchanged values: the
 * fare meter and the radio both refresh many times a second on a school PC, and rewriting an
 * identical string is the cheapest avoidable layout work there is.
 */

/** Create an element with an optional class name and text. */
export function makeElement<T extends HTMLElement = HTMLElement>(
  doc: Document,
  tag: string,
  className?: string,
  text?: string,
): T {
  const node = doc.createElement(tag) as T;
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Write text only when it actually changed. Returns true when the DOM was touched, so
 * callers can keep expensive follow-up work (layout reads, canvas repaints) out of the
 * steady state.
 */
export function setText(node: { textContent: string | null } | null, value: string): boolean {
  if (!node || node.textContent === value) return false;
  node.textContent = value;
  return true;
}

/** Set an attribute only when it changed. */
export function setAttribute(node: Element | null, name: string, value: string): boolean {
  if (!node || node.getAttribute(name) === value) return false;
  node.setAttribute(name, value);
  return true;
}

/** Toggle a class only when its state changed. */
export function setClass(node: Element | null, name: string, on: boolean): boolean {
  if (!node) return false;
  if (node.classList.contains(name) === on) return false;
  node.classList.toggle(name, on);
  return true;
}

/** Remove every child of a node. */
export function clearChildren(node: Element | null): void {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** Escape a string for safe insertion into an HTML template. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Read a value from localStorage without ever throwing (private mode, full quota). */
export function readStored(storage: Storage | null | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Write a value to localStorage without ever throwing. */
export function writeStored(storage: Storage | null | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    /* private mode: the choice simply is not remembered */
  }
}

/** True when the visitor asked the system for less motion. */
export function prefersReducedMotion(doc: Document): boolean {
  try {
    const view = doc.defaultView;
    if (view && typeof view.matchMedia === 'function') {
      return view.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch {
    /* fall through to the default */
  }
  return false;
}
