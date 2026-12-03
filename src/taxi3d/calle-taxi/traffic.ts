/**
 * CALLE TAXI — traffic cars. Pure logic (metres, seconds).
 * No DOM, no Three.js.
 */

export interface TrafficCar {
  id: string;
  pos: { x: number; y: number; z: number };
  yaw: number;
  speed: number;
  /** Axis the car travels along ('x' or 'z'). */
  lane: 'x' | 'z';
  /** Fixed centre-line coordinate of the lane. */
  fixed: number;
  color: number;
}

const WORLD_EDGE = 300;

export function createTrafficCars(count = 18, seed = 1): TrafficCar[] {
  const cars: TrafficCar[] = [];
  for (let i = 0; i < count; i++) {
    const lane: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const fixed = -WORLD_EDGE + ((i * 7) % 10) * 60;
    const along = (i * 37 + seed * 13) % 600 - 300;
    const speed = 5 + (i % 6);
    const color = 0x222222 + ((i * 0x1a1a1a) & 0xffffff);
    cars.push({
      id: `trf-${i}`,
      pos:
        lane === 'x'
          ? { x: fixed, y: 0.6, z: along }
          : { x: along, y: 0.6, z: fixed },
      yaw: lane === 'x' ? 0 : Math.PI / 2,
      speed,
      lane,
      fixed,
      color,
    });
  }
  return cars;
}

export function stepTraffic(cars: TrafficCar[], dt: number): void {
  const step = Math.max(0, Math.min(dt, 0.1));
  for (const car of cars) {
    if (car.lane === 'x') {
      car.pos.z += car.speed * step;
      if (car.pos.z > WORLD_EDGE) car.pos.z = -WORLD_EDGE;
    } else {
      car.pos.x += car.speed * step;
      if (car.pos.x > WORLD_EDGE) car.pos.x = -WORLD_EDGE;
    }
  }
}

export function collidesWithTraffic(
  taxiPos: { x: number; z: number },
  cars: TrafficCar[],
  radius = 3
): boolean {
  for (const car of cars) {
    const dx = taxiPos.x - car.pos.x;
    const dz = taxiPos.z - car.pos.z;
    if (dx * dx + dz * dz < radius * radius + 2.25) return true;
  }
  return false;
}
