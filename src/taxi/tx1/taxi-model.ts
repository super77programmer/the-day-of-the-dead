/**
 * src/taxi/tx1/taxi-model.ts
 *
 * Day of the Dead taxi lane `tx1` — pure game model.
 *
 * Pure TypeScript: no Three.js, no DOM, no Web Audio. Every rule of the core
 * loop (arcade car physics, fare state machine, scoring, timer penalty,
 * waypoint arrow and radio schedule) is deterministic and unit-testable in
 * Node.
 *
 * Units: metres and seconds. Car forward is +Z, up is +Y, ground is y=0 — the
 * same convention as src/vehicles/vehicle-geometry.ts.
 */

/** The fare state machine, replicated from the reference core loop. */
export type FareState =
  | 'IDLE'
  | 'CALL'
  | 'PICKUP'
  | 'RIDE'
  | 'DROPOFF'
  | 'PAYMENT'
  | 'PENALTY';

/** Player inputs, normalised to -1..1 / 0..1 / boolean. */
export interface CarInputs {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1
  handbrake: boolean;
}

/** Tuning for the arcade taxi. A light, lively alebrije-cab. */
export interface CarSpec {
  mass: number;
  maxSpeed: number; // m/s forward
  reverseMaxSpeed: number; // m/s reverse
  acceleration: number; // m/s^2 at full throttle
  brakeDecel: number; // m/s^2 at full brake
  handbrakeDecel: number; // m/s^2 with the handbrake
  steerMax: number; // rad, full-lock steering angle
  steerSpeed: number; // rad/s, steering-wheel turn rate
  turnRate: number; // yaw rad/s per (steer * speed) — handling
  driftYaw: number; // extra yaw rad/s from handbrake at full lock
  rollingFriction: number; // 1/s speed decay
  collisionRadius: number; // m
}

/** A nimble town taxi. */
export const DEFAULT_SPEC: CarSpec = {
  mass: 1400,
  maxSpeed: 22, // ~79 km/h
  reverseMaxSpeed: 6,
  acceleration: 12,
  brakeDecel: 14,
  handbrakeDecel: 8,
  steerMax: 0.55,
  steerSpeed: 4,
  turnRate: 1.1,
  driftYaw: 3.0,
  rollingFriction: 0.5,
  collisionRadius: 1.1,
};

/** Live car state. */
export interface CarState {
  x: number; // world x (m)
  z: number; // world z (m)
  heading: number; // radians, 0 = +Z, wrapped to (-PI, PI]
  speed: number; // m/s, forward positive
  steerAngle: number; // current steering angle (rad)
  velocityX: number;
  velocityZ: number;
}

/** A static town obstacle the taxi can hit. */
export interface Obstacle {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  kind: 'building' | 'prop' | 'curb';
}

const PI2 = Math.PI * 2;

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a: number): number {
  a = ((a % PI2) + PI2) % PI2;
  if (a > Math.PI) a -= PI2;
  return a;
}

