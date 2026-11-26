/**
 * Lightweight deterministic pub/sub event bus for Night of Memories systems.
 * Keeps simulation state, 3D scene controllers, audio, and UI decoupled and
 * cleanly disposable across mode switches.
 */
export function createEventBus() {
  /** @type {Map<string, Set<(payload: any) => void>>} */
  const listeners = new Map();

  function on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    set.add(handler);
    return () => off(event, handler);
  }

  function once(event, handler) {
    const stop = on(event, payload => {
      stop();
      handler(payload);
    });
    return stop;
  }

  function off(event, handler) {
    const set = listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) listeners.delete(event);
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return 0;
    let count = 0;
    for (const handler of [...set]) {
      handler(payload);
      count++;
    }
    return count;
  }

  function clear() {
    listeners.clear();
  }

  function listenerCount(event) {
    if (event) return listeners.get(event)?.size ?? 0;
    let total = 0;
    for (const set of listeners.values()) total += set.size;
    return total;
  }

  return { on, once, off, emit, clear, listenerCount };
}
