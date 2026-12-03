/**
 * CALLE TAXI — 3D view layer (Three.js).
 *
 * Third-person camera behind the taxi, a procedurally built Day of the Dead
 * city, traffic, speed cameras and passengers. All game logic lives in the
 * pure modules; this layer only owns the scene, camera and render loop.
 *
 * The WebGL renderer is created inside mount() behind a try/catch, so
 * headless environments (Node/jsdom) can construct the game and step its
 * logic without a display.
 */

import * as THREE from 'three';
import {
  WORLD_HALF,
  TAXI_BODY_COLOR,
  TAXI_ROOF_COLOR,
  MARIGOLD_COLOR,
  PAPEL_PICADO_COLOR,
  BOOST_SECONDS,
  FARE_BONUS,
} from './constants';
import {
  createCarState,
  stepCar,
  carSpeedKmh,
  type CarState,
  type CarControls,
  EMPTY_CONTROLS,
} from './car';
import { buildRoads, type Road } from './road';
import { buildCity, type Building } from './city';
import {
  createTrafficCars,
  stepTraffic,
  type TrafficCar,
} from './traffic';
import { createCameras, checkCamera, anyCameraFlashing, type SpeedCamera } from './cameras';
import {
  createPassengers,
  tryPickup,
  tryDropoff,
  deliveredCount,
  type Passenger,
} from './passengers';
import { createAudio, type TaxiAudio } from './audio';

export interface Taxi3dGameOptions {
  seed?: number;
}

export interface Taxi3dGameHandle {
  readonly car: CarState;
  readonly score: number;
  readonly boostTimer: number;
  readonly cameras: readonly SpeedCamera[];
  readonly passengers: readonly Passenger[];
  readonly traffic: readonly TrafficCar[];
  readonly rendering: boolean;
  step(dt: number): void;
  setControls(controls: Partial<CarControls>): void;
  dispose(): void;
}

export class Taxi3dGame implements Taxi3dGameHandle {
  private readonly seed: number;
  public readonly car: CarState;
  public readonly controls: CarControls = { ...EMPTY_CONTROLS };
  private readonly roads: Road[];
  private readonly buildings: Building[];
  public readonly traffic: TrafficCar[];
  public readonly cameras: SpeedCamera[];
  public readonly passengers: Passenger[];
  private readonly audio: TaxiAudio;

  private scene: THREE.Scene | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private carMesh: THREE.Group | null = null;
  private buildingsMesh: THREE.InstancedMesh | null = null;
  private cameraMeshes: THREE.Mesh[] = [];
  private ground: THREE.Mesh | null = null;

  private renderingValue = false;
  private disposed = false;
  public score = 0;
  public boostTimer = 0;
  private frameId: number | null = null;
  private lastTime: number | null = null;

  // HUD
  private hud: HTMLElement | null = null;

  constructor(options: Taxi3dGameOptions = {}) {
    this.seed = options.seed ?? 0;
    this.car = createCarState(0, 0.6, 0, 0);
    this.roads = buildRoads();
    this.buildings = buildCity(this.seed + 1);
    this.traffic = createTrafficCars(18, this.seed + 2);
    this.cameras = createCameras(6, this.seed + 3);
    this.passengers = createPassengers(6, this.seed + 4);
    this.audio = createAudio();

    this.buildScene();
  }

  get rendering(): boolean {
    return this.renderingValue;
  }

  /* ------------------------------------------------------------------ */
  /* Scene construction (headless-safe)                                 */
  /* ------------------------------------------------------------------ */

