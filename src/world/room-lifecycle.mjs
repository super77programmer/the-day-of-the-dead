/**
 * Realm and room lifecycle for the Path of Remembrance renderer.
 *
 * Lane 02 recovery: explicit room lifecycle so inactive realms, districts and
 * effect layers receive *zero* routine per-frame updates instead of drawing
 * and simulating while unseen.
 *
 * A room registers an `update` hook plus optional `activate`/`deactivate`/
 * `dispose` hooks. Only active rooms are ticked by `updateActive`. The manager
 * owns no Three.js objects itself, so it can be exercised headless without a
 * GL context; callers own the resources and dispose them through the hooks.
 *
 * Rooms are identified by string ids. Activating an already-active room (or
 * deactivating an already-inactive one) is a no-op.
 */
export function createRoomLifecycle() {
  const rooms = new Map();
  let disposalCount = 0;

  return {
    /** Register a room. `update(now, dt)` runs only while the room is active. */
    register(id, { update, activate, deactivate, dispose } = {}) {
      if (rooms.has(id)) {
        throw new Error(`room-lifecycle: room already registered: ${id}`);
      }
      let updateCalls = 0;
      const wrappedUpdate = update
        ? (now, dt) => {
            updateCalls++;
            update(now, dt);
          }
        : undefined;
      rooms.set(id, {
        id,
        active: false,
        update: wrappedUpdate,
        activate,
        deactivate,
        dispose,
        get updateCalls() {
          return updateCalls;
        },
      });
      return this;
    },

    /** Activate or deactivate a room. Returns the new active state. */
    setActive(id, active) {
      const room = rooms.get(id);
      if (!room) return false;
      active = !!active;
      if (room.active === active) return room.active;
      room.active = active;
      if (active) room.activate?.();
      else room.deactivate?.();
      return room.active;
    },

    isActive(id) {
      const room = rooms.get(id);
      return room ? room.active : false;
    },

    /** Tick every active room once. Returns the number of rooms updated. */
    updateActive(now, dt) {
      let updated = 0;
      for (const room of rooms.values()) {
        if (room.active && room.update) {
          room.update(now, dt);
          updated++;
        }
      }
      return updated;
    },

    /** Tick one named room when it is active; returns false if skipped. */
    updateRoom(id, now, dt) {
      const room = rooms.get(id);
      if (!room || !room.active || !room.update) return false;
      room.update(now, dt);
      return true;
    },

    /** Dispose every room and clear the registry. Returns disposal count. */
    disposeAll() {
      let disposed = 0;
      for (const room of rooms.values()) {
        room.dispose?.();
        disposed++;
      }
      disposalCount += disposed;
      rooms.clear();
      return disposed;
    },

    /** Census for audits: registrations, active rooms, disposals, update calls. */
    census() {
      let registered = 0,
        active = 0,
        updateCalls = 0;
      for (const room of rooms.values()) {
        registered++;
        if (room.active) active++;
        updateCalls += room.updateCalls;
      }
      return {
        registered,
        active,
        disposals: disposalCount,
        updateCalls,
        rooms: [...rooms.values()].map((r) => ({
          id: r.id,
          active: r.active,
          updateCalls: r.updateCalls,
        })),
      };
    },
  };
}
