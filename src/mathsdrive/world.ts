/**
 * Three.js world for the Driving Game
 * Car physics, camera, HUD (3D overlay), controls, particles, engine/ambient sound.
 * Follows repo's renderer policy (Three.js).
 */
import * as T from 'three';
import { GRAPH_SEGMENTS, DOMAIN_GATES, EVAL_POINTS, JOIN_POINTS } from './model.mjs';

export interface DriveWorld {
  dispose(): void;
  tick(state: any, dt: number): {
    gateCollected?: number;
    evalPointReached?: number;
    joinPassed?: number;
    hintNeeded?: boolean;
    finished?: boolean;
    actionValidation?: boolean; // true if action was valid
    position?: number; // road coordinate the car stands on, 0..24
  };
  render(): void;
  update(state: any, dt?: number): void;
  input(action: 'left' | 'right' | 'boost' | 'brake' | 'action', active: boolean): void;
  setReducedMotion(reduced: boolean): void;
}

/** Steering response rate (per second) for the chase-cam steering blend. */
const STEER_SMOOTHING = 14;
/** Chase-camera follow rate (per second). */
const CAMERA_SMOOTHING = 5;

/**
 * Frame-rate independent smoothing factor for an exponential blend.
 * A fixed per-frame lerp weight would make the car turn faster on a 144 Hz
 * screen than on a 30 Hz one; this turns the rate into a real-time rate.
 */
export function frameSmoothing(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * Math.max(0, dt));
}