function moveTowards(value: number, target: number, maxStep: number): number {
  if (value < target) return Math.min(target, value + maxStep);
  if (value > target) return Math.max(target, value - maxStep);
  return target;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hypot2(dx: number, dz: number): number {
  return dx * dx + dz * dz;
}

/**
 * Arcade car physics.
 *
 * The car is a point mass with a heading. Throttle adds forward acceleration,
 * brake bleeds speed toward zero (never reverses by itself), steering yaws the
 * car at a rate that scales with forward speed, and the handbrake breaks rear
 * grip for a drift (more yaw, faster speed decay). Collisions push the car out
 * of obstacles and damp its speed.
 */
export class Car {
  readonly spec: CarSpec;
  private _x = 0;
  private _z = 0;
  private _heading = 0;
  private _speed = 0;
  private _steerAngle = 0;
  /** Cumulative (unwrapped) yaw — useful for comparing drift amounts. */
  private _yawTotal = 0;

  constructor(spec: CarSpec, startX = 0, startZ = 0, startHeading = 0) {
    this.spec = spec;
    this._x = startX;
    this._z = startZ;
    this._heading = wrapAngle(startHeading);
  }

  get state(): CarState {
    return {
      x: this._x,
      z: this._z,
      heading: this._heading,
      speed: this._speed,
      steerAngle: this._steerAngle,
      velocityX: Math.sin(this._heading) * this._speed,
      velocityZ: Math.cos(this._heading) * this._speed,
    };
  }

  /** Total yaw applied since construction (radians, unwrapped). */
  get yawTotal(): number {
    return this._yawTotal;
  }

  get x(): number {
    return this._x;
  }

  get z(): number {
    return this._z;
  }

  get heading(): number {
    return this._heading;
  }

  get speed(): number {
    return this._speed;
  }

  /**
   * Advance the physics by `dt` seconds under the given inputs.
   * Returns true if a collision was resolved this step.
   */
  update(inputs: CarInputs, dt: number, obstacles: Obstacle[] = []): boolean {
    const s = this.spec;
    const throttle = clamp(inputs.throttle, 0, 1);
    const brake = clamp(inputs.brake, 0, 1);

    // --- longitudinal -------------------------------------------------------
    // Low-speed regime: throttle pulls away forward, brake backs up. Above a
    // crawl the brake bleeds toward zero and never reverses on its own.
    const crawling = Math.abs(this._speed) < 0.4;
    if (throttle > 0) {
      this._speed += throttle * s.acceleration * dt;
    }
    if (brake > 0 || inputs.handbrake) {
      if (crawling) {
        // Backing up (or holding the car still).
        this._speed -= brake * s.acceleration * 0.5 * dt;
      } else {
        const decel = inputs.handbrake ? s.handbrakeDecel : brake * s.brakeDecel;
        if (this._speed > 0) this._speed = Math.max(0, this._speed - decel * dt);
        else if (this._speed < 0) this._speed = Math.min(0, this._speed + decel * dt);
      }
    }
    this._speed = clamp(this._speed, -s.reverseMaxSpeed, s.maxSpeed);
    // Rolling resistance.
    this._speed *= Math.max(0, 1 - s.rollingFriction * dt);

    // --- steering -----------------------------------------------------------
    const targetSteer = clamp(inputs.steer, -1, 1) * s.steerMax;
    this._steerAngle = moveTowards(this._steerAngle, targetSteer, s.steerSpeed * dt);

    // --- yaw ----------------------------------------------------------------
    // Turning needs forward speed: a car at a crawl pivots only slightly.
    const speedFactor = Math.min(1, Math.abs(this._speed) / 2.5);
    let yawRate = this._steerAngle * this._speed * s.turnRate * speedFactor;
    if (inputs.handbrake && Math.abs(this._speed) > 0.8) {
      // Handbrake drift: swing the tail, yaw harder (longitudinal bleed handled above).
      yawRate += this._steerAngle * s.driftYaw;
    }
    this._heading = wrapAngle(this._heading + yawRate * dt);
    this._yawTotal += yawRate * dt;

    // --- integrate position -------------------------------------------------
    const vx = Math.sin(this._heading) * this._speed;
    const vz = Math.cos(this._heading) * this._speed;
    this._x += vx * dt;
    this._z += vz * dt;

    // --- collisions ---------------------------------------------------------
    return this.resolveObstacles(obstacles);
  }

  /**
   * Push the car out of any obstacle it overlaps and damp its speed on impact.
   */
  resolveObstacles(obstacles: Obstacle[]): boolean {
    const s = this.spec;
    let collided = false;
    let pushX = 0;
    let pushZ = 0;

    for (const o of obstacles) {
      // Closest point on the obstacle's horizontal box to the car centre.
      const closestX = o.x + clamp(this._x - o.x, -o.halfX, o.halfX);
      const closestZ = o.z + clamp(this._z - o.z, -o.halfZ, o.halfZ);
      const dx = this._x - closestX;
      const dz = this._z - closestZ;
      const distSq = dx * dx + dz * dz;
      const minDist = s.collisionRadius + 0.25; // small skin so hits feel solid

      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const depth = minDist - dist;
        pushX += nx * depth;
        pushZ += nz * depth;
        collided = true;
      } else if (distSq <= 0.0001) {
        // Car centre is inside the obstacle: push out on the least axis.
        const dxo = this._x - o.x;
        const dzo = this._z - o.z;
        const px = o.halfX - Math.abs(dxo);
        const pz = o.halfZ - Math.abs(dzo);
        if (px < pz) {
          pushX += dxo >= 0 ? px : -px;
        } else {
          pushZ += dzo >= 0 ? pz : -pz;
        }
        collided = true;
      }
    }

    if (collided) {
      this._x += pushX;
      this._z += pushZ;
      // A solid hit sheds most of the forward speed.
      this._speed *= 0.1;
      if (this._speed < 0.05) this._speed = 0;
    }
    return collided;
  }
}