  private buildScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1d1038);
    this.scene.fog = new THREE.Fog(0x2a1745, 60, 260);

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);

    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(60, 90, 40);
    dir.castShadow = false;
    this.scene.add(dir);

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2),
      new THREE.MeshStandardMaterial({ color: 0x1f1a2e })
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = false;
    this.scene.add(this.ground);

    this.carMesh = this.createCarMesh();
    this.scene.add(this.carMesh);

    this.buildingsMesh = this.createBuildingsMesh();
    this.scene.add(this.buildingsMesh);

    for (const cam of this.cameras) {
      const mesh = this.createCameraMesh();
      mesh.position.set(cam.pos.x, cam.pos.y, cam.pos.z);
      this.scene.add(mesh);
      this.cameraMeshes.push(mesh);
    }
  }

  private createCarMesh(): THREE.Group {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1.4, 4.2),
      new THREE.MeshStandardMaterial({ color: TAXI_BODY_COLOR })
    );
    body.position.y = 0.7;
    group.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.9, 2.2),
      new THREE.MeshStandardMaterial({ color: TAXI_ROOF_COLOR })
    );
    roof.position.set(0, 1.6, -0.4);
    group.add(roof);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 1.6),
      new THREE.MeshStandardMaterial({ color: MARIGOLD_COLOR })
    );
    sign.position.set(0, 2.3, -1.0);
    group.add(sign);

    return group;
  }

  private createBuildingsMesh(): THREE.InstancedMesh {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
    });
    const mesh = new THREE.InstancedMesh(
      geometry,
      material,
      this.buildings.length
    );
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      matrix.makeTranslation(b.pos.x, b.pos.y, b.pos.z);
      scale.set(b.size.x, b.size.y, b.size.z);
      matrix.scale(scale);
      mesh.setMatrixAt(i, matrix);
      color.setHex(b.color);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }

  private createCameraMesh(): THREE.Mesh {
    const geometry = new THREE.ConeGeometry(0.9, 2.2, 3);
    geometry.rotateX(Math.PI / 2);
    return new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: PAPEL_PICADO_COLOR })
    );
  }

  /* ------------------------------------------------------------------ */
  /* Mount / input / HUD                                                */
  /* ------------------------------------------------------------------ */

  mount(container: HTMLElement): void {
    if (this.disposed) return;

    try {
      const canvas = document.createElement('canvas');
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio ?? 1, 1.5));
      this.renderer.setSize(
        container.clientWidth || 1366,
        container.clientHeight || 768
      );
      this.renderer.shadowMap.enabled = false;
      container.appendChild(this.renderer.domElement);
      this.renderingValue = true;
    } catch {
      // No WebGL available (headless / jsdom): logic still runs, no drawing.
      this.renderingValue = false;
    }

    this.camera = new THREE.PerspectiveCamera(55, 1366 / 768, 0.5, 400);

    this.hud = document.createElement('div');
    this.hud.style.position = 'absolute';
    this.hud.style.top = '16px';
    this.hud.style.left = '16px';
    this.hud.style.color = '#fff';
    this.hud.style.fontFamily = 'sans-serif';
    this.hud.style.fontSize = '16px';
    this.hud.style.lineHeight = '1.4';
    this.hud.style.textShadow = '0 0 6px #000';
    this.hud.style.pointerEvents = 'none';
    this.hud.id = 'calle-taxi-hud';
    container.appendChild(this.hud);

    const onKeyDown = (event: KeyboardEvent) => this.onKey(event.key, true);
    const onKeyUp = (event: KeyboardEvent) => this.onKey(event.key, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    (this as any).__keyDown = onKeyDown;
    (this as any).__keyUp = onKeyUp;

    this.lastTime = null;
    this.frameId = requestAnimationFrame((now) => this.tick(now));
  }

  private onKey(key: string, pressed: boolean): void {
    switch (key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        this.controls.gas = pressed ? 1 : 0;
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        this.controls.brake = pressed ? 1 : 0;
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        this.controls.steer = pressed ? -1 : 0;
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        this.controls.steer = pressed ? 1 : 0;
        break;
      case ' ':
        this.controls.handbrake = pressed;
        break;
      case 'h':
      case 'H':
        this.controls.horn = pressed;
        if (pressed) this.audio.honk();
        break;
    }
  }

  private tick(now: number): void {
    if (this.disposed) return;
    const previous = this.lastTime ?? now;
    const dt = now === previous ? 0 : (now - previous) / 1000;
    this.lastTime = now;
    this.step(dt);
    this.frameId = requestAnimationFrame((t) => this.tick(t));
  }

  /* ------------------------------------------------------------------ */
  /* Game step                                                          */
  /* ------------------------------------------------------------------ */

  step(dt: number): void {
    if (this.disposed) return;

    stepCar(this.car, this.controls, dt);

    // Pick up the nearest waiting passenger.
    const picked = tryPickup(
      { x: this.car.pos.x, z: this.car.pos.z },
      this.passengers
    );
    if (picked) this.score += picked.fare;

    // Deliver the in-car passenger.
    const inCar = this.passengers.find((p) => p.state === 'in-car');
    if (inCar && tryDropoff({ x: this.car.pos.x, z: this.car.pos.z }, inCar)) {
      this.score += FARE_BONUS;
      this.boostTimer = BOOST_SECONDS;
      this.audio.boost();
    }

    // Traffic and cameras.
    stepTraffic(this.traffic, dt);
    for (const cam of this.cameras) {
      checkCamera(
        cam,
        { x: this.car.pos.x, z: this.car.pos.z },
        this.car.speed,
        dt
      );
    }

    // Boost timer.
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
    }

    this.updateView(dt);
  }

  private updateView(dt: number): void {
    if (!this.carMesh || !this.camera) return;

    // Position and aim the taxi mesh (visual heading includes drift).
    const visualYaw = this.car.yaw + this.car.drift * 0.5;
    this.carMesh.position.set(this.car.pos.x, this.car.pos.y, this.car.pos.z);
    this.carMesh.rotation.y = visualYaw;
    this.carMesh.rotation.z = -this.car.drift * 0.4;

    // Third-person camera behind the car, smoothed.
    const behind = {
      x: this.car.pos.x - Math.sin(this.car.yaw) * 8,
      y: this.car.pos.y + 4,
      z: this.car.pos.z - Math.cos(this.car.yaw) * 8,
    };
    const camPos = this.camera.position;
    camPos.x += (behind.x - camPos.x) * Math.min(1, dt * 6);
    camPos.y += (behind.y - camPos.y) * Math.min(1, dt * 6);
    camPos.z += (behind.z - camPos.z) * Math.min(1, dt * 6);
    this.camera.lookAt(this.car.pos.x, this.car.pos.y + 1, this.car.pos.z);

    this.updateHud();

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private updateHud(): void {
    if (!this.hud) return;
    const delivered = deliveredCount(this.passengers);
    const total = this.passengers.length;
    const flashing = anyCameraFlashing(this.cameras);
    this.hud.innerHTML = `
      <div>Calle Taxi &middot; D\u00eda de Muertos</div>
      <div>Speed ${carSpeedKmh(this.car)} km/h</div>
      <div>Passengers ${delivered} / ${total}</div>
      <div>Score ${this.score}</div>
      ${flashing ? '<div style="color:#ff4081">SPEED CAMERA</div>' : ''}
    `;
  }

  setControls(controls: Partial<CarControls>): void {
    Object.assign(this.controls, controls);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    if ((this as any).__keyDown) {
      window.removeEventListener('keydown', (this as any).__keyDown);
      (this as any).__keyDown = null;
    }
    if ((this as any).__keyUp) {
      window.removeEventListener('keyup', (this as any).__keyUp);
      (this as any).__keyUp = null;
    }
    if (this.hud && this.hud.parentElement) {
      this.hud.parentElement.removeChild(this.hud);
      this.hud = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.audio.dispose();
    this.scene = null;
    this.camera = null;
    this.carMesh = null;
    this.buildingsMesh = null;
    this.cameraMeshes = [];
    this.ground = null;
  }
}