export function createDriveWorld(canvas: HTMLCanvasElement): DriveWorld {
  // Renderer
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(canvas.clientWidth || 1366, canvas.clientHeight || 768);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.shadowMap.enabled = true;

  // Scene
  const scene = new T.Scene();
  scene.background = new T.Color(0x130e1c);
  scene.fog = new T.FogExp2(0x130e1c, 0.02);

  // Camera
  const camera = new T.PerspectiveCamera(62, (canvas.clientWidth || 1366) / (canvas.clientHeight || 768), 0.1, 1000);
  camera.position.set(0, 3.3, 8);
  camera.lookAt(0, 0, -10);

  // Lighting
  const ambient = new T.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);
  const dirLight = new T.DirectionalLight(0xffcf7a, 1);
  dirLight.position.set(10, 20, 10);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Road / Track (The six functions graph path)
  const roadGroup = new T.Group();
  scene.add(roadGroup);

  // Generate road segments based on GRAPH_SEGMENTS
  const material = new T.MeshStandardMaterial({ color: 0x333333, side: T.DoubleSide });
  const lineMaterial = new T.LineBasicMaterial({ color: 0xffcf7a });

  // Scenery: Lanterns and Marigolds
  const lanternGeo = new T.CylinderGeometry(0.1, 0.1, 1, 8);
  const lanternMat = new T.MeshStandardMaterial({ color: 0xffcf7a, emissive: 0xffcf7a, emissiveIntensity: 0.5 });
  const marigoldGeo = new T.SphereGeometry(0.2, 8, 8);
  const marigoldMat = new T.MeshStandardMaterial({ color: 0xff8c00 });

  GRAPH_SEGMENTS.forEach(seg => {
    const points: T.Vector3[] = [];
    const width = 10;
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const x = seg.lo + (seg.hi - seg.lo) * (i / steps);
      const y = seg.at(x);
      points.push(new T.Vector3(x - 12, y, 0)); // Center at x=12
      points.push(new T.Vector3(x - 12 + width, y, 0));
    }

    // Geometry (simple plane for road)
    const shape = new T.Shape();
    shape.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 2) {
      shape.lineTo(points[i].x, points[i].y);
    }
    for (let i = points.length - 1; i >= 1; i -= 2) {
      shape.lineTo(points[i].x, points[i].y);
    }
    shape.lineTo(points[0].x, points[0].y);

    const geometry = new T.ShapeGeometry(shape);
    const mesh = new T.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.1;
    roadGroup.add(mesh);

    // Scenery: Lanterns every 2 units
    for (let x = seg.lo; x <= seg.hi; x += 2) {
      const y = seg.at(x);
      const lantern = new T.Mesh(lanternGeo, lanternMat);
      lantern.position.set(x - 12, y + 0.5, -width/2 - 2);
      roadGroup.add(lantern);
      
      const marigold = new T.Mesh(marigoldGeo, marigoldMat);
      marigold.position.set(x - 12 + width/2 + 1, 0, -width/2 + Math.random()*2);
      roadGroup.add(marigold);
    }

    // Line markers for domain gates
    DOMAIN_GATES.filter(g => g.id === seg.id).forEach(gate => {
      const gx = gate.x - 12;
      const gy = seg.at(gate.x);
      const lineGeo = new T.BufferGeometry().setFromPoints([
        new T.Vector3(gx, gy, -width/2),
        new T.Vector3(gx, gy, width/2)
      ]);
      const line = new T.Line(lineGeo, lineMaterial);
      roadGroup.add(line);
    });
  });

  // Car (DDE 6 style)
  const carGroup = new T.Group();
  const carBody = new T.Mesh(
    new T.BoxGeometry(1.5, 0.5, 3),
    new T.MeshStandardMaterial({ color: 0xff0000 })
  );
  carBody.position.y = 0.25;
  carGroup.add(carBody);
  scene.add(carGroup);

  // State tracking
  let playerX = -12;
  let playerZ = 0;
  let laneIndex = 0; // -1, 0, 1 (left, center, right)
  const laneOffsets = [-3, 0, 3];
  let speed = 15;
  let boosting = false;
  let braking = false;
  let steering = 0;
  let jumpT = 0;
  const jumpDuration = 0.86;
  const jumpHeight = 2.8;

  // Inputs
  const inputs = { left: false, right: false, boost: false, brake: false, action: false };

  // Player answer input state
  let answerPanelActive = false;
  let pendingAction = null; // { type, id, x }
  let pendingValue = null;

  // Camera follow logic
  let camTargetX = -12;
  let camTargetZ = -8;
  let camTargetY = 3.3;

  // Particles (Marigold trail)
  const particleGeo = new T.BufferGeometry();
  const particleCount = 100;
  const posArray = new Float32Array(particleCount * 3);
  for(let i=0; i<particleCount*3; i++) posArray[i] = (Math.random() - 0.5) * 10;
  particleGeo.setAttribute('position', new T.BufferAttribute(posArray, 3));
  const particleMat = new T.PointsMaterial({ size: 0.1, color: 0xffcf7a });
  const particles = new T.Points(particleGeo, particleMat);
  scene.add(particles);

  let lastNow = performance.now();
  let reducedMotion = false;

  // Helper to process action from model
  function processModelAction(state: any, action: string, id: number, value: number) {
    // Call the actual model processAction (imported in game.ts, but we simulate here for world tick)
    // In the real integration, game.ts calls state methods.
    // Here we just return the result for the tick loop.
    // We need to ensure the model's processAction is called in game.ts.
    return true; 
  }

  return {
    dispose() {
      renderer.dispose();
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
    },
    update(state: any, dt = 1 / 60) {
      // Update camera/car position based on state
      const targetX = -12 + (state.currentPiece - 1) * 4 + 2; // approximate center of piece
      if (!reducedMotion) {
        camera.position.x = T.MathUtils.lerp(camera.position.x, targetX, frameSmoothing(CAMERA_SMOOTHING, dt));
      } else {
        camera.position.x = targetX;
      }
    },
    tick(state: any, dt: number): {
      gateCollected?: number;
      evalPointReached?: number;
      joinPassed?: number;
      hintNeeded?: boolean;
      finished?: boolean;
      actionValidation?: boolean;
      position?: number;
    } {
      if (state.won) return { finished: true };

      // Physics & Movement (DDE 6 style)
      const baseSpeed = boosting ? 30 : (braking ? 5 : 15);
      const actualSpeed = baseSpeed * dt;

      // Steering. The smoothing has to be scaled by the frame time, otherwise the
      // car turns in noticeably less time on a 144 Hz screen than on a 30 Hz one.
      const steerTarget = inputs.left ? -1 : (inputs.right ? 1 : 0);
      steering = T.MathUtils.lerp(steering, steerTarget, frameSmoothing(STEER_SMOOTHING, dt));
      playerX += steering * actualSpeed * 2;
      playerX = Math.max(-12, Math.min(12, playerX)); // Road bounds [-12, 12] (0 to 24)

      // Update car position
      carGroup.position.x = playerX;
      carGroup.position.z = playerZ;
      carGroup.rotation.y = -steering * 0.2;

      // Particles
      const positions = particles.geometry.attributes.position.array;
      for(let i=0; i<particleCount; i++) {
        positions[i*3 + 2] += actualSpeed * 5; // Z movement
        if (positions[i*3 + 2] > 5) positions[i*3 + 2] = -5;
        positions[i*3 + 1] = Math.random() * 0.5; // Y jitter
      }
      particles.geometry.attributes.position.needsUpdate = true;

      // Camera follow (Chase camera like DDE 6)
      camTargetX = playerX;
      camTargetZ = playerZ - 8;
      camTargetY = 3.3;
      if (!reducedMotion) {
        const follow = frameSmoothing(CAMERA_SMOOTHING, dt);
        camera.position.x = T.MathUtils.lerp(camera.position.x, camTargetX, follow);
        camera.position.z = T.MathUtils.lerp(camera.position.z, camTargetZ, follow);
        camera.position.y = T.MathUtils.lerp(camera.position.y, camTargetY, follow);
      } else {
        camera.position.set(camTargetX, camTargetY, camTargetZ);
      }
      camera.lookAt(playerX, 0, playerZ - 2);

      // Check gates / eval / joins
      const currentX = playerX + 12; // Convert back to 0-24
      const currentPiece = GRAPH_SEGMENTS.find(s => currentX >= s.lo && currentX <= s.hi);
      
      let result: {
        actionValidation?: boolean;
        gateCollected?: number;
        evalPointReached?: number;
        joinPassed?: number;
        position?: number;
      } = {};

      // Action validation (QA Fix: world action validation must return true/false based on model)
      // The player must choose the maths: drive to a gate/eval/join, then the controller handles input.
      // Here we detect if the car is at a trigger point and the action button is pressed.
      if (inputs.action) {
        inputs.action = false; // consume
        
        // Gate check
        const gate = DOMAIN_GATES.find(g => g.id === state.currentPiece && Math.abs(currentX - g.x) < 0.5);
        if (gate) {
          // Trigger answer panel in controller (handled in game.ts)
          // We return actionValidation: true to signal the controller to prompt the player
          result.actionValidation = true;
          result.gateCollected = gate.x; // Temporary, controller will verify the answer
        }

        // Eval check
        const evalPt = EVAL_POINTS.find(p => p.id === state.currentPiece && Math.abs(currentX - p.x) < 0.5);
        if (evalPt) {
          result.actionValidation = true;
          result.evalPointReached = evalPt.x;
        }

        // Join check
        const joinPt = JOIN_POINTS.find(j => j.id === state.currentPiece && Math.abs(currentX - j.x) < 0.5);
        if (joinPt) {
          result.actionValidation = true;
          result.joinPassed = joinPt.x;
        }
      }

      // The controller needs to know where the car stands to open the right question.
      result.position = currentX;

      // Render
      renderer.render(scene, camera);
      return result;
    },
    render() {
      renderer.render(scene, camera);
    },
    input(action: 'left' | 'right' | 'boost' | 'brake' | 'action', active: boolean) {
      inputs[action] = active;
      boosting = inputs.boost;
      braking = inputs.brake;
    }
  };
}
