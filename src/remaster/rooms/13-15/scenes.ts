// Turns a remastered room into an audit scene: one scene per tier, one view per default camera.
import type {AuditScene} from './audit-metrics.ts';
import type {RemasterRoom} from './kit.ts';

export function roomScene(room: RemasterRoom, tier: 'high' | 'low'): AuditScene {
  return {
    id: `${room.id}-${tier}`,
    label: `${room.number} ${room.label} (${tier})`,
    tier,
    root: room.root,
    footprint: {minX: room.bounds.minX, maxX: room.bounds.maxX, minZ: room.bounds.minZ, maxZ: room.bounds.maxZ},
    views: [
      {
        id: `${room.id}-default`,
        room: room.label,
        position: room.camera.position,
        target: room.camera.target,
        fov: room.camera.fov,
        near: room.camera.near,
      },
    ],
  };
}
