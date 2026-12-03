/**
 * CALLE TAXI — speed cameras. Pure logic (metres, seconds).
 * No DOM, no Three.js.
 */

export interface SpeedCamera {
  id: string;
  pos: { x: number; y: number; z: number };
  radius: number;
  speedLimit: number;
  /** Seconds left on the flash banner. */
  flashTimer: number;
}

export function createCameras(count = 6, seed = 2): SpeedCamera[] {
  const cameras: SpeedCamera[] = [];
  for (let i = 0; i < count; i++) {
    const x = -300 + ((i * 7) % 10 + 1) * 50;
    const z = -300 + ((i * 13) % 10 + 1) * 50;
    cameras.push({
      id: `cam-${i}`,
      pos: { x, y: 2.5, z },
      radius: 12,
      speedLimit: 14,
      flashTimer: 0,
    });
  }
  return cameras;
}

export function checkCamera(
  camera: SpeedCamera,
  taxiPos: { x: number; z: number },
  speed: number,
  dt: number
): boolean {
  const dx = taxiPos.x - camera.pos.x;
  const dz = taxiPos.z - camera.pos.z;
  const near = dx * dx + dz * dz < camera.radius * camera.radius;
  const speeding = near && speed > camera.speedLimit;
  if (speeding) {
    camera.flashTimer = 1.2;
    return true;
  }
  if (camera.flashTimer > 0) {
    camera.flashTimer = Math.max(0, camera.flashTimer - dt);
  }
  return false;
}

export function anyCameraFlashing(cameras: readonly SpeedCamera[]): boolean {
  return cameras.some((c) => c.flashTimer > 0);
}