// ---------------------------------------------------------------------------
// Fare state machine
// ---------------------------------------------------------------------------

export interface Fare {
  id: number;
  pickup: { x: number; z: number };
  destination: { x: number; z: number };
  baseFare: number; // pesos
  timeLimit: number; // seconds to complete
  timer: number; // seconds remaining
  tip: number; // pesos, computed at dropoff
  penalty: boolean; // set when the timer expired
}

export interface FareMeterOptions {
  callInterval: number; // seconds between fare offers when idle
  pickupRadius: number; // m
  dropoffRadius: number; // m
  paymentDelay: number; // seconds the payment screen shows
  penaltyFee: number; // pesos deducted when a timer expires
  timeBonusRate: number; // pesos per second remaining at dropoff
  minTip: number; // pesos
  maxTip: number; // pesos
}

export const DEFAULT_FARE_OPTIONS: FareMeterOptions = {
  callInterval: 12,
  pickupRadius: 3.5,
  dropoffRadius: 3.0,
  paymentDelay: 2.5,
  penaltyFee: 25,
  timeBonusRate: 2,
  minTip: 5,
  maxTip: 40,
};

export interface FareEvent {
  kind: 'call' | 'pickup' | 'dropoff' | 'payment' | 'penalty';
  fare: Fare | null;
  money?: number;
  tip?: number;
  penalty?: number;
}

/**
 * Fare state machine: IDLE -> CALL -> PICKUP -> RIDE -> DROPOFF -> PAYMENT ->
 * IDLE, with a timer that can derail any fare into PENALTY.
 */
export class FareMeter {
  state: FareState = 'IDLE';
  fare: Fare | null = null;
  money = 0;
  tips = 0;
  faresCompleted = 0;
  penalties = 0;

  private simTime = 0;
  private nextCall = 0;
  private boardingTimer = 0;
  private paymentTimer = 0;
  private penaltyTimer = 0;
  private nextFareId = 1;
  private rngSeed = 0xC0FFEE;

  private readonly options: FareMeterOptions;

  constructor(options: Partial<FareMeterOptions> = {}) {
    this.options = { ...DEFAULT_FARE_OPTIONS, ...options };
    this.nextCall = this.options.callInterval;
  }

  /** Advance the fare machine by `dt`. Returns events for the host to act on. */
  update(carX: number, carZ: number, dt: number): FareEvent[] {
    const events: FareEvent[] = [];
    const o = this.options;
    this.simTime += dt;

    const advanceTimer = (fare: Fare) => {
      fare.timer -= dt;
    };

    switch (this.state) {
      case 'IDLE': {
        this.nextCall -= dt;
        if (this.nextCall <= 0) {
          this.fare = this.createFare(carX, carZ);
          this.state = 'CALL';
          this.nextCall = o.callInterval + this.nextRange(6, 14); // gap after this fare
          events.push({ kind: 'call', fare: this.fare });
        }
        break;
      }
      case 'CALL': {
        advanceTimer(this.fare!);
        const target = this.fare!.pickup;
        if (this.near(carX, carZ, target.x, target.z, o.pickupRadius)) {
          this.state = 'PICKUP';
          this.boardingTimer = 1.5; // passenger boards
          events.push({ kind: 'pickup', fare: this.fare });
        }
        if (this.fare!.timer <= 0) {
          this.triggerPenalty();
          events.push({ kind: 'penalty', fare: this.fare, penalty: o.penaltyFee });
        }
        break;
      }
      case 'PICKUP': {
        this.boardingTimer -= dt;
        if (this.boardingTimer <= 0) {
          this.state = 'RIDE';
        }
        break;
      }
      case 'RIDE': {
        advanceTimer(this.fare!);
        const target = this.fare!.destination;
        if (this.near(carX, carZ, target.x, target.z, o.dropoffRadius)) {
          const { money, tip } = this.completeFare();
          this.state = 'PAYMENT';
          this.paymentTimer = o.paymentDelay;
          events.push({ kind: 'dropoff', fare: this.fare, money, tip });
          events.push({ kind: 'payment', fare: this.fare, money, tip });
        }
        if (this.fare!.timer <= 0) {
          this.triggerPenalty();
          events.push({ kind: 'penalty', fare: this.fare, penalty: o.penaltyFee });
        }
        break;
      }
      case 'PAYMENT': {
        this.paymentTimer -= dt;
        if (this.paymentTimer <= 0) {
          this.state = 'IDLE';
          this.fare = null;
        }
        break;
      }
      case 'PENALTY': {
        this.penaltyTimer -= dt;
        if (this.penaltyTimer <= 0) {
          this.state = 'IDLE';
          this.fare = null;
        }
        break;
      }
    }
    return events;
  }

