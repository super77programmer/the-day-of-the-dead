// Shared input lifecycle helpers for the game modes (pure: no DOM globals required).
// They keep held-control state honest across blur/tab switches and stop game keys
// from swallowing Space/Enter on focused native controls (buttons, links, fields).

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']);
const ACTIVATABLE_TAGS = new Set(['BUTTON', 'A', 'SUMMARY']);
const TEXT_ENTRY_TAGS = new Set(['TEXTAREA', 'SELECT']);
const NON_TEXT_INPUT_TYPES = new Set(['button', 'checkbox', 'radio', 'submit', 'reset', 'range', 'color', 'file']);

function tagOf(target) {
  return String(target?.tagName ?? '').toUpperCase();
}

/** True when a focused element already uses Space/Enter (button, link, summary, checkbox...). */
export function isActivatableTarget(target) {
  const tag = tagOf(target);
  if (ACTIVATABLE_TAGS.has(tag)) return true;
  return tag === 'INPUT' && NON_TEXT_INPUT_TYPES.has(String(target.type ?? '').toLowerCase());
}

/** True when a focused element needs arrow keys for its own editing or selection. */
export function isTextEntryTarget(target) {
  const tag = tagOf(target);
  if (TEXT_ENTRY_TAGS.has(tag)) return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUT_TYPES.has(String(target.type ?? '').toLowerCase());
  return !!target?.isContentEditable;
}

/**
 * Whether a game should preventDefault a key press. Arrows and Space drive the game and block
 * page scroll. Two cases stay native: text entry (typing and caret movement), and Space or Enter
 * on a focused button while a dialog is open (so the dialog's own buttons still work). With no
 * dialog open, Space always drives, even when a HUD button such as Pause or Mute kept focus.
 */
export function shouldPreventGameKey(key, target, { dialogOpen = false } = {}) {
  if (!GAME_KEYS.has(key)) return false;
  if (isTextEntryTarget(target)) return false;
  if (key === ' ' && dialogOpen && isActivatableTarget(target)) return false;
  return true;
}

/** Map a keyboard key to a driving control name (shared by the maths rally and racing games). */
export function controlForKey(key) {
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
  if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
  if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'gas';
  if (key === 'ArrowDown' || key === 's' || key === 'S') return 'brake';
  return null;
}

/**
 * Stable id for the physical key source behind a control. Keydown and keyup must
 * address the very same source id, otherwise the held-control tracker keeps the
 * control active after the key is released (the car drives on without a key down).
 */
export function keySourceId(key) {
  return `key:${String(key).toLowerCase()}`;
}

/**
 * Held-input tracker. Each physical source (a key, a pointer button) registers its id
 * against a control; a control is active while any source for it is held. Releasing
 * one source never releases another that still holds the same control.
 */
export function createHeldInputs() {
  const held = new Map();
  return {
    set(id, control, on) {
      if (on && control) held.set(id, control);
      else held.delete(id);
    },
    active(control) {
      for (const value of held.values()) if (value === control) return true;
      return false;
    },
    releaseAll() {
      held.clear();
    },
    get size() {
      return held.size;
    },
  };
}

/** Steering from the held left/right controls: -1, 0 or 1 (both held cancels out). */
export function steerFromHeld(inputs) {
  const left = inputs.active('left');
  const right = inputs.active('right');
  if (left === right) return 0;
  return right ? 1 : -1;
}

/**
 * Whether a hidden tab should auto-pause the drive. Only a live, unpaused drive with no
 * dialog open is paused; a deliberate pause or an open dialog is left exactly as it is.
 */
export function shouldAutoPauseOnHide({ started, paused, dialogOpen }) {
  return !!started && !paused && !dialogOpen;
}
