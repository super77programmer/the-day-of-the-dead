const MAX_FORWARD_SPEED = 285;
const MAX_REVERSE_SPEED = 105;
const ROAD_DRAG = 0.48;
const ROAD_LATERAL_GRIP = 7.5;
const HANDBRAKE_LATERAL_GRIP = 1.8;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const approachZero = (value, amount) => Math.abs(value) <= amount ? 0 : value - Math.sign(value) * amount;

export function createTaxiCar(x = 360, y = 900, angle = 0) {
  return Object.freeze({ x, y, angle, vx: 0, vy: 0, distance: 0, speed: 0, slip: 0 });
}

/**
 * A compact arcade handling model with mass, side-slip and handbrake drift.
 * Inputs are normalized and dt is capped so a slow frame cannot launch the cab.
 */
export function stepTaxiCar(car, controls = {}, elapsedSeconds = 1 / 60, surfaceGrip = 1) {
  if (!car || ![car.x, car.y, car.angle, car.vx, car.vy, car.distance].every(Number.isFinite)) {
    throw new TypeError('car must be a finite taxi state');
  }
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) throw new RangeError('elapsedSeconds must be finite and non-negative');
  if (!Number.isFinite(surfaceGrip) || surfaceGrip < 0 || surfaceGrip > 1) throw new RangeError('surfaceGrip must be between 0 and 1');

  const dt = Math.min(elapsedSeconds, 0.05);
  if (dt === 0) return car;
  const throttle = clamp(Number(controls.throttle) || 0, -1, 1);
  const steering = clamp(Number(controls.steering) || 0, -1, 1);
  const handbrake = Boolean(controls.handbrake);
  let angle = car.angle;
  let vx = car.vx;
  let vy = car.vy;
  const forwardX = Math.cos(angle);
  const forwardY = Math.sin(angle);
  let forwardSpeed = vx * forwardX + vy * forwardY;
  let lateralSpeed = vx * -forwardY + vy * forwardX;

  const traction = 0.22 + surfaceGrip * 0.78;
  const maxSpeed = throttle < 0 ? MAX_REVERSE_SPEED : MAX_FORWARD_SPEED * (0.55 + 0.45 * surfaceGrip);
  const acceleration = throttle >= 0 ? 390 : 300;
  forwardSpeed += throttle * acceleration * traction * dt;
  forwardSpeed = clamp(forwardSpeed, -MAX_REVERSE_SPEED, maxSpeed);

  if (controls.brake) forwardSpeed = approachZero(forwardSpeed, 620 * dt);
  forwardSpeed = approachZero(forwardSpeed, (ROAD_DRAG + Math.abs(forwardSpeed) * 0.004 + (1 - surfaceGrip) * 1.9) * dt);
  if (handbrake) forwardSpeed = approachZero(forwardSpeed, 105 * dt);

  const velocityX = forwardX * forwardSpeed - forwardY * lateralSpeed;
  const velocityY = forwardY * forwardSpeed + forwardX * lateralSpeed;
  const speedFactor = clamp(Math.abs(forwardSpeed) / 145, 0, 1.35);
  const reverseDirection = forwardSpeed < -4 ? -1 : 1;
  const driftFactor = handbrake ? 1.34 : 1;
  angle += steering * speedFactor * reverseDirection * driftFactor * 1.05 * dt;

  const nextForwardX = Math.cos(angle);
  const nextForwardY = Math.sin(angle);
  const nextRightX = -nextForwardY;
  const nextRightY = nextForwardX;
  forwardSpeed = velocityX * nextForwardX + velocityY * nextForwardY;
  lateralSpeed = velocityX * nextRightX + velocityY * nextRightY;
  const lateralGrip = (handbrake ? HANDBRAKE_LATERAL_GRIP : ROAD_LATERAL_GRIP) * (0.45 + surfaceGrip * 0.55);
  lateralSpeed = approachZero(lateralSpeed, lateralGrip * dt * Math.max(Math.abs(forwardSpeed), 35));
  vx = nextForwardX * forwardSpeed + nextRightX * lateralSpeed;
  vy = nextForwardY * forwardSpeed + nextRightY * lateralSpeed;

  const x = car.x + vx * dt;
  const y = car.y + vy * dt;
  const speed = Math.hypot(vx, vy);
  const distance = car.distance + Math.hypot(x - car.x, y - car.y);
  return Object.freeze({ x, y, angle, vx, vy, distance, speed, slip: speed > 8 ? lateralSpeed / Math.max(Math.abs(forwardSpeed), 1) : 0 });
}

export const TAXI_DRIVE_LIMITS = Object.freeze({ forwardSpeed: MAX_FORWARD_SPEED, reverseSpeed: MAX_REVERSE_SPEED });