  /** Where the navigation arrow should point right now (null between fares). */
  waypoint(carX: number, carZ: number, carHeading: number): { x: number; z: number; distance: number; angle: number } | null {
    if (!this.fare) return null;
    if (this.state === 'IDLE' || this.state === 'PAYMENT' || this.state === 'PENALTY') return null;
    const target = this.state === 'CALL' || this.state === 'PICKUP' ? this.fare.pickup : this.fare.destination;
    const dx = target.x - carX;
    const dz = target.z - carZ;
    const distance = Math.sqrt(dx * dx + dz * dz);
    const absolute = Math.atan2(dx, dz); // 0 = +Z
    const angle = wrapAngle(absolute - carHeading);
    return { x: target.x, z: target.z, distance, angle };
  }

  /** Active fare timer (seconds remaining) or null when none is running. */
  timer(): number | null {
    if (this.state === 'CALL' || this.state === 'RIDE') return Math.max(0, this.fare!.timer);
    return null;
  }

  private createFare(nearX: number, nearZ: number): Fare {
    // Spawn the pickup a few blocks ahead of the taxi and the destination
    // further still, both within the play area. Deterministic via the LCG below.
    const angle = this.nextRange(0, Math.PI * 2);
    const pickupDist = this.nextRange(28, 52);
    const destExtra = this.nextRange(30, 60);
    const pickup = {
      x: nearX + Math.sin(angle) * pickupDist,
      z: nearZ + Math.cos(angle) * pickupDist,
    };
    const destAngle = angle + this.nextRange(-0.9, 0.9);
    const destination = {
      x: pickup.x + Math.sin(destAngle) * destExtra,
      z: pickup.z + Math.cos(destAngle) * destExtra,
    };
    const baseFare = this.nextRangeInt(40, 110);
    const timeLimit = this.nextRange(90, 180);
    return {
      id: this.nextFareId++,
      pickup,
      destination,
      baseFare,
      timeLimit,
      timer: timeLimit,
      tip: 0,
      penalty: false,
    };
  }

  private completeFare(): { money: number; tip: number } {
    const o = this.options;
    const fare = this.fare!;
    const timeTaken = fare.timeLimit - Math.max(0, fare.timer);
    const efficiency = clamp(1 - timeTaken / Math.max(1, fare.timeLimit), 0, 1);
    const timeBonus = Math.max(0, fare.timer) * o.timeBonusRate;
    const tip = o.minTip + efficiency * (o.maxTip - o.minTip);
    this.money += fare.baseFare + timeBonus + tip;
    this.tips += tip;
    this.faresCompleted += 1;
    fare.tip = tip;
    return { money: fare.baseFare + timeBonus + tip, tip };
  }

  private triggerPenalty(): void {
    const o = this.options;
    this.money = Math.max(0, this.money - o.penaltyFee);
    this.penalties += 1;
    if (this.fare) {
      this.fare.penalty = true;
      this.fare.timer = 0;
    }
    this.state = 'PENALTY';
    this.penaltyTimer = 3;
  }

  // ---- small deterministic RNG -------------------------------------------
  private nextRange(min: number, max: number): number {
    return min + (this.nextRaw() / 4294967296) * (max - min);
  }

  private nextRangeInt(min: number, max: number): number {
    return min + Math.floor((this.nextRaw() / 4294967296) * (max - min + 1));
  }

  private nextRaw(): number {
    // xorshift32, deterministic and seedable.
    let x = this.rngSeed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngSeed = x >>> 0;
    return this.rngSeed;
  }

  private near(ax: number, az: number, bx: number, bz: number, radius: number): boolean {
    const dx = ax - bx;
    const dz = az - bz;
    return dx * dx + dz * dz <= radius * radius;
  }
}

// ---------------------------------------------------------------------------
// Radio loop (procedural schedule — the synth lives in taxi-game.ts)
// ---------------------------------------------------------------------------

export interface RadioStation {
  id: string;
  name: string; // e.g. "Radio Calavera"
  bpm: number;
}

export interface RadioTrack {
  id: string;
  name: string;
  stationId: string;
  duration: number; // seconds
}

export const RADIO_STATIONS: RadioStation[] = [
  { id: 'calavera', name: 'Radio Calavera', bpm: 100 },
  { id: 'marigold', name: 'Marigold FM', bpm: 120 },
  { id: 'alebrije', name: 'Alebrije Radio', bpm: 135 },
];

export const RADIO_TRACKS: RadioTrack[] = [
  { id: 't1', name: 'Cempasúchil Nights', stationId: 'calavera', duration: 110 },
  { id: 't2', name: 'Papel Picado', stationId: 'marigold', duration: 95 },
  { id: 't3', name: 'Alebeat', stationId: 'alebrije', duration: 120 },
  { id: 't4', name: 'Midnight Crossing', stationId: 'calavera', duration: 105 },
];

export interface RadioState {
  station: RadioStation;
  track: RadioTrack;
  trackTime: number; // seconds into the current track
  playing: boolean;
}

/**
 * Procedural radio: steps through a shuffled playlist, looping each track.
 * Pure state — no audio context here.
 */
export class Radio {
  private stationIndex = 0;
  private trackIndex = 0;
  private trackTime = 0;
  private playing = true;

  get state(): RadioState {
    return {
      station: RADIO_STATIONS[this.stationIndex],
      track: RADIO_TRACKS[this.trackIndex],
      trackTime: this.trackTime,
      playing: this.playing,
    };
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  /** Advance by `dt`. Returns the id of any track that just started. */
  update(dt: number): string | null {
    if (!this.playing) return null;
    const track = RADIO_TRACKS[this.trackIndex];
    this.trackTime += dt;
    let started: string | null = null;
    if (this.trackTime >= track.duration) {
      this.trackTime = 0;
      this.trackIndex = (this.trackIndex + 1) % RADIO_TRACKS.length;
      // Change station every few tracks.
      if (this.trackIndex % 2 === 0) this.stationIndex = (this.stationIndex + 1) % RADIO_STATIONS.length;
      started = RADIO_TRACKS[this.trackIndex].id;
    }
    return started;
  }
}

// ---------------------------------------------------------------------------
// HUD snapshot
// ---------------------------------------------------------------------------

export interface TaxiHud {
  state: FareState;
  money: number;
  tips: number;
  faresCompleted: number;
  penalties: number;
  speedKmh: number;
  timer: number | null;
  waypoint: { x: number; z: number; distance: number; angle: number } | null;
  radio: RadioState;
}

/** Build the HUD snapshot the host renders (or that tests assert against). */
export function buildHud(
  state: FareState,
  meter: FareMeter,
  car: Car,
  radio: Radio,
  waypoint: { x: number; z: number; distance: number; angle: number } | null,
): TaxiHud {
  return {
    state,
    money: meter.money,
    tips: meter.tips,
    faresCompleted: meter.faresCompleted,
    penalties: meter.penalties,
    speedKmh: car.state.speed * 3.6,
    timer: meter.timer(),
    waypoint,
    radio: radio.state,
  };
}
