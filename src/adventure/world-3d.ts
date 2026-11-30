import * as T from 'three';
import { createEverydayResident, type EverydayResident } from '../world/everyday-resident';
import { box, ball, cylinder, bouquet, candle, calavera, mesh, person, sign } from '../world/objects';
import { stepLegs, elbowSwing } from '../world/character-motion';
import type { Palette } from '../world/materials';
import { resolveWalk } from '../world/journey.mjs';
import { UNDERWORLD_Y, underworldBridgePoint } from '../world/celebration-motion.mjs';
import { operaLocalFloorAt, operaParterreFloorAt, operaUpperWalkable } from '../world/opera-layout.mjs';
import { measureBridge } from '../ps5-race-math.mjs';
import {
  ADVENTURE_NPCS,
  BRIDGE_MATH_CHALLENGES,
  CINEMATIC_LOCATIONS,
  CINEMATIC_SHOTS,
  OFRENDA_ITEMS,
  OPTIONAL_COLLECTIBLES,
  PAPEL_PICADO_OPTIONS,
  PROTAGONIST_PROFILE,
  WORLD_INTERACTABLES,
} from './data.mjs';

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'falling'
  | 'landing'
  | 'interacting'
  | 'picking-up'
  | 'carrying'
  | 'celebrating'
  | 'dancing';

export interface NearbyPromptTarget {
  kind: 'npc' | 'interactable' | 'ofrenda-pickup' | 'collectible';
  id: string;
  label: string;
  distance: number;
  data: any;
}

export interface AdventureWorldContext {
  scene: T.Scene;
  livingRoot: T.Group;
  afterlifeScene: T.Scene;
  palette: Palette;
  walkingColliders: Array<{ minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; name?: string }>;
  worldOfTheDead: any;
  setNavigationFocus?: (focus: T.Vector3 | null) => void;
  setRealmState: (realm: 'living' | 'afterlife') => void;
  prepareOtherWorld: () => Promise<void>;
}

type ArticulatedRig = {
  group: T.Group;
  head: T.Object3D;
  torso: T.Object3D;
  arms: T.Object3D[];
  elbows: T.Object3D[];
  legs: T.Object3D[];
  knees: T.Object3D[];
};

const smoothstep = (t: number) => {
  const c = T.MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function shortestAngleDelta(from: number, to: number) {
  let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Generates a crisp procedural CanvasTexture for the player's customized Papel Picado banners.
 */
export function buildPapelPicadoTexture(design: { paletteId: string; patternId: string; colorModeId: string }) {
  const pal = PAPEL_PICADO_OPTIONS.palettes.find(p => p.id === design.paletteId) ?? PAPEL_PICADO_OPTIONS.palettes[0];
  const isGray = design.colorModeId === 'grayscale-8' || design.paletteId === 'grayscale-proof';
  const primary = isGray ? '#f1f5f9' : pal.primary;
  const secondary = isGray ? '#94a3b8' : pal.secondary;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const c = canvas.getContext('2d');
  if (c) {
    c.clearRect(0, 0, 256, 192);
    c.fillStyle = primary;
    c.fillRect(8, 6, 240, 156);
    // Scalloped bottom fringe
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.arc(23 + i * 30, 162, 14, 0, Math.PI);
      c.fill();
    }
    // Decorative border perforations
    c.fillStyle = secondary;
    c.fillRect(16, 14, 224, 8);
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.arc(32 + i * 32, 148, 6, 0, Math.PI * 2);
      c.fill();
    }
    // Central cutout motif
    c.fillStyle = pal.bg;
    if (design.patternId === 'guitar-sun') {
      c.beginPath();
      c.arc(128, 86, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = secondary;
      c.beginPath();
      c.ellipse(118, 92, 16, 20, -0.3, 0, Math.PI * 2);
      c.fill();
      c.fillRect(124, 58, 8, 34);
    } else if (design.patternId === 'alebrije-wings') {
      for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(128 + side * 34, 84, 28, 18, side * 0.4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = secondary;
      c.beginPath();
      c.arc(128, 84, 14, 0, Math.PI * 2);
      c.fill();
    } else {
      // Smiling Calavera & Marigold Crown
      c.beginPath();
      c.arc(128, 82, 32, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = primary;
      c.beginPath();
      c.arc(116, 78, 7, 0, Math.PI * 2);
      c.arc(140, 78, 7, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = secondary;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(128, 92, 14, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function buildPosterTexture(opts: {
  bg: string;
  accent: string;
  badge: string;
  title: string;
  lines: string[];
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = opts.bg;
    c.fillRect(0, 0, 256, 340);
    c.strokeStyle = opts.accent;
    c.lineWidth = 8;
    c.strokeRect(10, 10, 236, 320);
    c.fillStyle = opts.accent;
    c.fillRect(22, 22, 212, 34);
    c.fillStyle = '#0f172a';
    c.font = 'bold 14px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(opts.badge, 128, 44);
    c.fillStyle = '#fffbeb';
    c.font = 'bold 19px Georgia, serif';
    c.fillText(opts.title, 128, 86);
    c.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(32, 102);
    c.lineTo(224, 102);
    c.stroke();
    c.fillStyle = '#e2e8f0';
    c.font = '13px system-ui, sans-serif';
    opts.lines.forEach((line, idx) => {
      c.fillText(line, 128, 132 + idx * 28);
    });
    // Festive marigold corner rosettes
    for (const [cx, cy] of [
      [30, 310],
      [226, 310],
    ]) {
      c.fillStyle = '#fb923c';
      c.beginPath();
      c.arc(cx, cy, 11, 0, Math.PI * 2);
      c.fill();
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function createAdventureWorld3D(ctx: AdventureWorldContext) {
  const { livingRoot, afterlifeScene, palette: p, walkingColliders, worldOfTheDead } = ctx;

  const livingLayer = new T.Group();
  livingLayer.name = 'NightOfMemoriesLivingLayer';
  livingLayer.visible = false;
  livingRoot.add(livingLayer);

  const afterlifeLayer = new T.Group();
  afterlifeLayer.name = 'NightOfMemoriesAfterlifeLayer';
  afterlifeLayer.visible = false;
  afterlifeScene.add(afterlifeLayer);

  // ---- 1. Articulated Protagonist ("Ahmed" — Beige Jacket, White Shirt, Dark Trousers) -----
  const ahmedJacketMat = new T.MeshStandardMaterial({ color: PROTAGONIST_PROFILE.jacketColor, roughness: 0.72 });
  const ahmedShirtMat = new T.MeshStandardMaterial({ color: PROTAGONIST_PROFILE.shirtColor, roughness: 0.65 });
  const ahmedTrousersMat = new T.MeshStandardMaterial({ color: PROTAGONIST_PROFILE.trousersColor, roughness: 0.8 });

  // variant = 1 gives masculine proportions + full-length sleeves in beige jacket material
  const playerBase: EverydayResident = createEverydayResident(p, ahmedJacketMat, 1, { skirt: false });
  const playerRig: ArticulatedRig = playerBase;
  playerRig.group.name = 'AdventurePlayerAvatar';

  // Crisp white inner shirt front + open beige jacket lapels & marigold lapel pin
  box(playerRig.torso, ahmedShirtMat, 0, 1.11, 0.096, 0.115, 0.37, 0.024);
  for (const side of [-1, 1]) {
    const lapel = box(playerRig.torso, ahmedJacketMat, side * 0.068, 1.12, 0.104, 0.036, 0.36, 0.022);
    lapel.rotation.z = side * 0.08;
  }
  ball(playerRig.torso, p.orange, -0.072, 1.23, 0.116, 0.018);

  // Coordinated dark trousers on pelvis, thighs, and shins
  const ahmedBelt = new T.Mesh(
    new T.CylinderGeometry(0.148, 0.15, 0.05, 14),
    ahmedTrousersMat
  );
  ahmedBelt.position.set(0, 0.875, 0);
  playerRig.torso.add(ahmedBelt);
  for (const leg of playerRig.legs) {
    leg.traverse(ch => {
      if ((ch as T.Mesh).isMesh && ch.position.y > -0.38) {
        (ch as T.Mesh).material = ahmedTrousersMat;
      }
    });
  }

  // Warm Hip-Satchel & Brass Lantern Orb (gives warm silhouette from behind on dark streets)
  const hipLantern = new T.Group();
  hipLantern.position.set(-0.15, 0.88, -0.06);
  box(hipLantern, p.wood, 0, 0, 0, 0.08, 0.09, 0.06);
  ball(hipLantern, p.flame, 0, -0.06, 0.02, 0.034);
  playerRig.torso.add(hipLantern);

  // Visible carried item orb attached to right forearm/hand
  const carriedProp = new T.Group();
  carriedProp.position.set(0, -0.22, 0.12);
  carriedProp.visible = false;
  ball(carriedProp, p.orange, 0, 0, 0, 0.075);
  ball(carriedProp, p.gold, 0, 0.05, 0, 0.04);
  playerRig.elbows[1].add(carriedProp);

  livingLayer.add(playerRig.group);

  // Player Physics & Camera State
  const playerPos = new T.Vector3(0, 0, -6.5);
  const playerVel = new T.Vector3(0, 0, 0);
  let playerYaw = Math.PI;
  let camYaw = Math.PI;
  let camPitch = -0.14;
  let camDistCurrent = 3.05;
  let grounded = true;
  let coyoteTimer = 0;
  let landingTimer = 0;
  let actionAnimTimer = 0;
  let actionAnimKind: PlayerAnimState = 'idle';
  let gaitPhase = 0;
  let currentRealm: 'living' | 'afterlife' = 'living';
  let activeStateRef: any = null;
  let activeCheckpointPad = 0;
  let rhythmStageEnergy = 0;
  let forceCelebrate = false;

  // Input state owned cleanly when Adventure Mode is active
  const heldKeys = new Set<string>();
  let sprintToggled = false;
  let jumpQueued = false;
  const virtualStick = { x: 0, y: 0 };
  let pointerDrag: { id: number; x: number; y: number } | null = null;

  // ---- 2. Named 3D NPCs & Floating Quest Beacons ------------------------------------------
  const npcEntries = new Map<
    string,
    {
      def: (typeof ADVENTURE_NPCS)[number];
      rig: ArticulatedRig;
      beacon: T.Mesh;
      baseYaw: number;
      currentYaw: number;
    }
  >();

  const beaconGeo = new T.OctahedronGeometry(0.11, 0);
  const beaconGoldMat = new T.MeshBasicMaterial({ color: '#ffd166', toneMapped: false });
  const beaconTealMat = new T.MeshBasicMaterial({ color: '#2dd4bf', toneMapped: false });

  // Coordinated wardrobe materials for the 6 film teammates
  const filmWardrobeMats: Record<string, { top: T.Material; bottom?: T.Material; inner?: T.Material }> = {
    mokhles: {
      top: new T.MeshStandardMaterial({ color: '#1f2430', roughness: 0.78 }),
      bottom: new T.MeshStandardMaterial({ color: '#141821', roughness: 0.82 }),
      inner: new T.MeshStandardMaterial({ color: '#334155', roughness: 0.75 }),
    },
    maya: {
      top: new T.MeshStandardMaterial({ color: '#9f2b48', roughness: 0.72 }),
      bottom: new T.MeshStandardMaterial({ color: '#1e1b38', roughness: 0.8 }),
      inner: new T.MeshStandardMaterial({ color: '#fde68a', roughness: 0.68 }),
    },
    omar: {
      top: new T.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.62 }), // Crisp white outer shirt!
      bottom: new T.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 }),
      inner: new T.MeshStandardMaterial({ color: '#1e293b', roughness: 0.74 }),
    },
    hazem: {
      top: new T.MeshStandardMaterial({ color: '#164e63', roughness: 0.72 }),
      bottom: new T.MeshStandardMaterial({ color: '#172554', roughness: 0.82 }),
      inner: new T.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.68 }),
    },
    sara: {
      top: new T.MeshStandardMaterial({ color: '#312e81', roughness: 0.72 }),
      bottom: new T.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.82 }),
      inner: new T.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.68 }),
    },
    malek: {
      top: new T.MeshStandardMaterial({ color: '#17153b', roughness: 0.74 }),
      bottom: new T.MeshStandardMaterial({ color: '#0f172a', roughness: 0.82 }),
      inner: new T.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 }),
    },
  };

  for (const npc of ADVENTURE_NPCS) {
    const customW = filmWardrobeMats[npc.id];
    const mat = customW?.top ?? (p as any)[npc.paletteRole] ?? p.orange;
    let rig: ArticulatedRig;
    if (npc.calavera) {
      rig = person(p, mat, Boolean(npc.hat), npc.variant);
      // Expressive joyful calavera eye sparkles & warm marigold smile accent (non-horror, celebratory!)
      const eyeGlowMat = new T.MeshBasicMaterial({ color: '#fde047' });
      ball(rig.head, eyeGlowMat, -0.036, 0.02, 0.106, 0.011);
      ball(rig.head, eyeGlowMat, 0.036, 0.02, 0.106, 0.011);
      ball(rig.head, p.orange, -0.068, -0.01, 0.088, 0.014);
      ball(rig.head, p.orange, 0.068, -0.01, 0.088, 0.014);
    } else {
      // Force odd long-sleeve masculine variant for male film hosts & even long-sleeve variant=2 for Maya/Sara
      const effVariant =
        npc.id === 'mokhles' || npc.id === 'omar' || npc.id === 'hazem' || npc.id === 'malek'
          ? 1
          : npc.id === 'maya' || npc.id === 'sara'
            ? 2
            : npc.variant;
      rig = createEverydayResident(p, mat, effVariant, { skirt: npc.feminine });
      if (customW?.inner) {
        box(rig.torso, customW.inner, 0, 1.11, 0.096, 0.105, 0.35, 0.022);
      }
      if (customW?.bottom) {
        for (const leg of rig.legs) {
          leg.traverse(ch => {
            if ((ch as T.Mesh).isMesh && ch.position.y > -0.38) {
              (ch as T.Mesh).material = customW.bottom!;
            }
          });
        }
      }
    }
    rig.group.name = `AdventureNPC_${npc.id}`;
    rig.group.position.set(npc.position[0], npc.position[1], npc.position[2]);
    rig.group.rotation.y = npc.yaw;

    // Handcrafted character props for visual personality in close-ups & film shots
    if (npc.id === 'emiliano') {
      const guitar = new T.Group();
      // Figure-8 cedar acoustic guitar body, soundhole rosette, neck & headstock
      cylinder(guitar, p.woodLight, 0, -0.06, 0.16, 0.135, 0.065).rotation.x = Math.PI / 2;
      cylinder(guitar, p.woodLight, 0, 0.09, 0.16, 0.105, 0.065).rotation.x = Math.PI / 2;
      cylinder(guitar, p.dark, 0, 0.04, 0.195, 0.042, 0.01).rotation.x = Math.PI / 2;
      const rosette = new T.Mesh(new T.TorusGeometry(0.048, 0.007, 6, 14), p.gold);
      rosette.position.set(0, 0.04, 0.198);
      guitar.add(rosette);
      box(guitar, p.wood, 0, 0.31, 0.16, 0.038, 0.34, 0.028);
      box(guitar, p.gold, 0, 0.49, 0.16, 0.052, 0.07, 0.03);
      guitar.position.set(0.03, 1.03, 0.04);
      guitar.rotation.z = -0.58;
      rig.torso.add(guitar);
    } else if (npc.id === 'rosa') {
      const basket = new T.Group();
      cylinder(basket, p.woodLight, 0, 0, 0.22, 0.12, 0.11);
      ball(basket, p.orange, -0.04, 0.07, 0.22, 0.055);
      ball(basket, p.yellow, 0.05, 0.08, 0.21, 0.05);
      ball(basket, p.orange, 0, 0.09, 0.25, 0.048);
      basket.position.set(0, 0.92, 0.04);
      rig.torso.add(basket);
    } else if (npc.id === 'diego') {
      const tray = new T.Group();
      box(tray, p.wood, 0, 0, 0.23, 0.28, 0.02, 0.18);
      ball(tray, p.bread, -0.06, 0.045, 0.23, 0.055, 0.038, 0.055);
      ball(tray, p.bread, 0.06, 0.045, 0.23, 0.055, 0.038, 0.055);
      tray.position.set(0, 0.94, 0.02);
      rig.torso.add(tray);
    } else if (npc.id === 'sofia' || npc.id === 'ines') {
      const alebrije = new T.Group();
      ball(alebrije, p.paperTeal, 0, 0, 0.22, 0.052, 0.038, 0.075);
      ball(alebrije, p.pink, 0, 0.04, 0.27, 0.034);
      box(alebrije, p.gold, -0.06, 0.03, 0.22, 0.065, 0.012, 0.045).rotation.z = 0.42;
      box(alebrije, p.gold, 0.06, 0.03, 0.22, 0.065, 0.012, 0.045).rotation.z = -0.42;
      alebrije.position.set(0.08, 0.95, 0.02);
      rig.torso.add(alebrije);
    } else if (npc.id === 'prof-javier') {
      const astrolabe = new T.Mesh(new T.TorusGeometry(0.085, 0.012, 6, 16), p.gold);
      astrolabe.position.set(0.14, 1.02, 0.16);
      rig.torso.add(astrolabe);
    } else if (npc.id === 'mokhles') {
      // Tri-fold brochure & rolled invitation poster in hand
      const brochureProp = new T.Group();
      box(brochureProp, p.cream, -0.05, 0, 0.2, 0.11, 0.16, 0.012).rotation.y = 0.25;
      box(brochureProp, p.orange, 0.05, 0, 0.2, 0.11, 0.16, 0.012).rotation.y = -0.25;
      brochureProp.position.set(0.08, 0.98, 0.02);
      rig.torso.add(brochureProp);
    } else if (npc.id === 'maya') {
      // Warm altar candle & marigold wreath
      const mayaCandle = new T.Group();
      cylinder(mayaCandle, p.cream, 0, 0, 0.2, 0.028, 0.11);
      ball(mayaCandle, p.flame, 0, 0.075, 0.2, 0.026);
      mayaCandle.position.set(0.1, 0.96, 0.02);
      rig.torso.add(mayaCandle);
    } else if (npc.id === 'omar') {
      // Anatomical bone & chemistry flask prop
      const sciProp = new T.Group();
      cylinder(sciProp, p.cream, -0.08, 0, 0.2, 0.016, 0.18).rotation.z = 0.45;
      cylinder(sciProp, p.paperTeal, 0.09, -0.02, 0.2, 0.036, 0.09);
      sciProp.position.set(0, 0.98, 0.02);
      rig.torso.add(sciProp);
    } else if (npc.id === 'hazem') {
      // Golden parabolic arch caliper & Task Sheet 2 board
      const archProp = new T.Group();
      const miniParabola = new T.Mesh(new T.TorusGeometry(0.09, 0.012, 6, 16, Math.PI), p.gold);
      miniParabola.position.set(0.1, 1.0, 0.2);
      archProp.add(miniParabola);
      rig.torso.add(archProp);
    } else if (npc.id === 'sara') {
      // International festival microphone
      const micProp = new T.Group();
      cylinder(micProp, p.iron, 0.11, 0.98, 0.2, 0.012, 0.14).rotation.x = 0.35;
      ball(micProp, p.gold, 0.11, 1.05, 0.22, 0.024);
      rig.torso.add(micProp);
    } else if (npc.id === 'malek') {
      // Radiant portal guardian lantern
      const portalLantern = new T.Group();
      box(portalLantern, p.gold, 0.14, 0.96, 0.2, 0.09, 0.13, 0.09);
      ball(portalLantern, p.flame, 0.14, 0.96, 0.2, 0.042);
      rig.torso.add(portalLantern);
    }

    // Subtle ground marigold ring beneath each named character
    const footHalo = new T.Mesh(
      new T.RingGeometry(0.32, 0.42, 18),
      new T.MeshBasicMaterial({ color: '#ffb703', side: T.DoubleSide, transparent: true, opacity: 0.34 })
    );
    footHalo.rotation.x = -Math.PI / 2;
    footHalo.position.y = 0.02;
    rig.group.add(footHalo);

    const beacon = new T.Mesh(beaconGeo, beaconGoldMat);
    beacon.position.set(0, 2.22, 0);
    rig.group.add(beacon);

    if (npc.world === 'afterlife') {
      afterlifeLayer.add(rig.group);
    } else {
      livingLayer.add(rig.group);
    }

    npcEntries.set(npc.id, {
      def: npc,
      rig,
      beacon,
      baseYaw: npc.yaw,
      currentYaw: npc.yaw,
    });
  }

  // ---- 3. Physical 3-Tier Courtyard Ofrenda ([-13.5, 0, -27.5]) ---------------------------
  const ofrendaRoot = new T.Group();
  ofrendaRoot.name = 'AdventureCourtyardOfrenda';
  ofrendaRoot.position.set(-13.5, 0, -27.5);
  ofrendaRoot.rotation.y = Math.PI; // Face the open courtyard plaza (z = -29.2)
  livingLayer.add(ofrendaRoot);

  // 3-tier altar structure + lush cempasúchil petal carpet, marigold arch & vigil candles
  const petalRug = new T.Mesh(
    new T.PlaneGeometry(2.6, 2.4),
    new T.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.42, side: T.DoubleSide })
  );
  petalRug.rotation.x = -Math.PI / 2;
  petalRug.position.set(0, 0.015, 0.65);
  ofrendaRoot.add(petalRug);
  bouquet(ofrendaRoot, p, -1.08, 0, 0.45, 0.48);
  bouquet(ofrendaRoot, p, 1.08, 0, 0.45, 0.48);
  candle(ofrendaRoot, p, -0.92, 0.02, 1.15, 0.22);
  candle(ofrendaRoot, p, 0.92, 0.02, 1.15, 0.22);

  box(ofrendaRoot, p.wood, 0, 0.32, 0, 1.85, 0.64, 1.05);
  box(ofrendaRoot, p.cloth, 0, 0.34, 0, 1.9, 0.62, 1.09);
  box(ofrendaRoot, p.purple, 0, 0.78, -0.14, 1.44, 0.33, 0.70);
  box(ofrendaRoot, p.gold, 0, 0.95, -0.14, 1.46, 0.04, 0.72);
  box(ofrendaRoot, p.pink, 0, 1.12, -0.26, 0.94, 0.29, 0.44);
  // Traditional Arco de Cempasúchil crowning the top tier
  for (let aIdx = 0; aIdx <= 10; aIdx++) {
    const ang = (aIdx / 10) * Math.PI;
    const ax = Math.cos(ang) * 0.68;
    const ay = 1.24 + Math.sin(ang) * 0.58;
    ball(ofrendaRoot, aIdx % 2 === 0 ? p.orange : p.yellow, ax, ay, -0.28, 0.095);
  }
  candle(ofrendaRoot, p, -0.76, 0.65, 0.34, 0.24);
  candle(ofrendaRoot, p, 0.76, 0.65, 0.34, 0.24);
  candle(ofrendaRoot, p, -0.56, 0.96, -0.02, 0.2);
  candle(ofrendaRoot, p, 0.56, 0.96, -0.02, 0.2);

  // 6 individual physical offering meshes on the altar
  const ofrendaPlacedMeshes = new Map<string, T.Object3D>();
  for (const item of OFRENDA_ITEMS) {
    const slot = new T.Group();
    slot.position.set(item.altarOffset[0], item.altarOffset[1], item.altarOffset[2]);
    slot.visible = false;
    if (item.id === 'ofrenda_photo') {
      box(slot, p.gold, 0, 0.16, 0, 0.34, 0.42, 0.05);
      box(slot, p.cream, 0, 0.16, 0.028, 0.26, 0.34, 0.015);
    } else if (item.id === 'ofrenda_marigolds') {
      bouquet(slot, p, 0, -0.08, 0, 0.28);
    } else if (item.id === 'ofrenda_bread') {
      cylinder(slot, p.terra, 0, 0.02, 0, 0.22, 0.04);
      ball(slot, p.bread, 0, 0.11, 0, 0.18, 0.11, 0.18);
      ball(slot, p.icing, 0, 0.2, 0, 0.045);
    } else if (item.id === 'ofrenda_skull') {
      const miniSkull = calavera(p, true);
      miniSkull.scale.setScalar(0.11);
      miniSkull.position.set(0, 0.14, 0);
      slot.add(miniSkull);
    } else if (item.id === 'ofrenda_letter') {
      const letter = box(slot, p.cream, 0, 0.04, 0, 0.26, 0.02, 0.18);
      letter.rotation.y = 0.22;
      ball(slot, p.pink, 0, 0.055, 0, 0.025);
    } else {
      // Guitar keepsake
      box(slot, p.woodLight, 0, 0.07, 0, 0.16, 0.22, 0.05);
      ball(slot, p.gold, 0, 0.12, 0.03, 0.035);
    }
    ofrendaRoot.add(slot);
    ofrendaPlacedMeshes.set(item.id, slot);
  }

  // World pickup meshes for the 4 non-quest-reward Ofrenda items
  const ofrendaPickupMeshes = new Map<string, T.Group>();
  for (const item of OFRENDA_ITEMS) {
    if (item.questSource) continue; // Awarded directly by Rosa & Diego quests
    const g = new T.Group();
    g.position.set(item.pickupPosition[0], item.pickupPosition[1], item.pickupPosition[2]);
    cylinder(g, p.gold, 0, -0.25, 0, 0.22, 0.05);
    ball(g, p.orange, 0, 0.05, 0, 0.13);
    ball(g, p.flame, 0, 0.24, 0, 0.055);
    livingLayer.add(g);
    ofrendaPickupMeshes.set(item.id, g);
  }

  // ---- 4. World Interactables & Collectibles Meshes ---------------------------------------
  let miniBridgeCar: T.Group | null = null;
  const whiteStoneMat = new T.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.68 });
  const warmRiserMat = new T.MeshBasicMaterial({ color: '#ffbf47' });
  const glazedDoorMat = new T.MeshBasicMaterial({ color: '#ffe599', transparent: true, opacity: 0.72 });

  const interactableMeshes = new Map<string, T.Group>();
  for (const inter of WORLD_INTERACTABLES) {
    if (inter.type === 'ofrenda') continue; // Built above
    const g = new T.Group();
    g.position.set(inter.position[0], inter.position[1], inter.position[2]);
    if (inter.type === 'pickup') {
      const col = inter.questId === 'q3_flowers' ? p.orange : p.yellow;
      ball(g, col, 0, 0.14, 0, 0.16);
      ball(g, p.flame, 0, 0.34, 0, 0.05);
    } else if (inter.type === 'switch') {
      cylinder(g, p.iron, 0, 0.55, 0, 0.09, 1.1);
      ball(g, p.window, 0, 1.18, 0, 0.15);
    } else if (inter.type === 'invitation') {
      cylinder(g, p.wood, 0, 0.52, 0, 0.14, 1.04);
      box(g, p.gold, 0, 1.08, 0, 0.48, 0.06, 0.36);
      box(g, p.cream, 0, 1.13, 0, 0.38, 0.02, 0.28);
    } else if (inter.type === 'poster-arch') {
      // 00:22 MV Hyde Park White Angled Architectural Arch + Invitation Poster
      const pierL = box(g, whiteStoneMat, -0.58, 1.32, 0, 0.24, 2.64, 0.32);
      pierL.rotation.z = -0.14;
      const pierR = box(g, whiteStoneMat, 0.58, 1.42, 0, 0.24, 2.84, 0.32);
      pierR.rotation.z = -0.14;
      const lintel = box(g, whiteStoneMat, 0.02, 2.72, 0, 1.68, 0.24, 0.36);
      lintel.rotation.z = -0.11;
      box(g, warmRiserMat, 0, 0.04, 0, 1.52, 0.05, 0.42);
      const posterTex = buildPosterTexture({
        bg: '#1e1b4b',
        accent: '#fbbf24',
        badge: 'CLASS 10E · GROUP 2',
        title: 'Paths of Remembrance',
        lines: [
          'Día de los Muertos Vigil',
          'November 1–2 · Courtyard',
          'Ofrenda · Science · Math',
          'French & Afterlife Concert',
          'Interactive Brochure →',
        ],
      });
      const posterPlane = new T.Mesh(
        new T.PlaneGeometry(0.56, 0.76),
        new T.MeshBasicMaterial({ map: posterTex, side: T.DoubleSide })
      );
      posterPlane.position.set(-0.32, 1.48, 0.18);
      posterPlane.rotation.z = -0.06;
      g.add(posterPlane);
      g.rotation.y = -0.55;
    } else if (inter.type === 'science-poster') {
      // 02:19 Omar's A3 Science Poster Stand + 206-Bone Calavera & Joint Model
      cylinder(g, p.wood, -0.32, 0.85, -0.12, 0.035, 1.7).rotation.z = -0.1;
      cylinder(g, p.wood, 0.32, 0.85, -0.12, 0.035, 1.7).rotation.z = 0.1;
      box(g, whiteStoneMat, 0, 1.32, 0, 0.92, 0.72, 0.05);
      const sciTex = buildPosterTexture({
        bg: '#0f172a',
        accent: '#2dd4bf',
        badge: 'BIOLOGY & CHEMISTRY',
        title: '206 Living Bones',
        lines: [
          '16 Labelled Skeletal Parts',
          'Hinge · Ball & Socket · Pivot',
          'Biceps / Triceps Pairs',
          'Ca₁₀(PO₄)₆(OH)₂ + Collagen',
          'CH₂O Protein Cross-Linking',
        ],
      });
      const sciPlane = new T.Mesh(
        new T.PlaneGeometry(0.84, 0.64),
        new T.MeshBasicMaterial({ map: sciTex, side: T.DoubleSide })
      );
      sciPlane.position.set(0, 1.32, 0.032);
      g.add(sciPlane);
      const modelSkull = calavera(p, true);
      modelSkull.scale.setScalar(0.11);
      modelSkull.position.set(0, 1.82, 0);
      g.add(modelSkull);
      g.rotation.y = 0.35;
    } else if (inter.type === 'math-car-bridge') {
      // 03:04–03:59 Hazem's Mathematics Poster + Animated 3D Six-Function Bridge Car Display
      box(g, whiteStoneMat, 0, 0.44, 0, 1.56, 0.88, 0.56);
      box(g, warmRiserMat, 0, 0.9, 0, 1.6, 0.04, 0.6);
      // 6-piece piecewise bridge miniature ribbon (x ∈ [0..24] mapped to [-0.68..0.68])
      const trackPts: T.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const xModel = (i / 48) * 24;
        const { height } = measureBridge(xModel);
        trackPts.push(new T.Vector3(-0.68 + (xModel / 24) * 1.36, 0.95 + height * 0.085, 0));
      }
      const trackTube = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(trackPts), 48, 0.024, 6, false),
        new T.MeshBasicMaterial({ color: '#fbbf24' })
      );
      g.add(trackTube);
      // Animated miniature Festival Roadster
      const car = new T.Group();
      box(car, p.orange, 0, 0.035, 0, 0.14, 0.042, 0.075);
      box(car, p.cream, -0.01, 0.068, 0, 0.075, 0.032, 0.062);
      ball(car, warmRiserMat, 0.072, 0.038, 0.022, 0.012);
      ball(car, warmRiserMat, 0.072, 0.038, -0.022, 0.012);
      car.position.set(-0.68, 0.96, 0);
      g.add(car);
      miniBridgeCar = car;
      // Upright Task Sheet 2 Mathematics Poster board behind the track
      box(g, whiteStoneMat, 0, 1.52, -0.22, 0.98, 0.72, 0.04);
      const mathTex = buildPosterTexture({
        bg: '#172554',
        accent: '#f59e0b',
        badge: 'TASK SHEET 2 · MATH',
        title: 'Six-Function Bridge',
        lines: [
          'f₁: y = 0.5x  [0, 4]',
          'f₂: y = -0.5(x-6)²+4  [4, 8]',
          'f₃: y = -0.25x+4  [8, 12]',
          'f₄: y = -0.5(x-14)²+3 [12,16]',
          'f₅, f₆ → Goal (24, 2) ✓',
        ],
      });
      const mathPlane = new T.Mesh(
        new T.PlaneGeometry(0.9, 0.64),
        new T.MeshBasicMaterial({ map: mathTex, side: T.DoubleSide })
      );
      mathPlane.position.set(0, 1.52, -0.19);
      g.add(mathPlane);
      g.rotation.y = 0.18;
    } else if (inter.type === 'french-pavilion') {
      // 04:34 Sara's International French Conversation & German Cultural Stand
      box(g, whiteStoneMat, -0.52, 1.15, 0, 0.14, 2.3, 0.18);
      box(g, whiteStoneMat, 0.52, 1.15, 0, 0.14, 2.3, 0.18);
      box(g, whiteStoneMat, 0, 2.32, 0, 1.24, 0.16, 0.22);
      const frTex = buildPosterTexture({
        bg: '#1e1b4b',
        accent: '#a855f7',
        badge: 'FRANÇAIS · DEUTSCH',
        title: 'Voix de la Fête',
        lines: [
          '« Que voyez-vous sur',
          'les offrandes ? »',
          'Polite « vous » & respect',
          'Des roses d’Inde · Bougies',
          '+ German Oma Showcase',
        ],
      });
      const frPlane = new T.Mesh(
        new T.PlaneGeometry(0.86, 1.08),
        new T.MeshBasicMaterial({ map: frTex, side: T.DoubleSide })
      );
      frPlane.position.set(0, 1.38, 0.04);
      g.add(frPlane);
      g.rotation.y = 0.68;
    } else if (inter.type === 'workshop') {
      box(g, p.woodLight, 0, 0.42, 0, 1.25, 0.84, 0.68);
      box(g, p.pink, -0.25, 0.86, 0, 0.38, 0.02, 0.28);
      box(g, p.paperTeal, 0.25, 0.86, 0, 0.38, 0.02, 0.28);
    } else if (inter.type === 'math-bridge') {
      cylinder(g, p.stone, 0, 0.54, 0, 0.24, 1.08);
      box(g, p.gold, 0, 1.12, 0, 0.58, 0.08, 0.44);
      ball(g, p.paperTeal, 0, 1.32, 0, 0.11);
    } else if (inter.type === 'memory') {
      // Distinct, richly furnished 3D Memory Vignette Shrines for each of the 4 Family Memories!
      if (inter.memoryId === 'mem_childhood') {
        // Handcrafted Vintage Bicycle + Framed Portrait Pedestal
        box(g, p.stone, 0, 0.06, 0, 1.35, 0.12, 0.85);
        const wBack = new T.Mesh(new T.TorusGeometry(0.24, 0.026, 8, 18), p.gold);
        wBack.position.set(-0.34, 0.36, 0);
        const wFront = new T.Mesh(new T.TorusGeometry(0.24, 0.026, 8, 18), p.gold);
        wFront.position.set(0.34, 0.36, 0);
        g.add(wBack, wFront);
        box(g, p.terra, 0, 0.5, 0, 0.56, 0.045, 0.045).rotation.z = 0.12;
        box(g, p.terra, -0.18, 0.56, 0, 0.045, 0.32, 0.045);
        box(g, p.wood, -0.2, 0.72, 0, 0.16, 0.05, 0.1);
        box(g, p.gold, 0.28, 0.64, 0, 0.04, 0.38, 0.04).rotation.z = -0.2;
        cylinder(g, p.woodLight, 0.38, 0.72, 0, 0.11, 0.13);
        ball(g, p.orange, 0.38, 0.81, 0, 0.075);
        candle(g, p, -0.52, 0.12, 0.26, 0.18);
      } else if (inter.memoryId === 'mem_tradition') {
        // Grandmother's Kitchen Table: Talavera bowl, copper cacao pot & Pan de Muerto
        box(g, p.wood, 0, 0.38, 0, 1.15, 0.76, 0.72);
        box(g, p.cloth, 0, 0.4, 0, 1.2, 0.74, 0.76);
        cylinder(g, p.blue, -0.24, 0.84, 0, 0.18, 0.12);
        ball(g, p.orange, -0.24, 0.92, 0, 0.11);
        cylinder(g, p.terra, 0.24, 0.88, -0.06, 0.12, 0.22);
        box(g, p.woodLight, 0.26, 1.04, -0.06, 0.025, 0.22, 0.025).rotation.z = 0.22;
        ball(g, p.bread, 0.04, 0.83, 0.18, 0.13, 0.08, 0.13);
        candle(g, p, -0.44, 0.78, 0.22, 0.18);
      } else if (inter.memoryId === 'mem_music') {
        // Resonant Cedar Guitar on Velvet Stand & Candle Table
        cylinder(g, p.wood, 0, 0.05, 0, 0.55, 0.1);
        box(g, p.iron, 0, 0.48, -0.08, 0.06, 0.82, 0.06);
        cylinder(g, p.woodLight, 0, 0.46, 0.04, 0.21, 0.09).rotation.x = Math.PI / 2;
        cylinder(g, p.woodLight, 0, 0.68, 0.04, 0.16, 0.09).rotation.x = Math.PI / 2;
        box(g, p.wood, 0, 1.02, 0.04, 0.055, 0.46, 0.04);
        const halo = new T.Mesh(new T.TorusGeometry(0.32, 0.018, 6, 20), p.gold);
        halo.position.set(0, 0.62, -0.02);
        g.add(halo);
        candle(g, p, -0.36, 0.1, 0.22, 0.2);
        candle(g, p, 0.36, 0.1, 0.22, 0.2);
      } else {
        // Luminous Keepsake Lectern & Open Family Letter at El Mirador
        cylinder(g, p.stone, 0, 0.06, 0, 0.52, 0.12);
        cylinder(g, p.gold, 0, 0.56, 0, 0.14, 0.92);
        const desk = box(g, p.wood, 0, 1.04, 0, 0.64, 0.06, 0.46);
        desk.rotation.x = 0.35;
        const pageL = box(g, p.cream, -0.14, 1.08, 0.02, 0.24, 0.02, 0.34);
        pageL.rotation.x = 0.35;
        const pageR = box(g, p.cream, 0.14, 1.08, 0.02, 0.24, 0.02, 0.34);
        pageR.rotation.x = 0.35;
        ball(g, p.flame, 0, 1.32, 0, 0.095);
      }
    } else if (inter.type === 'rhythm-stage') {
      // Grand Opera Concert Stage Apron Spotlights, Mic Stand & Beat Ring
      const stageRing = new T.Mesh(
        new T.RingGeometry(0.95, 1.22, 28),
        new T.MeshBasicMaterial({ color: '#ffae22', side: T.DoubleSide, transparent: true, opacity: 0.65 })
      );
      stageRing.rotation.x = -Math.PI / 2;
      stageRing.position.y = 0.03;
      g.add(stageRing);
      cylinder(g, p.gold, 0, 0.04, 0, 0.72, 0.06);
      cylinder(g, p.iron, 0, 0.68, 0, 0.035, 1.3);
      ball(g, p.flame, 0, 1.36, 0, 0.09);
      bouquet(g, p, -1.35, 0, 0.2, 0.52);
      bouquet(g, p, 1.35, 0, 0.2, 0.52);
    } else if (inter.type === 'portal-return') {
      box(g, p.gold, -0.95, 1.2, 0, 0.18, 2.4, 0.18);
      box(g, p.gold, 0.95, 1.2, 0, 0.18, 2.4, 0.18);
      box(g, p.orange, 0, 2.45, 0, 2.15, 0.22, 0.22);
    }

    if (inter.world === 'afterlife') {
      afterlifeLayer.add(g);
    } else {
      livingLayer.add(g);
    }
    interactableMeshes.set(inter.id, g);
  }

  const collectibleMeshes = new Map<string, T.Group>();
  for (const col of OPTIONAL_COLLECTIBLES) {
    const g = new T.Group();
    g.position.set(col.position[0], col.position[1], col.position[2]);
    const ring = new T.Mesh(new T.TorusGeometry(0.14, 0.035, 8, 16), p.gold);
    ring.position.y = 0.25;
    g.add(ring);
    ball(g, p.orange, 0, 0.25, 0, 0.07);
    if (col.world === 'afterlife') afterlifeLayer.add(g);
    else livingLayer.add(g);
    collectibleMeshes.set(col.id, g);
  }

  // ---- 5. Physical Festival Readiness World Transformations (25%, 50%, 75%, 100%) ---------
  const readiness25Group = new T.Group();
  readiness25Group.visible = false;
  bouquet(readiness25Group, p, -25.0, 0, -28.6, 0.55);
  bouquet(readiness25Group, p, -28.2, 0, -26.2, 0.55);
  bouquet(readiness25Group, p, -1.8, 0, -38.8, 0.6);
  bouquet(readiness25Group, p, 3.8, 0, -38.8, 0.6);
  livingLayer.add(readiness25Group);

  const readiness50Group = new T.Group();
  readiness50Group.visible = false;
  box(readiness50Group, p.woodLight, 0.2, 0.42, -41.5, 1.5, 0.84, 0.8);
  ball(readiness50Group, p.bread, -0.25, 0.92, -41.5, 0.2, 0.12, 0.2);
  ball(readiness50Group, p.bread, 0.28, 0.92, -41.5, 0.2, 0.12, 0.2);
  cylinder(readiness50Group, p.terra, 0.0, 0.96, -41.3, 0.1, 0.22);
  livingLayer.add(readiness50Group);

  // 75%: Custom 3D Papel Picado overhead banners strung across Main Plaza
  const readiness75Group = new T.Group();
  readiness75Group.visible = false;
  let papelTexture = buildPapelPicadoTexture({
    paletteId: 'marigold-indigo',
    patternId: 'calavera-joy',
    colorModeId: 'rgb-24',
  });
  const papelBannerMat = new T.MeshStandardMaterial({
    map: papelTexture,
    transparent: true,
    alphaTest: 0.2,
    side: T.DoubleSide,
    roughness: 0.72,
  });
  const bannerFlagGeo = new T.PlaneGeometry(0.68, 0.52);
  const bannerFlags: T.Mesh[] = [];
  for (const zRow of [-38.5, -42.5]) {
    for (let i = 0; i < 9; i++) {
      const x = -3.6 + i * 0.9;
      const sag = Math.sin((i / 8) * Math.PI) * 0.28;
      const flag = new T.Mesh(bannerFlagGeo, papelBannerMat);
      flag.position.set(x, 4.15 - sag, zRow);
      readiness75Group.add(flag);
      bannerFlags.push(flag);
    }
  }
  livingLayer.add(readiness75Group);

  // 100%: Illuminated Festive Courtyard Lamps & Swirling Golden Petals
  const readiness100Group = new T.Group();
  readiness100Group.visible = false;
  const lampCoords: [number, number, number][] = [
    [-1.8, 3.3, -22.0],
    [1.8, 3.3, -22.0],
    [-14.5, 3.2, -28.0],
    [-11.5, 3.2, -28.0],
    [-2.5, 3.6, -40.5],
    [2.5, 3.6, -40.5],
  ];
  for (const [lx, ly, lz] of lampCoords) {
    ball(readiness100Group, p.flame, lx, ly, lz, 0.22, 0.28, 0.22);
  }
  livingLayer.add(readiness100Group);

  // ---- 6. Physical 3D Bridge of Destiny (Math Curves + 7 Walkable Platforms) --------------
  const bridgeGroup = new T.Group();
  bridgeGroup.name = 'BridgeOfDestiny3D';
  livingLayer.add(bridgeGroup);

  // 3D Coordinate Axes & Live Equation Display Frame at [51.2, 1.0, -10.8]
  const mathFrame = new T.Group();
  mathFrame.position.set(50.8, 0.95, -10.8);
  mathFrame.rotation.y = 0.45;
  bridgeGroup.add(mathFrame);
  // X and Y axes
  box(mathFrame, p.cream, 1.5, 0, 0, 3.2, 0.04, 0.04);
  box(mathFrame, p.cream, 0, 1.2, 0, 0.04, 2.5, 0.04);
  const xLabel = sign(mathFrame, 'x-axis (span)', 2.8, -0.22, 0, 0.85, 0.24);
  xLabel.scale.setScalar(0.5);
  const yLabel = sign(mathFrame, 'y-axis (height)', -0.45, 2.35, 0, 0.95, 0.24);
  yLabel.scale.setScalar(0.5);

  const vertexMarker = ball(mathFrame, p.gold, 1.5, 1.6, 0, 0.11);
  const symmetryAxis = box(mathFrame, p.paperTeal, 1.5, 0.8, 0, 0.025, 1.6, 0.025);
  const trajectoryOrb = ball(mathFrame, p.flame, 0.5, 0.8, 0, 0.09);

  let trajTube: T.Mesh | null = null;
  let archTube: T.Mesh | null = null;
  let linearRampMesh: T.Mesh | null = null;

  const previewTealMat = new T.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.68 });
  const lockedGoldMat = new T.MeshStandardMaterial({
    color: '#ffae22',
    emissive: '#ff7b00',
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  function rebuildMathCurves(bm: any) {
    const params = bm?.params ?? {
      trajA: -0.5,
      trajH: 6,
      trajK: 4,
      archA: -0.5,
      archH: 14,
      archK: 3,
      linM: 0.25,
      linB: -3,
    };

    // 1) Quadratic Trajectory Curve on mathFrame (scaled 0.32x for clear eye-level 3D inspection)
    if (trajTube) {
      mathFrame.remove(trajTube);
      trajTube.geometry.dispose();
    }
    const pts1: T.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = 2 + (i / 20) * 8;
      const y = T.MathUtils.clamp(params.trajA * (x - params.trajH) ** 2 + params.trajK, 0, 6);
      pts1.push(new T.Vector3((x - 2) * 0.36, y * 0.42, 0));
    }
    trajTube = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts1), 24, 0.045, 6, false),
      bm?.trajectory ? lockedGoldMat : previewTealMat
    );
    mathFrame.add(trajTube);
    const vx = (T.MathUtils.clamp(params.trajH, 2, 10) - 2) * 0.36;
    const vy = T.MathUtils.clamp(params.trajK, 0, 6) * 0.42;
    vertexMarker.position.set(vx, vy, 0);
    symmetryAxis.position.set(vx, vy * 0.5, 0);
    symmetryAxis.scale.y = Math.max(0.2, vy / 1.6);

    // 2) Full-scale 3D Parabolic Bridge Arch spanning under Pad 2..4 [x=56, z=-12..-19]
    if (archTube) {
      bridgeGroup.remove(archTube);
      archTube.geometry.dispose();
    }
    const ptsArch: T.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const xCourse = 12 + (i / 20) * 4;
      const yCourse = T.MathUtils.clamp(params.archA * (xCourse - params.archH) ** 2 + params.archK, -0.5, 6);
      const worldZ = -12.8 - ((xCourse - 12) / 4) * 6.0;
      const worldY = 1.6 + yCourse * 0.85;
      ptsArch.push(new T.Vector3(56.0, worldY, worldZ));
    }
    archTube = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(ptsArch), 24, 0.16, 8, false),
      bm?.arch ? lockedGoldMat : previewTealMat
    );
    bridgeGroup.add(archTube);

    // 3) Full-scale 3D Linear Ascent Ramp connecting Pad 4..6 [z=-18.8..-23.8]
    if (linearRampMesh) {
      bridgeGroup.remove(linearRampMesh);
      linearRampMesh.geometry.dispose();
    }
    const y16 = T.MathUtils.clamp(params.linM * 16 + params.linB, -1, 5);
    const y20 = T.MathUtils.clamp(params.linM * 20 + params.linB, -1, 5);
    const startY = 3.35 + y16 * 0.95;
    const endY = 4.35 + y20 * 0.95;
    const rampPts = [new T.Vector3(56.0, startY, -18.8), new T.Vector3(56.0, endY, -23.8)];
    linearRampMesh = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(rampPts), 8, 0.14, 6, false),
      bm?.linear ? lockedGoldMat : previewTealMat
    );
    bridgeGroup.add(linearRampMesh);
  }

  // 7 Physical Walkable 3D Platforms + Swirling Destiny Portal Vortex at Pad 6
  let portalVortexRing: T.Mesh | null = null;
  let portalInnerCore: T.Mesh | null = null;
  const platformMeshes = BRIDGE_MATH_CHALLENGES.platforms.map(pad => {
    const g = new T.Group();
    g.position.set(pad.x, pad.y, pad.z);
    box(g, p.gold, 0, -0.1, 0, pad.w, 0.2, pad.d);
    box(g, p.orange, 0, 0.01, 0, pad.w - 0.24, 0.04, pad.d - 0.24);
    if (pad.checkpoint) {
      ball(g, p.flame, -pad.w * 0.42, 0.22, 0, 0.08);
      ball(g, p.flame, pad.w * 0.42, 0.22, 0, 0.08);
    }
    if (pad.portalTrigger) {
      box(g, p.gold, -1.35, 1.45, -0.6, 0.22, 2.9, 0.22);
      box(g, p.gold, 1.35, 1.45, -0.6, 0.22, 2.9, 0.22);
      box(g, p.orange, 0, 2.95, -0.6, 2.95, 0.26, 0.26);
      portalVortexRing = new T.Mesh(
        new T.TorusGeometry(1.12, 0.09, 10, 28),
        new T.MeshBasicMaterial({ color: '#ffae22', toneMapped: false })
      );
      portalVortexRing.position.set(0, 1.55, -0.6);
      portalInnerCore = new T.Mesh(
        new T.CircleGeometry(1.02, 24),
        new T.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.38, side: T.DoubleSide })
      );
      portalInnerCore.position.set(0, 1.55, -0.6);
      g.add(portalVortexRing, portalInnerCore);
    }
    bridgeGroup.add(g);
    return { def: pad, group: g, currentX: pad.x };
  });

  // Choreographed Skeleton Stage Ensemble Dancers & Beat Spotlights at Grand Opera Stage
  const stageEnsembleGroup = new T.Group();
  stageEnsembleGroup.position.set(58.0, 82.54, -202.4);
  afterlifeLayer.add(stageEnsembleGroup);
  const stageDancers: ArticulatedRig[] = [
    person(p, p.pink, false, 2),
    person(p, p.paperTeal, false, 3),
  ];
  stageDancers[0].group.position.set(-4.2, 0, 0);
  stageDancers[1].group.position.set(4.2, 0, 0);
  stageEnsembleGroup.add(stageDancers[0].group, stageDancers[1].group);

  const stageBeatHalos: T.Mesh[] = [-3.2, 0, 3.2].map(xOff => {
    const beam = new T.Mesh(
      new T.ConeGeometry(1.35, 4.4, 14, 1, true),
      new T.MeshBasicMaterial({ color: '#ffae22', transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false })
    );
    beam.position.set(xOff, 2.2, 0.8);
    stageEnsembleGroup.add(beam);
    return beam;
  });

  // Joyful calavera eye sparkles on stage ensemble dancers + concentric beat-reactive stage rings
  for (const dRig of stageDancers) {
    const dEyeMat = new T.MeshBasicMaterial({ color: '#fde047' });
    ball(dRig.head, dEyeMat, -0.036, 0.02, 0.106, 0.011);
    ball(dRig.head, dEyeMat, 0.036, 0.02, 0.106, 0.011);
  }
  const stagePulseRings: T.Mesh[] = [1.5, 2.5].map((rad, idx) => {
    const ring = new T.Mesh(
      new T.RingGeometry(rad, rad + 0.14, 32),
      new T.MeshBasicMaterial({
        color: idx === 0 ? '#fbbf24' : '#f472b6',
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.35,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.04, 1.8);
    stageEnsembleGroup.add(ring);
    return ring;
  });

  // MV Hyde Park Overhead Festoon String Lights (1-draw-call InstancedMesh, 0 PointLights, y > 3.6m)
  const FESTOON_COUNT = 28;
  const festoonBulbs = new T.InstancedMesh(
    new T.SphereGeometry(0.055, 8, 8),
    new T.MeshBasicMaterial({ color: '#fde68a' }),
    FESTOON_COUNT
  );
  festoonBulbs.frustumCulled = false;
  {
    const dummy = new T.Object3D();
    for (let s = 0; s < 4; s++) {
      const zSpan = -9.5 - s * 7.2;
      for (let b = 0; b < 7; b++) {
        const u = b / 6;
        const x = T.MathUtils.lerp(-4.8, 4.8, u);
        const sag = 4 * u * (1 - u) * 0.42;
        dummy.position.set(x, 4.18 - sag, zSpan + (u - 0.5) * 1.4);
        dummy.updateMatrix();
        festoonBulbs.setMatrixAt(s * 7 + b, dummy.matrix);
      }
    }
    festoonBulbs.instanceMatrix.needsUpdate = true;
  }
  livingLayer.add(festoonBulbs);

  // 1-Draw-Call Marigold Petal Celebration Burst (fountains on station/offering completion)
  const BURST_PETAL_COUNT = 36;
  const burstMesh = new T.InstancedMesh(
    new T.PlaneGeometry(0.11, 0.075),
    new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }),
    BURST_PETAL_COUNT
  );
  burstMesh.visible = false;
  burstMesh.frustumCulled = false;
  const burstColors = [new T.Color('#f59e0b'), new T.Color('#fbbf24'), new T.Color('#fb7185'), new T.Color('#f97316')];
  const burstSeeds = Array.from({ length: BURST_PETAL_COUNT }, (_, i) => {
    burstMesh.setColorAt(i, burstColors[i % burstColors.length]);
    const angle = (i / BURST_PETAL_COUNT) * Math.PI * 2 + (i % 3) * 0.21;
    const speed = 1.15 + (i % 5) * 0.34;
    return {
      vx: Math.cos(angle) * speed,
      vy: 2.35 + (i % 4) * 0.48,
      vz: Math.sin(angle) * speed,
      spin: 2.4 + (i % 6) * 0.7,
    };
  });
  if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;
  livingLayer.add(burstMesh);
  let burstTimer = 0;
  const burstOrigin = new T.Vector3(0, 1, -18);
  const burstDummy = new T.Object3D();

  function triggerCelebrationBurst(pos?: [number, number, number]) {
    const target = pos ?? [playerPos.x, playerPos.y + 0.9, playerPos.z];
    burstOrigin.set(target[0], target[1], target[2]);
    burstTimer = 1.85;
    if (burstMesh.parent !== (currentRealm === 'afterlife' ? afterlifeLayer : livingLayer)) {
      (currentRealm === 'afterlife' ? afterlifeLayer : livingLayer).add(burstMesh);
    }
    burstMesh.visible = true;
  }

  // ---- 6b. Stylized MV Hyde Park Architecture & Hero Bridge Car ---------------------------
  const mvHydeParkGroup = new T.Group();
  mvHydeParkGroup.name = 'MVHydeParkContinuityLayer';
  livingLayer.add(mvHydeParkGroup);

  // 00:02 Illuminated Stone Stairs & Arrival Terrace (flanking arrival threshold x = ±3.55, z = -1.8..-5.0)
  for (const side of [-1, 1]) {
    const stairBank = new T.Group();
    stairBank.position.set(side * 3.62, 0, -3.4);
    for (let st = 0; st < 4; st++) {
      const sy = 0.09 + st * 0.18;
      const sz = 1.2 - st * 0.68;
      box(stairBank, whiteStoneMat, 0, sy * 0.5, sz, 0.92, sy, 0.66);
      box(stairBank, warmRiserMat, -side * 0.02, sy - 0.02, sz + 0.33, 0.88, 0.032, 0.03);
    }
    // Low limestone balustrade & cypress garden planter
    box(stairBank, whiteStoneMat, side * 0.38, 0.58, 0.1, 0.14, 0.95, 2.8);
    cylinder(stairBank, p.terra, -side * 0.18, 0.24, 1.55, 0.22, 0.44);
    cylinder(stairBank, p.green, -side * 0.18, 0.82, 1.55, 0.18, 0.85);
    mvHydeParkGroup.add(stairBank);
  }

  // 00:12 Nighttime Pedestrian Pathway: curved cream-stone low walls, warm bollards & glazed terrace doors
  for (const zMark of [-7.5, -13.5, -19.5]) {
    for (const side of [-1, 1]) {
      const xBollard = side * 3.24;
      // Warm architectural stone bollard
      box(mvHydeParkGroup, whiteStoneMat, xBollard, 0.38, zMark, 0.2, 0.76, 0.2);
      ball(mvHydeParkGroup, warmRiserMat, xBollard, 0.82, zMark, 0.085);
      // Curved stone garden border segment
      const wallSeg = box(mvHydeParkGroup, whiteStoneMat, side * 3.48, 0.28, zMark - 2.2, 0.22, 0.56, 2.8);
      wallSeg.rotation.y = side * 0.06;
    }
  }
  // Glazed French Terrace Doors with warm amber interior glow along courtyard & pavilion facades
  for (const [gx, gy, gz, ry] of [
    [-3.38, 1.22, -15.6, Math.PI / 2],
    [-14.8, 1.22, -23.9, 0],
    [35.2, 1.22, -36.8, 0],
  ] as [number, number, number, number][]) {
    const doorFrame = new T.Group();
    doorFrame.position.set(gx, gy, gz);
    doorFrame.rotation.y = ry;
    box(doorFrame, whiteStoneMat, 0, 0, 0, 1.52, 2.28, 0.12);
    box(doorFrame, glazedDoorMat, -0.32, -0.04, 0.07, 0.54, 1.96, 0.02);
    box(doorFrame, glazedDoorMat, 0.32, -0.04, 0.07, 0.54, 1.96, 0.02);
    mvHydeParkGroup.add(doorFrame);
  }

  // 01:43 White Stone Garden Arches framing Courtyard, Plaza Colonnade & Bridge Approach
  for (const [ax, az, rotY, spanW] of [
    [-8.6, -24.6, 0.35, 2.6],
    [7.6, -36.2, -0.25, 2.8],
    [56.0, -7.9, 0.0, 4.2],
  ] as [number, number, number, number][]) {
    const archG = new T.Group();
    archG.position.set(ax, 0, az);
    archG.rotation.y = rotY;
    box(archG, whiteStoneMat, -spanW * 0.5, 1.55, 0, 0.28, 3.1, 0.32);
    box(archG, whiteStoneMat, spanW * 0.5, 1.55, 0, 0.28, 3.1, 0.32);
    box(archG, whiteStoneMat, 0, 3.18, 0, spanW + 0.44, 0.26, 0.38);
    box(archG, warmRiserMat, 0, 3.03, 0, spanW - 0.1, 0.04, 0.16);
    bouquet(archG, p, -spanW * 0.5, 0, 0.24, 0.36);
    bouquet(archG, p, spanW * 0.5, 0, 0.24, 0.36);
    mvHydeParkGroup.add(archG);
  }

  // Hero 3D Festival Car for Shot 06 ("Mathematical Car Gameplay") driving along the 3D Bridge
  const heroBridgeCar = new T.Group();
  heroBridgeCar.visible = false;
  box(heroBridgeCar, p.orange, 0, 0.26, 0, 1.05, 0.28, 1.85);
  box(heroBridgeCar, whiteStoneMat, 0, 0.48, 0.08, 0.88, 0.24, 0.96);
  ball(heroBridgeCar, warmRiserMat, -0.36, 0.28, -0.94, 0.09);
  ball(heroBridgeCar, warmRiserMat, 0.36, 0.28, -0.94, 0.09);
  for (const [wx, wz] of [
    [-0.52, -0.58],
    [0.52, -0.58],
    [-0.52, 0.58],
    [0.52, 0.58],
  ]) {
    const wheel = cylinder(heroBridgeCar, p.dark, wx, 0.16, wz, 0.18, 0.12);
    wheel.rotation.z = Math.PI / 2;
  }
  livingLayer.add(heroBridgeCar);

  // ---- 6c. Section 5 Afterlife Architectural Trim & Interior Furnishings (0 PointLights) ---
  const afterlifePolishGroup = new T.Group();
  afterlifePolishGroup.name = 'AfterlifeContinuityPolish';
  afterlifeLayer.add(afterlifePolishGroup);

  // Warm marigold emissive promenade medallions along Arrival Terrace & Spirit Street
  for (const [mx, my, mz] of [
    [54.2, 82.04, -103.0],
    [61.8, 82.04, -103.0],
    [82.0, 82.08, -122.0],
    [86.5, 82.08, -136.0],
  ] as [number, number, number][]) {
    const med = new T.Mesh(
      new T.RingGeometry(0.45, 0.62, 20),
      new T.MeshBasicMaterial({ color: '#ffb703', side: T.DoubleSide, transparent: true, opacity: 0.46 })
    );
    med.rotation.x = -Math.PI / 2;
    med.position.set(mx, my, mz);
    afterlifePolishGroup.add(med);
  }
  // Extra storytelling interior display props inside Panadería & Galería alcoves
  const panaderiaShelf = new T.Group();
  panaderiaShelf.position.set(98.4, 82.055, -113.8);
  box(panaderiaShelf, p.wood, 0, 0.42, 0, 0.92, 0.84, 0.48);
  ball(panaderiaShelf, p.bread, -0.22, 0.9, 0, 0.14, 0.09, 0.14);
  ball(panaderiaShelf, p.bread, 0.22, 0.9, 0, 0.14, 0.09, 0.14);
  candle(panaderiaShelf, p, 0, 0.86, 0.14, 0.18);
  afterlifePolishGroup.add(panaderiaShelf);

  const galeriaPedestal = new T.Group();
  galeriaPedestal.position.set(98.2, 82.055, -145.6);
  cylinder(galeriaPedestal, p.stone, 0, 0.46, 0, 0.26, 0.92);
  ball(galeriaPedestal, p.paperTeal, 0, 1.04, 0, 0.14, 0.11, 0.2);
  ball(galeriaPedestal, p.pink, 0, 1.16, 0.08, 0.09);
  candle(galeriaPedestal, p, -0.22, 0.94, 0.12, 0.16);
  afterlifePolishGroup.add(galeriaPedestal);

  // Golden Cempasúchil Wayfinder Trail (guides player subtly toward active objective without clutter)
  const wayfinderGroup = new T.Group();
  const wayfinderMotes: T.Mesh[] = [];
  const moteGeo = new T.OctahedronGeometry(0.055, 0);
  const moteMat = new T.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.72, toneMapped: false });
  for (let i = 0; i < 10; i++) {
    const m = new T.Mesh(moteGeo, moteMat);
    m.visible = false;
    wayfinderGroup.add(m);
    wayfinderMotes.push(m);
  }
  livingLayer.add(wayfinderGroup);

  // Accessibility Steady Bridge safety deck (connecting all pads seamlessly when platformAssist is ON)
  const steadyAssistDeck = new T.Group();
  steadyAssistDeck.visible = false;
  for (let i = 0; i < BRIDGE_MATH_CHALLENGES.platforms.length - 1; i++) {
    const a = BRIDGE_MATH_CHALLENGES.platforms[i];
    const b = BRIDGE_MATH_CHALLENGES.platforms[i + 1];
    const midY = (a.y + b.y) / 2;
    const midZ = (a.z + b.z) / 2;
    const dz = Math.abs(b.z - a.z);
    const dy = b.y - a.y;
    const len = Math.hypot(dz, dy);
    const plank = box(steadyAssistDeck, p.gold, 56.0, midY - 0.05, midZ, 2.5, 0.12, len + 0.3);
    plank.rotation.x = Math.atan2(dy, dz);
  }
  bridgeGroup.add(steadyAssistDeck);

  rebuildMathCurves(null);

  // ---- 7. Cinematic Cutscene & Mode F Studio Camera Rig -----------------------------------
  let activeCutscene: {
    id: string;
    world: 'living' | 'afterlife' | 'crossing';
    elapsed: number;
    duration: number;
    speed: number;
    paused?: boolean;
    fromPos: [number, number, number];
    midPos?: [number, number, number];
    toPos: [number, number, number];
    fromLook: [number, number, number];
    midLook?: [number, number, number];
    toLook: [number, number, number];
    fov: number;
    choreography?: string;
    onComplete?: () => void;
  } | null = null;

  let lastPresetShotId = CINEMATIC_SHOTS[0]?.id ?? 'shot_01';
  let savedStudioPlayerPose: {
    world: 'living' | 'afterlife';
    pos: T.Vector3;
    playerYaw: number;
    camYaw: number;
  } | null = null;

  let studioState = {
    active: false,
    world: 'living' as 'living' | 'afterlife',
    orbitYaw: 0,
    orbitPitch: 0,
    dolly: 0,
    panX: 0,
    panY: 0,
    fov: 54,
    speed: 1.0,
    freezeWorld: false,
    basePos: new T.Vector3(0, 2.3, -4.5),
    baseLook: new T.Vector3(0, 2.1, -18.0),
  };

  // ---- 8. State Sync & Visual Updates -----------------------------------------------------
  function syncFromState(state: any) {
    activeStateRef = state;
    const readiness = state.festivalReadiness ?? 0;
    readiness25Group.visible = readiness >= 25;
    readiness50Group.visible = readiness >= 50;
    readiness75Group.visible = readiness >= 75;
    readiness100Group.visible = readiness >= 100;

    // Update Papel Picado custom texture
    if (state.papelPicado) {
      const nextTex = buildPapelPicadoTexture(state.papelPicado);
      papelBannerMat.map = nextTex;
      papelBannerMat.needsUpdate = true;
      papelTexture.dispose();
      papelTexture = nextTex;
    }

    // Update placed Ofrenda items
    const placed = new Set<string>(state.placedOfrendaItems ?? []);
    for (const [id, meshObj] of ofrendaPlacedMeshes.entries()) {
      meshObj.visible = placed.has(id);
    }

    // Hide already-picked-up Ofrenda items in the world
    const collectedOfrenda = new Set<string>(state.collectedOfrendaItems ?? []);
    for (const [id, meshObj] of ofrendaPickupMeshes.entries()) {
      meshObj.visible = !collectedOfrenda.has(id);
    }

    // Hide already-collected flower/bakery pickups
    const flowers = new Set<string>(state.collectedFlowerBundles ?? []);
    const bakery = new Set<string>(state.collectedBakeryItems ?? []);
    for (const inter of WORLD_INTERACTABLES) {
      if (inter.type === 'pickup') {
        const g = interactableMeshes.get(inter.id);
        if (g) {
          g.visible = inter.questId === 'q3_flowers' ? !flowers.has(inter.id) : !bakery.has(inter.id);
        }
      }
    }

    // Hide collected optional tokens
    const cols = new Set<string>(state.collectibles ?? []);
    for (const [id, g] of collectibleMeshes.entries()) {
      g.visible = !cols.has(id);
    }

    // Carry indicator if holding unplaced offerings or quest bundles
    const hasUnplaced = (state.collectedOfrendaItems?.length ?? 0) > (state.placedOfrendaItems?.length ?? 0);
    const hasPrepCarry =
      ((state.collectedFlowerBundles?.length ?? 0) > 0 && !state.completedQuests?.includes('q3_flowers')) ||
      ((state.collectedBakeryItems?.length ?? 0) > 0 && !state.completedQuests?.includes('q3_bakery'));
    carriedProp.visible = hasUnplaced || hasPrepCarry;

    // Rebuild 3D math curves & platform visibility
    rebuildMathCurves(state.bridgeMath);
    steadyAssistDeck.visible = Boolean(
      state.settings?.platformAssist &&
        state.bridgeMath?.trajectory &&
        state.bridgeMath?.arch &&
        state.bridgeMath?.linear
    );

    // Restore NPC base world coordinates (in case a Studio shot temporarily staged a group scene)
    heroBridgeCar.visible = false;
    for (const [npcId, entry] of npcEntries.entries()) {
      entry.rig.group.position.set(entry.def.position[0], entry.def.position[1], entry.def.position[2]);
      let showBeacon = false;
      let isTurnIn = false;
      if (npcId === 'abuela-elena') {
        showBeacon = !state.flags?.metElena || (state.placedOfrendaItems?.length ?? 0) < 6 || state.chapter === 'ch10';
        isTurnIn = (state.collectedOfrendaItems?.length ?? 0) > (state.placedOfrendaItems?.length ?? 0);
      } else if (npcId === 'mokhles') {
        showBeacon = !state.filmContinuity?.learnedTimeline;
      } else if (npcId === 'maya') {
        showBeacon = (state.placedOfrendaItems?.length ?? 0) < 6;
        isTurnIn = (state.collectedOfrendaItems?.length ?? 0) > (state.placedOfrendaItems?.length ?? 0);
      } else if (npcId === 'omar') {
        showBeacon = !state.filmContinuity?.completedOmarScience && !state.academicCompleted?.science;
      } else if (npcId === 'hazem') {
        showBeacon = !state.filmContinuity?.completedBridgeCar && !state.completedQuests?.includes('q5_bridge');
        isTurnIn = Boolean(state.filmContinuity?.completedBridgeCar);
      } else if (npcId === 'sara') {
        showBeacon = !state.filmContinuity?.completedSaraFrench && !state.academicCompleted?.languages;
      } else if (npcId === 'malek') {
        showBeacon = !state.flags?.crossedBridge;
        isTurnIn = Boolean(
          state.filmContinuity?.completedBridgeCar ||
            (state.bridgeMath?.trajectory && state.bridgeMath?.arch && state.bridgeMath?.linear)
        );
      } else if (npcId === 'mateo') {
        showBeacon = !state.flags?.metMateo || !state.academicCompleted?.ela;
      } else if (npcId === 'rosa') {
        showBeacon = !state.completedQuests?.includes('q3_flowers');
        isTurnIn = (state.collectedFlowerBundles?.length ?? 0) >= 3 && showBeacon;
      } else if (npcId === 'diego') {
        showBeacon = !state.completedQuests?.includes('q3_bakery');
        isTurnIn = (state.collectedBakeryItems?.length ?? 0) >= 3 && showBeacon;
      } else if (npcId === 'sofia') {
        showBeacon = !state.completedQuests?.includes('q3_workshop');
      } else if (npcId === 'dr-luna') {
        showBeacon = !state.academicCompleted?.science;
      } else if (npcId === 'luc-journalist') {
        showBeacon = !state.academicCompleted?.languages;
      } else if (npcId === 'prof-javier' || npcId === 'esteban') {
        showBeacon = !state.completedQuests?.includes('q5_bridge');
        isTurnIn = Boolean(state.bridgeMath?.trajectory && state.bridgeMath?.arch && state.bridgeMath?.linear);
      } else if (npcId === 'camila') {
        showBeacon = !state.flags?.metCamila;
      } else if (npcId === 'ines') {
        showBeacon = (state.restoredMemories?.length ?? 0) < 4;
      } else if (npcId === 'emiliano' || npcId === 'valentina') {
        showBeacon = !state.rhythmCompleted;
      }
      entry.beacon.visible = showBeacon;
      entry.beacon.material = isTurnIn ? beaconTealMat : beaconGoldMat;
    }
  }

  // Keep shadow-map passes zero-overhead across both realms (Afterlife strict 0-shadow budget)
  livingLayer.traverse(o => { if ((o as T.Mesh).isMesh) o.castShadow = false; });
  afterlifeLayer.traverse(o => { if ((o as T.Mesh).isMesh) o.castShadow = false; });

  function switchRealm(realm: 'living' | 'afterlife') {
    currentRealm = realm;
    if (realm === 'afterlife') {
      ctx.setRealmState('afterlife');
      afterlifeLayer.add(playerRig.group);
      afterlifeLayer.add(wayfinderGroup);
      playerRig.group.traverse(o => { if ((o as T.Mesh).isMesh) o.castShadow = false; });
    } else {
      ctx.setRealmState('living');
      livingLayer.add(playerRig.group);
      livingLayer.add(wayfinderGroup);
    }
  }

  function teleportPlayer(world: 'living' | 'afterlife', pos: [number, number, number], yaw = 0) {
    activeCutscene = null;
    switchRealm(world);
    playerPos.set(pos[0], pos[1], pos[2]);
    playerVel.set(0, 0, 0);
    // Camera yaw = 0 looks North (-Z); playerRig faces [-sin(camYaw), -cos(camYaw)] -> camYaw + Math.PI!
    camYaw = yaw;
    playerYaw = yaw + Math.PI;
    camPitch = -0.14;
    grounded = true;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
  }

  // ---- 9. Character Animation Pose Blender ------------------------------------------------
  function animateArticulatedRig(
    rig: ArticulatedRig,
    stateKind: PlayerAnimState | 'wave' | 'work' | 'talk' | 'play-guitar' | 'dance',
    time: number,
    speedNorm: number,
    dt: number
  ) {
    const blend = Math.min(1, dt * 12);
    let targetTorsoX = 0;
    let targetTorsoY = 0;
    let armL_X = 0,
      armR_X = 0,
      armL_Z = -0.12,
      armR_Z = 0.12;
    let elbL_X = -0.18,
      elbR_X = -0.18;

    if (stateKind === 'walk' || stateKind === 'run') {
      const swing = stateKind === 'run' ? 0.52 : 0.34;
      stepLegs({ legs: rig.legs, knees: rig.knees }, gaitPhase, swing * Math.max(0.35, speedNorm), stateKind === 'run' ? 1.25 : 1.0);
      targetTorsoX = stateKind === 'run' ? 0.12 : 0.04;
      armL_X = -Math.sin(gaitPhase) * swing * 0.9;
      armR_X = Math.sin(gaitPhase) * swing * 0.9;
      elbL_X = elbowSwing(gaitPhase + Math.PI, stateKind === 'run' ? 1.2 : 0.8);
      elbR_X = elbowSwing(gaitPhase, stateKind === 'run' ? 1.2 : 0.8);
    } else if (stateKind === 'jump' || stateKind === 'falling') {
      rig.legs[0].rotation.x = T.MathUtils.lerp(rig.legs[0].rotation.x, 0.38, blend);
      rig.knees[0].rotation.x = T.MathUtils.lerp(rig.knees[0].rotation.x, 0.65, blend);
      rig.legs[1].rotation.x = T.MathUtils.lerp(rig.legs[1].rotation.x, -0.22, blend);
      rig.knees[1].rotation.x = T.MathUtils.lerp(rig.knees[1].rotation.x, 0.25, blend);
      armL_Z = -0.58;
      armR_Z = 0.58;
      armL_X = -0.35;
      armR_X = -0.35;
    } else if (stateKind === 'landing') {
      rig.legs[0].rotation.x = T.MathUtils.lerp(rig.legs[0].rotation.x, -0.18, blend);
      rig.legs[1].rotation.x = T.MathUtils.lerp(rig.legs[1].rotation.x, -0.18, blend);
      rig.knees[0].rotation.x = T.MathUtils.lerp(rig.knees[0].rotation.x, 0.42, blend);
      rig.knees[1].rotation.x = T.MathUtils.lerp(rig.knees[1].rotation.x, 0.42, blend);
      targetTorsoX = 0.1;
    } else if (stateKind === 'interacting' || stateKind === 'picking-up') {
      targetTorsoX = 0.22;
      armR_X = -0.85;
      elbR_X = -0.55;
    } else if (stateKind === 'celebrating') {
      stepLegs({ legs: rig.legs, knees: rig.knees }, time * 5.2, 0.22, 0.9);
      armL_X = -2.4 + Math.sin(time * 7) * 0.2;
      armR_X = -2.4 + Math.cos(time * 7) * 0.2;
      armL_Z = -0.35;
      armR_Z = 0.35;
    } else if (stateKind === 'dancing' || stateKind === 'dance') {
      stepLegs({ legs: rig.legs, knees: rig.knees }, time * 4.4, 0.3, 1.05);
      targetTorsoY = Math.sin(time * 2.2) * 0.22;
      armL_Z = -0.65 + Math.sin(time * 4.4) * 0.25;
      armR_Z = 0.65 - Math.sin(time * 4.4) * 0.25;
      elbL_X = -0.6;
      elbR_X = -0.6;
    } else if (stateKind === 'wave') {
      rig.legs[0].rotation.x = T.MathUtils.lerp(rig.legs[0].rotation.x, 0, blend);
      rig.legs[1].rotation.x = T.MathUtils.lerp(rig.legs[1].rotation.x, 0, blend);
      rig.knees[0].rotation.x = T.MathUtils.lerp(rig.knees[0].rotation.x, 0.05, blend);
      rig.knees[1].rotation.x = T.MathUtils.lerp(rig.knees[1].rotation.x, 0.05, blend);
      armR_X = -2.25;
      armR_Z = 0.35 + Math.sin(time * 6.5) * 0.28;
      elbR_X = -0.45;
    } else if (stateKind === 'work') {
      targetTorsoX = 0.08;
      armL_X = -0.45 + Math.sin(time * 3.1) * 0.14;
      armR_X = -0.45 + Math.cos(time * 3.1) * 0.14;
      elbL_X = -0.7;
      elbR_X = -0.7;
    } else if (stateKind === 'play-guitar') {
      const rate = 5.5 + rhythmStageEnergy * 4.0;
      targetTorsoY = Math.sin(time * 2.0) * 0.12;
      armL_X = -0.65;
      elbL_X = -0.95;
      armR_X = -0.48 + Math.sin(time * rate) * 0.24;
      elbR_X = -0.85;
    } else {
      // Idle / talk — natural breathing sway & relaxed hand rhythm
      rig.legs[0].rotation.x = T.MathUtils.lerp(rig.legs[0].rotation.x, 0, blend);
      rig.legs[1].rotation.x = T.MathUtils.lerp(rig.legs[1].rotation.x, 0, blend);
      rig.knees[0].rotation.x = T.MathUtils.lerp(rig.knees[0].rotation.x, 0.04, blend);
      rig.knees[1].rotation.x = T.MathUtils.lerp(rig.knees[1].rotation.x, 0.04, blend);
      targetTorsoX = Math.sin(time * 1.7) * 0.022;
      targetTorsoY = Math.sin(time * 0.85) * 0.055;
      if (stateKind === 'talk') {
        armL_X = -0.32 + Math.sin(time * 3.8) * 0.14;
        armR_X = -0.38 + Math.cos(time * 3.4) * 0.14;
        armL_Z = -0.09;
        armR_Z = 0.09;
        elbL_X = -0.58;
        elbR_X = -0.58;
      } else {
        armL_X = Math.sin(time * 1.35) * 0.035;
        armR_X = -Math.sin(time * 1.35) * 0.035;
        armL_Z = -0.06 - Math.sin(time * 1.8) * 0.02;
        armR_Z = 0.06 + Math.sin(time * 1.8) * 0.02;
      }
    }

    // Carrying override on right arm if holding an offering
    if (rig === playerRig && carriedProp.visible && stateKind !== 'celebrating' && stateKind !== 'interacting') {
      armR_X = -0.58;
      elbR_X = -0.88;
    }

    rig.torso.rotation.x = T.MathUtils.lerp(rig.torso.rotation.x, targetTorsoX, blend);
    rig.torso.rotation.y = T.MathUtils.lerp(rig.torso.rotation.y, targetTorsoY, blend);
    // Expressive head nod & gaze warmth for dialogue, music, idle curiosity, and celebration
    const headPitch =
      stateKind === 'talk'
        ? Math.sin(time * 4.2) * 0.068
        : stateKind === 'play-guitar'
          ? 0.08 + Math.sin(time * 4.0) * 0.05
          : stateKind === 'dance' || stateKind === 'celebrating'
            ? Math.sin(time * 4.8) * 0.06
            : Math.sin(time * 1.4) * 0.02;
    const headYaw =
      stateKind === 'talk'
        ? Math.cos(time * 2.7) * 0.095
        : stateKind === 'dance'
          ? Math.sin(time * 2.2) * 0.14
          : stateKind === 'idle'
            ? Math.sin(time * 0.92) * 0.09
            : 0;
    rig.head.rotation.x = T.MathUtils.lerp(rig.head.rotation.x, headPitch, blend);
    rig.head.rotation.y = T.MathUtils.lerp(rig.head.rotation.y, headYaw, blend);
    rig.arms[0].rotation.x = T.MathUtils.lerp(rig.arms[0].rotation.x, armL_X, blend);
    rig.arms[1].rotation.x = T.MathUtils.lerp(rig.arms[1].rotation.x, armR_X, blend);
    rig.arms[0].rotation.z = T.MathUtils.lerp(rig.arms[0].rotation.z, armL_Z, blend);
    rig.arms[1].rotation.z = T.MathUtils.lerp(rig.arms[1].rotation.z, armR_Z, blend);
    rig.elbows[0].rotation.x = T.MathUtils.lerp(rig.elbows[0].rotation.x, elbL_X, blend);
    rig.elbows[1].rotation.x = T.MathUtils.lerp(rig.elbows[1].rotation.x, elbR_X, blend);
  }

  // ---- 10. Ground Support, Bridge Platforming & Wall-Avoiding Camera ----------------------
  function getBridgePlatformFloor(x: number, z: number, currentFootY: number): { y: number; padIndex: number; deltaX: number } | null {
    const bm = activeStateRef?.bridgeMath;
    const bridgeReady = Boolean(bm?.trajectory && bm?.arch && bm?.linear);
    const maxPadAllowed = bridgeReady ? platformMeshes.length - 1 : 0;

    // Check steady assist continuous ramp first if enabled
    if (bridgeReady && steadyAssistDeck.visible && Math.abs(x - 56.0) <= 1.45 && z <= -7.6 && z >= -25.1) {
      const u = T.MathUtils.clamp((-8.8 - z) / (23.8 - 8.8), 0, 1);
      const rampY = 0.55 + u * (6.35 - 0.55);
      if (currentFootY >= rampY - 0.85) {
        return { y: rampY, padIndex: Math.min(6, Math.floor(u * 6.99)), deltaX: 0 };
      }
    }

    for (let i = 0; i <= maxPadAllowed; i++) {
      const pm = platformMeshes[i];
      const halfW = pm.def.w * 0.5 + 0.16;
      const halfD = pm.def.d * 0.5 + 0.16;
      if (Math.abs(x - pm.currentX) <= halfW && Math.abs(z - pm.def.z) <= halfD) {
        if (currentFootY >= pm.def.y - 0.65) {
          return { y: pm.def.y, padIndex: i, deltaX: 0 };
        }
      }
    }
    return null;
  }

  function stepPlayerController(dt: number, elapsed: number, camera: T.PerspectiveCamera, onPortalReached: () => void, onFallRespawn: () => void) {
    // Update moving platform 3
    for (const pm of platformMeshes) {
      const prevX = pm.currentX;
      if (pm.def.movingX && !activeStateRef?.settings?.platformAssist) {
        pm.currentX = pm.def.x + Math.sin(elapsed * 1.35) * pm.def.movingX;
        pm.group.position.x = pm.currentX;
        // Carry player horizontally if standing on moving pad
        if (
          currentRealm === 'living' &&
          grounded &&
          Math.abs(playerPos.y - pm.def.y) < 0.15 &&
          Math.abs(playerPos.x - prevX) <= pm.def.w * 0.55 &&
          Math.abs(playerPos.z - pm.def.z) <= pm.def.d * 0.55
        ) {
          playerPos.x += pm.currentX - prevX;
        }
      } else {
        pm.currentX = pm.def.x;
        pm.group.position.x = pm.def.x;
      }
    }

    // Read movement input
    const moveFwd =
      Number(heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) -
      Number(heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) +
      virtualStick.y;
    const moveRight =
      Number(heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) -
      Number(heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) +
      virtualStick.x;

    const sprinting = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight') || sprintToggled;
    const maxSpeed = sprinting ? 5.75 : 3.65;

    const inputLen = Math.hypot(moveFwd, moveRight);
    const normFwd = inputLen > 1 ? moveFwd / inputLen : moveFwd;
    const normRight = inputLen > 1 ? moveRight / inputLen : moveRight;

    const fwdX = -Math.sin(camYaw);
    const fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw);
    const rightZ = -Math.sin(camYaw);

    const wishX = (fwdX * normFwd + rightX * normRight) * maxSpeed;
    const wishZ = (fwdZ * normFwd + rightZ * normRight) * maxSpeed;

    const accelRate = inputLen > 0.04 ? 17.0 : 19.5;
    playerVel.x = T.MathUtils.lerp(playerVel.x, wishX, Math.min(1, dt * accelRate));
    playerVel.z = T.MathUtils.lerp(playerVel.z, wishZ, Math.min(1, dt * accelRate));

    const horizSpeed = Math.hypot(playerVel.x, playerVel.z);
    if (horizSpeed > 0.12) {
      const targetYaw = Math.atan2(playerVel.x, playerVel.z);
      playerYaw += shortestAngleDelta(playerYaw, targetYaw) * Math.min(1, dt * 11.5);
    }

    // Coyote time & Jump
    if (grounded) coyoteTimer = 0.14;
    else coyoteTimer = Math.max(0, coyoteTimer - dt);

    if (jumpQueued && coyoteTimer > 0) {
      playerVel.y = 6.25;
      grounded = false;
      coyoteTimer = 0;
    }
    jumpQueued = false;

    // Gravity
    playerVel.y -= 15.5 * dt;
    const nextX = playerPos.x + playerVel.x * dt;
    const nextZ = playerPos.z + playerVel.z * dt;
    let nextY = playerPos.y + playerVel.y * dt;

    let wasGrounded = grounded;
    grounded = false;

    if (currentRealm === 'living') {
      const inBridgeAirspace = nextY > 0.35 && nextX >= 53.0 && nextX <= 59.0 && nextZ <= -7.2 && nextZ >= -26.0;
      const padHit = getBridgePlatformFloor(nextX, nextZ, playerPos.y);

      if (padHit && nextY <= padHit.y + 0.08 && playerVel.y <= 0.5) {
        playerPos.x = nextX;
        playerPos.z = nextZ;
        nextY = padHit.y;
        playerVel.y = 0;
        grounded = true;
        if (BRIDGE_MATH_CHALLENGES.platforms[padHit.padIndex]?.checkpoint) {
          activeCheckpointPad = Math.max(activeCheckpointPad, padHit.padIndex);
        }
        if (BRIDGE_MATH_CHALLENGES.platforms[padHit.padIndex]?.portalTrigger) {
          onPortalReached();
        }
      } else if (inBridgeAirspace) {
        // Freely airborne above Memorial Garden / Bridge corridor
        playerPos.x = T.MathUtils.clamp(nextX, 53.2, 58.8);
        playerPos.z = T.MathUtils.clamp(nextZ, -25.6, -7.2);
        // Check fall below elevated platforms when past the cemetery fence (z < -10.5)
        if (nextY < 0.25 && playerPos.z < -10.5) {
          const cp = BRIDGE_MATH_CHALLENGES.platforms[activeCheckpointPad] ?? BRIDGE_MATH_CHALLENGES.platforms[0];
          playerPos.set(cp.x, cp.y + 0.15, cp.z);
          playerVel.set(0, 0, 0);
          grounded = true;
          onFallRespawn();
          return;
        }
      } else {
        // Standard Living World collision & multi-floor walk solver (sync home door hinges to avatar!)
        ctx.setNavigationFocus?.(playerPos);
        const walkEyeY = playerPos.y > 2.4 ? playerPos.y + 1.75 : 1.75;
        const prevEye: [number, number, number] = [playerPos.x, walkEyeY, playerPos.z];
        const proposedEye: [number, number, number] = [nextX, walkEyeY, nextZ];
        const resolved = resolveWalk(proposedEye, prevEye, walkingColliders);
        playerPos.x = resolved[0];
        playerPos.z = resolved[2];
        // Solid keep-out around the 3-tier Courtyard Ofrenda ([-13.5, 0, -27.5]) so player never clips inside altar
        if (playerPos.x > -14.65 && playerPos.x < -12.35 && playerPos.z > -28.28 && playerPos.z < -26.72) {
          const dxL = Math.abs(playerPos.x - -14.65);
          const dxR = Math.abs(-12.35 - playerPos.x);
          const dzF = Math.abs(playerPos.z - -28.28);
          const dzB = Math.abs(-26.72 - playerPos.z);
          const m = Math.min(dxL, dxR, dzF, dzB);
          if (m === dzF) playerPos.z = -28.28;
          else if (m === dxR) playerPos.x = -12.35;
          else if (m === dxL) playerPos.x = -14.65;
          else playerPos.z = -26.72;
        }
        const groundFloorY = resolved[1] - 1.75;

        // Also check Pad 0 step-up from ground
        const lowPad = getBridgePlatformFloor(playerPos.x, playerPos.z, Math.max(playerPos.y, nextY));
        const targetFloor = lowPad ? Math.max(groundFloorY, lowPad.y) : groundFloorY;

        if (nextY <= targetFloor + 0.05) {
          nextY = targetFloor;
          playerVel.y = 0;
          grounded = true;
        }
      }
      playerPos.y = nextY;
    } else {
      // Afterlife realm movement & collision
      const prevLocalY = playerPos.y - UNDERWORLD_Y;
      let tx = nextX;
      let tz = nextZ;

      if (worldOfTheDead?.loaded) {
        // Push out of static solids
        const pushAABB = (minX: number, maxX: number, minZ: number, maxZ: number) => {
          if (tx > minX && tx < maxX && tz > minZ && tz < maxZ) {
            const dMinX = tx - minX,
              dMaxX = maxX - tx,
              dMinZ = tz - minZ,
              dMaxZ = maxZ - tz;
            const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
            if (m === dMinX) tx = minX;
            else if (m === dMaxX) tx = maxX;
            else if (m === dMinZ) tz = minZ;
            else tz = maxZ;
          }
        };
        if (prevLocalY < 2.2) {
          for (const [x0, x1, z0, z1] of worldOfTheDead.theatreSolids) pushAABB(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3);
          for (const s of worldOfTheDead.districtSolids) pushAABB(s.x0 - 0.28, s.x1 + 0.28, s.z0 - 0.28, s.z1 + 0.28);
        }

        const tb = worldOfTheDead.terraceBounds;
        const pb = worldOfTheDead.plazaBounds;
        const onTheatre = worldOfTheDead.theatreSupport.some(([x0, x1, z0, z1]: number[]) => tx >= x0 && tx <= x1 && tz >= z0 && tz <= z1);
        const onDistrict = worldOfTheDead.districtFloors.some((r: any) => tx >= r.x0 && tx <= r.x1 && tz >= r.z0 && tz <= r.z1);
        const onPromenade = Math.abs(tx - 58) <= 3.2 && tz <= -109.5 && tz >= -117.5;
        const inTerrace = Math.hypot(tx - tb.x, tz - tb.z) <= tb.radius;
        const inPlaza = Math.hypot(tx - pb.x, tz - pb.z) <= pb.radius - 0.45;
        const upperOk = operaUpperWalkable(tx, tz, prevLocalY);

        let supportY: number | null = null;
        if (upperOk) {
          const ly = operaLocalFloorAt(tx, tz, prevLocalY);
          if (ly !== null) supportY = UNDERWORLD_Y + ly;
        }
        if (supportY === null && (onTheatre || onDistrict || onPromenade || inTerrace || inPlaza)) {
          supportY = onTheatre
            ? UNDERWORLD_Y + operaParterreFloorAt(tx, tz)
            : onDistrict
              ? UNDERWORLD_Y + 0.055
              : UNDERWORLD_Y;
        }

        if (supportY !== null) {
          playerPos.x = tx;
          playerPos.z = tz;
          if (nextY <= supportY + 0.06) {
            nextY = supportY;
            playerVel.y = 0;
            grounded = true;
          }
          playerPos.y = nextY;
        } else {
          // Stay safely on previous X/Z if stepping off boundary
          if (nextY <= playerPos.y) {
            nextY = playerPos.y;
            playerVel.y = 0;
            grounded = true;
          }
          playerPos.y = nextY;
        }
      } else {
        playerPos.x = tx;
        playerPos.z = tz;
        playerPos.y = Math.max(UNDERWORLD_Y, nextY);
        if (playerPos.y <= UNDERWORLD_Y + 0.01) {
          playerVel.y = 0;
          grounded = true;
        }
      }
    }

    if (!wasGrounded && grounded) {
      landingTimer = 0.18;
    }
    if (landingTimer > 0) landingTimer = Math.max(0, landingTimer - dt);
    if (actionAnimTimer > 0) actionAnimTimer = Math.max(0, actionAnimTimer - dt);

    // Advance gait phase proportional to real ground speed (prevents foot sliding!)
    if (grounded && horizSpeed > 0.1) {
      gaitPhase += dt * horizSpeed * 2.55;
    }

    // Choose Player Animation State
    let animState: PlayerAnimState = 'idle';
    if (forceCelebrate) animState = rhythmStageEnergy > 0.2 ? 'dancing' : 'celebrating';
    else if (actionAnimTimer > 0) animState = actionAnimKind;
    else if (!grounded) animState = playerVel.y > 0.3 ? 'jump' : 'falling';
    else if (landingTimer > 0) animState = 'landing';
    else if (horizSpeed > 4.2) animState = 'run';
    else if (horizSpeed > 0.16) animState = 'walk';
    else if (carriedProp.visible) animState = 'carrying';

    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    animateArticulatedRig(playerRig, animState, elapsed, horizSpeed / maxSpeed, dt);

    // ---- Camera Placement + Portrait Framing + Wall Collision Avoidance ------------------
    const thirdPerson = activeStateRef?.settings?.thirdPerson !== false;
    const portraitFactor = camera.aspect < 1 ? T.MathUtils.clamp((1 - camera.aspect) / 0.55, 0, 1) : 0;
    const pivot = new T.Vector3(
      playerPos.x,
      playerPos.y + (thirdPerson ? T.MathUtils.lerp(1.44, 1.56, portraitFactor) : 1.66),
      playerPos.z
    );

    if (!thirdPerson) {
      playerRig.group.visible = false;
      camera.position.copy(pivot);
      camera.rotation.set(camPitch, camYaw, 0, 'YXZ');
      return;
    }

    const desiredDist = T.MathUtils.lerp(3.05, 3.68, portraitFactor);
    const offsetDir = new T.Vector3(
      Math.sin(camYaw) * Math.cos(camPitch),
      -Math.sin(camPitch),
      Math.cos(camYaw) * Math.cos(camPitch)
    ).normalize();

    // Sweep ray from shoulder pivot to desired camera position against AABB colliders
    let safeDist = desiredDist;
    const steps = 10;
    for (let s = 1; s <= steps; s++) {
      const testDist = (s / steps) * desiredDist;
      const tx = pivot.x + offsetDir.x * testDist;
      const ty = pivot.y + offsetDir.y * testDist;
      const tz = pivot.z + offsetDir.z * testDist;

      // Prevent camera dipping below floor
      if (ty < playerPos.y + 0.32) {
        safeDist = Math.min(safeDist, ((s - 1) / steps) * desiredDist);
        break;
      }

      let hitWall = false;
      if (currentRealm === 'living') {
        for (const c of walkingColliders) {
          if (
            c.maxY > playerPos.y + 0.5 &&
            ty >= c.minY - 0.15 &&
            ty <= c.maxY + 0.15 &&
            tx >= c.minX - 0.2 &&
            tx <= c.maxX + 0.2 &&
            tz >= c.minZ - 0.2 &&
            tz <= c.maxZ + 0.2
          ) {
            hitWall = true;
            break;
          }
        }
      } else if (worldOfTheDead?.loaded) {
        for (const [x0, x1, z0, z1] of worldOfTheDead.theatreSolids) {
          if (tx >= x0 - 0.22 && tx <= x1 + 0.22 && tz >= z0 - 0.22 && tz <= z1 + 0.22 && ty < UNDERWORLD_Y + 6.0) {
            hitWall = true;
            break;
          }
        }
        if (!hitWall) {
          for (const ds of worldOfTheDead.districtSolids) {
            if (tx >= ds.x0 - 0.22 && tx <= ds.x1 + 0.22 && tz >= ds.z0 - 0.22 && tz <= ds.z1 + 0.22 && ty < UNDERWORLD_Y + 4.5) {
              hitWall = true;
              break;
            }
          }
        }
      }

      if (hitWall) {
        safeDist = Math.max(0.35, ((s - 1) / steps) * desiredDist - 0.12);
        break;
      }
    }

    const smoothRate = activeStateRef?.settings?.reducedMotion ? 20 : 12;
    camDistCurrent = T.MathUtils.lerp(camDistCurrent, safeDist, Math.min(1, dt * smoothRate));
    playerRig.group.visible = camDistCurrent > 0.58;

    camera.position.copy(pivot).addScaledVector(offsetDir, camDistCurrent);
    camera.lookAt(pivot.x, pivot.y + 0.06, pivot.z);
  }

  // ---- 11. World Prop & NPC Frame Animation + Wayfinder + Distance Culling ----------------
  const npcPos = (id: string): [number, number, number] =>
    (ADVENTURE_NPCS.find(n => n.id === id)?.position as [number, number, number]) ?? [0, 0, -20];

  function findActiveObjectivePoint(): { pos: [number, number, number]; label: string } | null {
    const s = activeStateRef;
    if (!s) return null;
    if (currentRealm === 'living') {
      if (!s.flags?.readInvitation) return { pos: [1.4, 0, -9.5], label: 'Festival Invitation Stand' };
      if (!s.flags?.metElena) return { pos: npcPos('abuela-elena'), label: 'Abuela Elena (Courtyard)' };
      if (!s.flags?.metMateo) return { pos: npcPos('mateo'), label: 'Mateo (Main Plaza)' };
      if (!s.completedQuests?.includes('q3_flowers')) {
        for (const it of WORLD_INTERACTABLES) {
          if (it.questId === 'q3_flowers' && !(s.collectedFlowerBundles ?? []).includes(it.id)) {
            return { pos: it.position as [number, number, number], label: it.name };
          }
        }
        return { pos: npcPos('rosa'), label: 'Florist Rosa' };
      }
      if (!s.completedQuests?.includes('q3_bakery')) {
        for (const it of WORLD_INTERACTABLES) {
          if (it.questId === 'q3_bakery' && !(s.collectedBakeryItems ?? []).includes(it.id)) {
            return { pos: it.position as [number, number, number], label: it.name };
          }
        }
        return { pos: npcPos('diego'), label: 'Baker Diego' };
      }
      if (!s.completedQuests?.includes('q3_workshop')) {
        return { pos: [51.5, 0, -45.2], label: 'Sofia’s Papel Picado Table' };
      }
      if ((s.litLanternSwitches?.length ?? 0) < 3) {
        for (const it of WORLD_INTERACTABLES) {
          if (it.questId === 'q3_lanterns' && !(s.litLanternSwitches ?? []).includes(it.id)) {
            return { pos: it.position as [number, number, number], label: it.name };
          }
        }
      }
      if ((s.placedOfrendaItems?.length ?? 0) < 6) {
        if ((s.collectedOfrendaItems?.length ?? 0) > (s.placedOfrendaItems?.length ?? 0)) {
          return { pos: [-13.5, 0, -27.5], label: 'Family Ofrenda Altar' };
        }
        for (const item of OFRENDA_ITEMS) {
          if (!item.questSource && !(s.collectedOfrendaItems ?? []).includes(item.id)) {
            return { pos: item.pickupPosition as [number, number, number], label: item.name };
          }
        }
        return { pos: [-13.5, 0, -27.5], label: 'Family Ofrenda Altar' };
      }
      if (!s.completedQuests?.includes('q5_bridge')) {
        return { pos: [56.0, 0, -7.6], label: 'Bridge of Destiny Console' };
      }
      if (!s.flags?.crossedBridge) {
        return { pos: [56.0, 6.35, -23.8], label: 'Destiny Portal Arch' };
      }
      return { pos: npcPos('abuela-elena'), label: 'Abuela Elena (Finale)' };
    } else {
      if (!s.flags?.metCamila) return { pos: npcPos('camila'), label: 'Spirit Guide Camila' };
      if ((s.restoredMemories?.length ?? 0) < 4) {
        for (const it of WORLD_INTERACTABLES) {
          if (it.type === 'memory' && !(s.restoredMemories ?? []).includes(it.memoryId)) {
            return { pos: it.position as [number, number, number], label: it.name };
          }
        }
      }
      if (!s.rhythmCompleted) {
        return { pos: [58.0, 82.585, -198.5], label: 'Grand Opera Concert Stage' };
      }
      return { pos: [58.0, 82.0, -100.5], label: 'Return Portal Arch' };
    }
  }

  function updateWorldActors(dt: number, elapsed: number) {
    // Animate trajectory orb along the quadratic curve on mathFrame + Portal Vortex
    const bm = activeStateRef?.bridgeMath;
    if (bm?.params) {
      const u = (elapsed * 0.42) % 1;
      const x = 2 + u * 8;
      const y = T.MathUtils.clamp(bm.params.trajA * (x - bm.params.trajH) ** 2 + bm.params.trajK, 0, 6);
      trajectoryOrb.position.set((x - 2) * 0.36, y * 0.42, 0);
    }
    if (portalVortexRing && portalInnerCore) {
      const aligned = Boolean(bm?.trajectory && bm?.arch && bm?.linear);
      portalVortexRing.rotation.z = elapsed * (aligned ? 1.85 : 0.45);
      const pulse = aligned ? 1.0 + Math.sin(elapsed * 4.2) * 0.08 : 0.85;
      portalVortexRing.scale.setScalar(pulse);
      (portalInnerCore.material as T.MeshBasicMaterial).opacity = aligned
        ? 0.52 + Math.sin(elapsed * 3.8) * 0.14
        : 0.2;
    }

    // Gentle Papel Picado flutter
    for (let i = 0; i < bannerFlags.length; i++) {
      bannerFlags[i].rotation.x = Math.sin(elapsed * 2.6 + i * 0.7) * 0.14;
    }

    // Bobbing pickups & collectibles (with smart distance culling outside Studio/Cutscenes)
    const cullActive = !studioState.active && !activeCutscene;
    for (const [, g] of ofrendaPickupMeshes) {
      if (g.visible) g.rotation.y = elapsed * 1.4;
    }
    for (const [, g] of collectibleMeshes) {
      if (g.visible) g.rotation.y = elapsed * 1.8;
    }

    // Golden Cempasúchil Wayfinder Trail (guides player subtly in Mode C, hidden in Cutscenes/Studio)
    const objTarget = !studioState.active && !activeCutscene ? findActiveObjectivePoint() : null;
    if (objTarget) {
      const dx = objTarget.pos[0] - playerPos.x;
      const dz = objTarget.pos[2] - playerPos.z;
      const horizDist = Math.hypot(dx, dz);
      const maxTrailLen = Math.min(horizDist, 14.0);
      for (let i = 0; i < wayfinderMotes.length; i++) {
        const m = wayfinderMotes[i];
        if (horizDist < 2.6) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const frac = ((i / wayfinderMotes.length) + elapsed * 0.22) % 1;
        const dStep = 1.4 + frac * Math.max(1.2, maxTrailLen - 1.6);
        const ux = dx / horizDist;
        const uz = dz / horizDist;
        const baseH = T.MathUtils.lerp(playerPos.y, objTarget.pos[1], Math.min(1, dStep / Math.max(1, horizDist)));
        m.position.set(
          playerPos.x + ux * dStep + Math.sin(elapsed * 2.4 + i) * 0.12,
          baseH + 0.36 + Math.sin(elapsed * 3.6 + i * 0.8) * 0.09,
          playerPos.z + uz * dStep + Math.cos(elapsed * 2.4 + i) * 0.12
        );
        m.rotation.y = elapsed * 2.2 + i;
      }
    } else {
      for (const m of wayfinderMotes) m.visible = false;
    }

    // Stage Ensemble Dancers & Beat Spotlights in Afterlife Opera House
    if (currentRealm === 'afterlife') {
      const beatEnergy = Math.max(
        rhythmStageEnergy,
        activeCutscene?.choreography === 'concert' || activeCutscene?.choreography === 'rhythm_concert' ? 0.85 : 0.25
      );
      for (let i = 0; i < stageDancers.length; i++) {
        animateArticulatedRig(stageDancers[i], 'dance', elapsed * (1 + beatEnergy * 0.45) + i * 1.7, beatEnergy, dt);
        stageDancers[i].group.rotation.y = Math.sin(elapsed * 1.8 + i * Math.PI) * (0.35 + beatEnergy * 0.55);
      }
      for (let i = 0; i < stageBeatHalos.length; i++) {
        const beam = stageBeatHalos[i];
        beam.rotation.z = Math.sin(elapsed * 1.6 + i * 1.2) * 0.16;
        (beam.material as T.MeshBasicMaterial).opacity = 0.09 + beatEnergy * 0.16 + Math.sin(elapsed * 5.2 + i) * 0.04;
      }
      for (let i = 0; i < stagePulseRings.length; i++) {
        const ring = stagePulseRings[i];
        const pulse = 1 + ((elapsed * 1.2 + i * 0.5) % 1) * (0.28 + beatEnergy * 0.35);
        ring.scale.setScalar(pulse);
        (ring.material as T.MeshBasicMaterial).opacity = Math.max(0.08, (0.42 + beatEnergy * 0.25) * (1.45 - pulse));
      }
    }

    // Animate Hazem's miniature 3D Six-Function Bridge Roadster
    if (currentRealm === 'living' && miniBridgeCar) {
      const uCar = (elapsed * 0.16) % 1;
      const xModel = uCar * 24;
      const { height } = measureBridge(xModel);
      const { height: hNext } = measureBridge(Math.min(24, xModel + 0.25));
      miniBridgeCar.position.set(-0.68 + (xModel / 24) * 1.36, 0.965 + height * 0.085, 0);
      miniBridgeCar.rotation.z = Math.atan2((hNext - height) * 0.085, (0.25 / 24) * 1.36);
    }

    // Animate Celebration Marigold Petal Burst (if active)
    if (burstTimer > 0) {
      burstTimer = Math.max(0, burstTimer - dt);
      const t = 1.85 - burstTimer;
      const fadeScale = burstTimer < 0.45 ? burstTimer / 0.45 : 1;
      for (let i = 0; i < BURST_PETAL_COUNT; i++) {
        const s = burstSeeds[i];
        burstDummy.position.set(
          burstOrigin.x + s.vx * t * 0.72,
          burstOrigin.y + s.vy * t - 2.6 * t * t,
          burstOrigin.z + s.vz * t * 0.72
        );
        burstDummy.rotation.set(t * s.spin, t * s.spin * 0.8, i * 0.5);
        burstDummy.scale.setScalar(fadeScale);
        burstDummy.updateMatrix();
        burstMesh.setMatrixAt(i, burstDummy.matrix);
      }
      burstMesh.instanceMatrix.needsUpdate = true;
      if (burstTimer <= 0) burstMesh.visible = false;
    }

    // Animate 19 Named NPCs
    const readiness100 = (activeStateRef?.festivalReadiness ?? 0) >= 100 || forceCelebrate;
    for (const [, entry] of npcEntries) {
      if (entry.def.world !== currentRealm) continue;

      const dx = playerPos.x - entry.def.position[0];
      const dz = playerPos.z - entry.def.position[2];
      const dist = Math.hypot(dx, dz);

      if (cullActive && entry.def.world === 'living' && dist > 64) {
        entry.rig.group.visible = false;
        continue;
      }
      entry.rig.group.visible = true;

      entry.beacon.rotation.y = elapsed * 2.1;
      entry.beacon.position.y = 2.22 + Math.sin(elapsed * 3.2) * 0.06;

      let npcMode: any = entry.def.defaultAnim;
      if (entry.def.id === 'emiliano') {
        npcMode = 'play-guitar';
      } else if (entry.def.id === 'valentina') {
        npcMode = 'dance';
      } else if (readiness100 && entry.def.world === 'living') {
        npcMode = 'dance';
      } else if (!studioState.active && !activeCutscene && dist < 4.2) {
        const faceYaw = Math.atan2(dx, dz);
        entry.currentYaw += shortestAngleDelta(entry.currentYaw, faceYaw) * Math.min(1, dt * 6.0);
        entry.rig.group.rotation.y = entry.currentYaw;
        npcMode = dist < 2.5 ? 'talk' : 'wave';
      } else {
        entry.currentYaw += shortestAngleDelta(entry.currentYaw, entry.baseYaw) * Math.min(1, dt * 3.0);
        entry.rig.group.rotation.y = entry.currentYaw;
      }

      animateArticulatedRig(entry.rig, npcMode, elapsed + entry.def.variant, 0, dt);
    }
  }

  // ---- 12. Proximity Interaction Query ----------------------------------------------------
  function findNearestTarget(): NearbyPromptTarget | null {
    let best: NearbyPromptTarget | null = null;
    const maxDist = 2.85;

    // 1. Named NPCs
    for (const [, entry] of npcEntries) {
      if (entry.def.world !== currentRealm) continue;
      const d = Math.hypot(playerPos.x - entry.def.position[0], playerPos.z - entry.def.position[2]);
      const dy = Math.abs(playerPos.y - entry.def.position[1]);
      if (d <= maxDist && dy <= 2.0 && (!best || d < best.distance)) {
        best = {
          kind: 'npc',
          id: entry.def.id,
          label: `Talk to ${entry.def.name}`,
          distance: d,
          data: entry.def,
        };
      }
    }

    // 2. Ofrenda Pickups
    for (const item of OFRENDA_ITEMS) {
      if (item.questSource || item.world !== currentRealm) continue;
      const meshObj = ofrendaPickupMeshes.get(item.id);
      if (!meshObj?.visible) continue;
      const d = Math.hypot(playerPos.x - item.pickupPosition[0], playerPos.z - item.pickupPosition[2]);
      if (d <= maxDist && (!best || d < best.distance)) {
        best = {
          kind: 'ofrenda-pickup',
          id: item.id,
          label: `Recover ${item.name}`,
          distance: d,
          data: item,
        };
      }
    }

    // 3. World Interactables
    for (const inter of WORLD_INTERACTABLES) {
      if (inter.world !== currentRealm) continue;
      if (inter.type === 'pickup' && !interactableMeshes.get(inter.id)?.visible) continue;
      const d = Math.hypot(playerPos.x - inter.position[0], playerPos.z - inter.position[2]);
      if (d <= maxDist + 0.35 && (!best || d < best.distance)) {
        const prefix =
          inter.type === 'pickup'
            ? 'Collect'
            : inter.type === 'switch'
              ? 'Toggle'
              : inter.type === 'ofrenda'
                ? 'Inspect / Place Offerings on'
                : inter.type === 'math-car-bridge'
                  ? 'Drive / Inspect'
                  : inter.type === 'poster-arch' || inter.type === 'science-poster' || inter.type === 'french-pavilion'
                    ? 'Inspect'
                    : 'Use';
        best = {
          kind: 'interactable',
          id: inter.id,
          label: `${prefix} ${inter.name}`,
          distance: d,
          data: inter,
        };
      }
    }

    // 4. Optional Collectibles
    for (const col of OPTIONAL_COLLECTIBLES) {
      if (col.world !== currentRealm || !collectibleMeshes.get(col.id)?.visible) continue;
      const d = Math.hypot(playerPos.x - col.position[0], playerPos.z - col.position[2]);
      if (d <= maxDist && (!best || d < best.distance)) {
        best = {
          kind: 'collectible',
          id: col.id,
          label: `Collect ${col.name}`,
          distance: d,
          data: col,
        };
      }
    }

    return best;
  }

  // ---- 13. Cutscenes & Mode F Studio Camera Driver (Smooth Bezier + Live Choreography) ----
  function evalQuadBezier(
    p0: [number, number, number],
    p1: [number, number, number] | undefined,
    p2: [number, number, number],
    u: number,
    out: T.Vector3
  ) {
    if (!p1) {
      out.set(
        T.MathUtils.lerp(p0[0], p2[0], u),
        T.MathUtils.lerp(p0[1], p2[1], u),
        T.MathUtils.lerp(p0[2], p2[2], u)
      );
      return out;
    }
    const inv = 1 - u;
    const b0 = inv * inv;
    const b1 = 2 * inv * u;
    const b2 = u * u;
    out.set(
      b0 * p0[0] + b1 * p1[0] + b2 * p2[0],
      b0 * p0[1] + b1 * p1[1] + b2 * p2[1],
      b0 * p0[2] + b1 * p1[2] + b2 * p2[2]
    );
    return out;
  }

  function applyShotChoreography(kind: string | undefined, u: number, elapsed: number, dt: number) {
    if (!kind) return;
    // Hide floating quest beacons during cinematic takes for broadcast-clean visuals!
    for (const [, entry] of npcEntries) entry.beacon.visible = false;

    heroBridgeCar.visible = false;

    if (kind === 'opening_stairs_walk' || kind === 'bridge_match_walk' || kind === 'match-cut-walk') {
      // Shot 01 (00:02–00:12): Ahmed walks along the illuminated stone stairs & nighttime pedestrian pathway
      const z = T.MathUtils.lerp(-4.2, -11.4, u);
      playerRig.group.position.set(0.15, 0.0, z);
      playerRig.group.rotation.y = Math.PI;
      animateArticulatedRig(playerRig, 'walk', elapsed, 0.72, dt);
      const mokhles = npcEntries.get('mokhles');
      if (mokhles) {
        mokhles.rig.group.position.set(1.15, 0, -10.8);
        mokhles.rig.group.rotation.y = -0.35;
        animateArticulatedRig(mokhles.rig, 'wave', elapsed, 0, dt);
      }
    } else if (kind === 'poster_placement') {
      // Shot 02 (00:22): Mokhles attaches the invitation poster to the white angled arch as Ahmed arrives
      const z = T.MathUtils.lerp(-8.8, -10.3, u);
      playerRig.group.position.set(0.35, 0.0, z);
      playerRig.group.rotation.y = Math.PI - 0.55;
      animateArticulatedRig(playerRig, u < 0.72 ? 'walk' : 'interacting', elapsed, 0.58, dt);
      const mokhles = npcEntries.get('mokhles');
      if (mokhles) {
        mokhles.rig.group.position.set(1.45, 0.0, -10.55);
        mokhles.rig.group.rotation.y = 0.85;
        animateArticulatedRig(mokhles.rig, u < 0.55 ? 'interacting' : 'talk', elapsed + 0.4, 0, dt);
      }
    } else if (kind === 'brochure_inspect') {
      // Shot 03 (00:32–00:55): Ahmed & Mokhles inspect the interactive brochure & historical timeline
      playerRig.group.position.set(0.75, 0.0, -10.35);
      playerRig.group.rotation.y = 1.15;
      animateArticulatedRig(playerRig, 'talk', elapsed, 0, dt);
      const mokhles = npcEntries.get('mokhles');
      if (mokhles) {
        mokhles.rig.group.position.set(1.48, 0.0, -10.75);
        mokhles.rig.group.rotation.y = -1.85;
        animateArticulatedRig(mokhles.rig, 'talk', elapsed + 0.7, 0, dt);
      }
    } else if (kind === 'ofrenda_construction') {
      // Shot 04 (01:23): Maya & Ahmed place all 6 family offerings onto the Courtyard Ofrenda
      const orderedIds = OFRENDA_ITEMS.map(o => o.id);
      const litCount = Math.min(6, 1 + Math.floor(u * 6));
      orderedIds.forEach((id, idx) => {
        const m = ofrendaPlacedMeshes.get(id);
        if (m) m.visible = idx < litCount;
      });
      playerRig.group.position.set(-12.5, 0.0, -28.6);
      playerRig.group.rotation.y = 2.65;
      animateArticulatedRig(playerRig, u > 0.75 ? 'celebrating' : 'interacting', elapsed, 0, dt);
      const maya = npcEntries.get('maya');
      if (maya) {
        maya.rig.group.position.set(-11.2, 0.0, -27.9);
        maya.rig.group.rotation.y = -1.35;
        animateArticulatedRig(maya.rig, 'talk', elapsed + 0.5, 0, dt);
      }
    } else if (kind === 'science_exhibit') {
      // Shot 05 (02:19): Omar in crisp white outer shirt explains the A3 Science Poster & 206-bone exhibit
      playerRig.group.position.set(36.7, 0.0, -40.3);
      playerRig.group.rotation.y = 2.05;
      animateArticulatedRig(playerRig, 'talk', elapsed, 0, dt);
      const omar = npcEntries.get('omar');
      if (omar) {
        omar.rig.group.position.set(37.4, 0.0, -41.1);
        omar.rig.group.rotation.y = -0.55;
        animateArticulatedRig(omar.rig, 'talk', elapsed + 0.4, 0, dt);
      }
    } else if (kind === 'math_car_gameplay' || kind === 'math_gameplay' || kind === 'math-live') {
      // Shot 06 (03:04–03:59): Hazem beside Math Poster while hero Festival Car drives all 6 functions!
      rebuildMathCurves({
        trajectory: true,
        arch: true,
        linear: true,
        params: { trajA: -0.5, trajH: 6, trajK: 4, archA: -0.5, archH: 14, archK: 3, linM: 0.25, linB: -3 },
      });
      steadyAssistDeck.visible = true;
      heroBridgeCar.visible = true;
      const xModel = u * 24;
      const { height } = measureBridge(xModel);
      const { height: hAhead } = measureBridge(Math.min(24, xModel + 0.4));
      const carZ = -7.8 - (xModel / 24) * 15.8;
      const carY = 0.58 + (xModel / 24) * 4.2 + height * 0.36;
      const aheadY = 0.58 + (Math.min(24, xModel + 0.4) / 24) * 4.2 + hAhead * 0.36;
      heroBridgeCar.position.set(56.0, carY, carZ);
      heroBridgeCar.rotation.set(Math.atan2(aheadY - carY, 0.26), 0, 0);

      playerRig.group.position.set(53.9, 0.0, -7.2);
      playerRig.group.rotation.y = Math.PI - 0.35;
      animateArticulatedRig(playerRig, u > 0.8 ? 'celebrating' : 'talk', elapsed, 0, dt);
      const hazem = npcEntries.get('hazem');
      if (hazem) {
        hazem.rig.group.position.set(53.3, 0.0, -6.4);
        hazem.rig.group.rotation.y = 2.65;
        animateArticulatedRig(hazem.rig, 'talk', elapsed + 0.3, 0, dt);
      }
    } else if (kind === 'portal_activation' || kind === 'portal-activate') {
      // Shot 07 (04:34 → Crossing): Guardian Malek activates the Sky Portal as Ahmed crosses
      rebuildMathCurves({
        trajectory: true,
        arch: true,
        linear: true,
        params: { trajA: -0.5, trajH: 6, trajK: 4, archA: -0.5, archH: 14, archK: 3, linM: 0.25, linB: -3 },
      });
      const z = T.MathUtils.lerp(-11.2, -23.2, u);
      const y = T.MathUtils.lerp(1.5, 6.42, u);
      playerRig.group.position.set(56.0, y, z);
      playerRig.group.rotation.y = Math.PI;
      animateArticulatedRig(playerRig, u < 0.85 ? 'walk' : 'celebrating', elapsed, 0.72, dt);
      const malek = npcEntries.get('malek');
      if (malek) {
        malek.rig.group.position.set(57.8, 0.0, -10.2);
        malek.rig.group.rotation.y = -2.6;
        animateArticulatedRig(malek.rig, 'wave', elapsed + 0.3, 0, dt);
      }
    } else if (kind === 'skyline_reveal') {
      playerRig.group.position.set(58.0, 82.0, -102.4);
      playerRig.group.rotation.y = Math.PI;
      animateArticulatedRig(playerRig, 'idle', elapsed, 0, dt);
    } else if (kind === 'spirit_street_walk' || kind === 'street-walk') {
      const x = T.MathUtils.lerp(80.6, 86.2, u);
      const z = T.MathUtils.lerp(-118.0, -139.0, u);
      playerRig.group.position.set(x, 82.055, z);
      playerRig.group.rotation.y = Math.PI - 0.26;
      animateArticulatedRig(playerRig, 'walk', elapsed, 0.68, dt);
    } else if (kind === 'skeleton_conversation' || kind === 'skeleton-chat') {
      playerRig.group.position.set(56.9, 82.0, -103.5);
      playerRig.group.rotation.y = Math.PI + 0.55;
      animateArticulatedRig(playerRig, 'interacting', elapsed, 0, dt);
      const camila = npcEntries.get('camila');
      if (camila) {
        camila.rig.group.rotation.y = 0.55;
        animateArticulatedRig(camila.rig, 'talk', elapsed + 0.6, 0, dt);
      }
    } else if (kind === 'interior_explore' || kind === 'interior-pan') {
      playerRig.group.position.set(96.8, 82.055, -115.1);
      playerRig.group.rotation.y = -Math.PI / 2;
      animateArticulatedRig(playerRig, 'interacting', elapsed, 0, dt);
    } else if (kind === 'memory_recovery' || kind === 'memory-shrine') {
      playerRig.group.position.set(40.1, 82.055, -99.5);
      playerRig.group.rotation.y = 2.25;
      animateArticulatedRig(playerRig, 'interacting', elapsed, 0, dt);
    } else if (kind === 'platforming_run' || kind === 'platform-leaps') {
      rebuildMathCurves({
        trajectory: true,
        arch: true,
        linear: true,
        params: { trajA: -0.5, trajH: 6, trajK: 4, archA: -0.5, archH: 14, archK: 3, linM: 0.25, linB: -3 },
      });
      const pads = BRIDGE_MATH_CHALLENGES.platforms;
      const maxSeg = pads.length - 1;
      const segFloat = u * maxSeg;
      const segIdx = Math.min(maxSeg - 1, Math.floor(segFloat));
      const segT = segFloat - segIdx;
      const pA = pads[segIdx];
      const pB = pads[segIdx + 1];
      const hopArc = Math.sin(segT * Math.PI) * 1.05;
      playerRig.group.position.set(
        T.MathUtils.lerp(pA.x, pB.x, segT),
        T.MathUtils.lerp(pA.y, pB.y, segT) + hopArc,
        T.MathUtils.lerp(pA.z, pB.z, segT)
      );
      playerRig.group.rotation.y = Math.PI;
      animateArticulatedRig(playerRig, hopArc > 0.25 ? 'jump' : 'run', elapsed, 1.0, dt);
    } else if (kind === 'guitarist_performance' || kind === 'rhythm_concert' || kind === 'guitar-solo' || kind === 'concert') {
      rhythmStageEnergy = 0.92;
      playerRig.group.position.set(58.0, 82.585, -198.2);
      playerRig.group.rotation.y = Math.PI;
      animateArticulatedRig(playerRig, 'celebrating', elapsed, 0, dt);
    } else if (kind === 'festival_finale' || kind === 'finale-dance') {
      // Shot 12 (Final Celebration): All 7 Class 10E hosts + Abuela Elena celebrate around the Courtyard Ofrenda!
      readiness25Group.visible = true;
      readiness50Group.visible = true;
      readiness75Group.visible = true;
      readiness100Group.visible = true;
      for (const [, m] of ofrendaPlacedMeshes) m.visible = true;
      playerRig.group.position.set(-12.7, 0, -28.9);
      playerRig.group.rotation.y = 2.85;
      animateArticulatedRig(playerRig, 'celebrating', elapsed, 0, dt);
      const finaleRing: [string, number, number, number][] = [
        ['abuela-elena', -12.0, -29.5, -0.55],
        ['maya', -11.1, -28.2, -1.2],
        ['mokhles', -14.6, -28.6, 0.95],
        ['omar', -15.2, -29.6, 0.75],
        ['hazem', -11.3, -29.8, -0.85],
        ['sara', -14.1, -30.1, 0.45],
        ['malek', -12.9, -30.4, 0.1],
      ];
      finaleRing.forEach(([id, fx, fz, fyaw], idx) => {
        const ent = npcEntries.get(id);
        if (ent) {
          ent.rig.group.position.set(fx, 0, fz);
          ent.rig.group.rotation.y = fyaw;
          animateArticulatedRig(ent.rig, idx % 2 === 0 ? 'dance' : 'celebrating', elapsed + idx * 0.35, 0, dt);
        }
      });
    }
  }

  function playCutscene(spec: NonNullable<typeof activeCutscene>) {
    activeCutscene = { ...spec, elapsed: 0, paused: false };
    if (spec.world === 'afterlife') switchRealm('afterlife');
    else switchRealm('living');
  }

  function playPresetShot(shotId: string, speed = 1.0, onComplete?: () => void) {
    const shot = CINEMATIC_SHOTS.find(s => s.id === shotId) as any;
    if (!shot) return false;
    lastPresetShotId = shot.id;
    playCutscene({
      id: shot.id,
      world: shot.world as 'living' | 'afterlife',
      elapsed: 0,
      duration: shot.duration,
      speed,
      paused: false,
      fromPos: [...shot.fromPos] as [number, number, number],
      midPos: shot.midPos ? ([...shot.midPos] as [number, number, number]) : undefined,
      toPos: [...shot.toPos] as [number, number, number],
      fromLook: [...shot.fromLook] as [number, number, number],
      midLook: shot.midLook ? ([...shot.midLook] as [number, number, number]) : undefined,
      toLook: [...shot.toLook] as [number, number, number],
      fov: shot.fov,
      choreography: shot.choreography,
      onComplete: () => {
        if (activeStateRef) syncFromState(activeStateRef);
        onComplete?.();
      },
    });
    return true;
  }

  function playBridgeCrossingCutscene(onComplete?: () => void) {
    void ctx.prepareOtherWorld();
    activeCutscene = {
      id: 'chapter6_sky_bridge',
      world: 'crossing',
      elapsed: 0,
      duration: 10.5,
      speed: 1.0,
      paused: false,
      fromPos: [56.0, 6.8, -22.5],
      toPos: [58.0, 84.2, -101.2],
      fromLook: [57.2, 34.0, -28.0],
      toLook: [58.0, 83.8, -124.0],
      fov: 58,
      onComplete: () => {
        teleportPlayer('afterlife', [58.0, 82.0, -101.2], 0);
        onComplete?.();
      },
    };
  }

  function jumpStudioLocation(locId: string) {
    const loc = CINEMATIC_LOCATIONS.find(l => l.id === locId);
    if (!loc) return false;
    activeCutscene = null;
    studioState.active = true;
    studioState.world = loc.world as 'living' | 'afterlife';
    studioState.basePos.fromArray(loc.pos);
    studioState.baseLook.fromArray(loc.look);
    studioState.orbitYaw = 0;
    studioState.orbitPitch = 0;
    studioState.dolly = 0;
    studioState.panX = 0;
    studioState.panY = 0;
    studioState.fov = loc.fov;
    switchRealm(studioState.world);
    if (activeStateRef) syncFromState(activeStateRef);
    return true;
  }

  const tmpCamPos = new T.Vector3();
  const tmpCamLook = new T.Vector3();

  function updateCameraDriver(
    dt: number,
    elapsed: number,
    camera: T.PerspectiveCamera,
    callbacks: { onPortalReached: () => void; onFallRespawn: () => void }
  ) {
    const isShotPaused = Boolean(activeCutscene?.paused);
    const effectiveTime = studioState.freezeWorld || isShotPaused ? 0 : elapsed;
    if (!studioState.freezeWorld && !isShotPaused) {
      updateWorldActors(dt, effectiveTime);
    }

    // 1) Active Cutscene or Preset Shot
    if (activeCutscene) {
      playerRig.group.visible = activeCutscene.choreography !== 'skyline';
      if (!activeCutscene.paused) {
        activeCutscene.elapsed += dt * activeCutscene.speed;
      }
      const rawU = T.MathUtils.clamp(activeCutscene.elapsed / activeCutscene.duration, 0, 1);
      const u = smoothstep(rawU);

      if (activeCutscene.world === 'crossing') {
        playerRig.group.visible = true;
        playerRig.group.rotation.y = Math.PI;
        animateArticulatedRig(playerRig, 'walk', elapsed, 0.65, dt);
        if (rawU < 0.32) {
          if (currentRealm !== 'living') switchRealm('living');
          const uLiv = smoothstep(rawU / 0.32);
          const lx = T.MathUtils.lerp(56.0, 57.2, uLiv);
          const ly = T.MathUtils.lerp(2.2, 31.0, uLiv);
          const lz = T.MathUtils.lerp(-16.8, -26.2, uLiv);
          playerRig.group.position.set(lx, ly, lz);
          camera.position.set(lx + Math.sin(uLiv * Math.PI) * 1.4, ly + 1.85, lz + 3.8);
          camera.lookAt(57.2, T.MathUtils.lerp(18.0, 38.0, uLiv), -28.0);
        } else {
          if (currentRealm !== 'afterlife') switchRealm('afterlife');
          const uBridge = smoothstep((rawU - 0.32) / 0.68);
          const pt = underworldBridgePoint(uBridge);
          playerRig.group.position.set(pt.x, pt.y + 0.04, pt.z);
          camera.position.set(pt.x + Math.sin(uBridge * Math.PI) * 1.5, pt.y + 1.95, pt.z + 3.6);
          camera.lookAt(pt.x, pt.y + 1.35, pt.z - 14.0);
        }
        camera.fov = T.MathUtils.lerp(54, 60, u);
        camera.updateProjectionMatrix();
      } else {
        applyShotChoreography(activeCutscene.choreography, u, elapsed, isShotPaused ? 0 : dt);
        evalQuadBezier(activeCutscene.fromPos, activeCutscene.midPos, activeCutscene.toPos, u, tmpCamPos);
        evalQuadBezier(activeCutscene.fromLook, activeCutscene.midLook, activeCutscene.toLook, u, tmpCamLook);
        camera.position.copy(tmpCamPos);
        camera.lookAt(tmpCamLook);
        if (camera.fov !== activeCutscene.fov) {
          camera.fov = activeCutscene.fov;
          camera.updateProjectionMatrix();
        }
      }

      if (rawU >= 1 && !activeCutscene.paused) {
        const doneCb = activeCutscene.onComplete;
        activeCutscene = null;
        doneCb?.();
      }
      return true;
    }

    // 2) Mode F: Manual Studio Camera Rig
    if (studioState.active) {
      for (const [, entry] of npcEntries) entry.beacon.visible = false;
      const look = studioState.baseLook.clone();
      look.x += studioState.panX;
      look.y += studioState.panY;
      const offset = studioState.basePos.clone().sub(studioState.baseLook);
      const spherical = new T.Spherical().setFromVector3(offset);
      spherical.theta += studioState.orbitYaw;
      spherical.phi = T.MathUtils.clamp(spherical.phi + studioState.orbitPitch, 0.15, Math.PI - 0.15);
      spherical.radius = Math.max(0.8, spherical.radius - studioState.dolly);
      offset.setFromSpherical(spherical);
      camera.position.copy(look).add(offset);
      camera.lookAt(look);
      if (camera.fov !== studioState.fov) {
        camera.fov = studioState.fov;
        camera.updateProjectionMatrix();
      }
      return true;
    }

    // 3) Mode C: Playable 3rd-Person Adventure Controller (portrait-aware vertical FOV)
    const portraitFov = camera.aspect < 1 ? T.MathUtils.lerp(58, 68, T.MathUtils.clamp((1 - camera.aspect) / 0.55, 0, 1)) : 58;
    if (Math.abs(camera.fov - portraitFov) > 0.05) {
      camera.fov = portraitFov;
      camera.updateProjectionMatrix();
    }
    stepPlayerController(dt, elapsed, camera, callbacks.onPortalReached, callbacks.onFallRespawn);
    return true;
  }

  return {
    setVisible(visible: boolean) {
      livingLayer.visible = visible;
      afterlifeLayer.visible = visible;
      if (!visible) {
        heldKeys.clear();
        virtualStick.x = 0;
        virtualStick.y = 0;
        activeCutscene = null;
        studioState.active = false;
      }
    },
    syncFromState,
    switchRealm,
    teleportPlayer,
    findNearestTarget,
    updateCameraDriver,
    playCutscene,
    playPresetShot,
    playBridgeCrossingCutscene,
    skipCutscene() {
      if (!activeCutscene) return false;
      const cb = activeCutscene.onComplete;
      activeCutscene = null;
      cb?.();
      return true;
    },
    isCutscenePlaying: () => Boolean(activeCutscene),
    setCutscenePaused(paused?: boolean) {
      if (!activeCutscene) return false;
      activeCutscene.paused = paused !== undefined ? paused : !activeCutscene.paused;
      return Boolean(activeCutscene.paused);
    },
    isCutscenePaused: () => Boolean(activeCutscene?.paused),
    setCutsceneSpeed(speed: number) {
      const s = T.MathUtils.clamp(speed, 0.15, 3.0);
      studioState.speed = s;
      if (activeCutscene) activeCutscene.speed = s;
    },
    replayLastShot(speed?: number, onComplete?: () => void) {
      return playPresetShot(lastPresetShotId, speed ?? studioState.speed, onComplete);
    },
    getCutsceneProgress: () =>
      activeCutscene
        ? {
            id: activeCutscene.id,
            progress: T.MathUtils.clamp(activeCutscene.elapsed / activeCutscene.duration, 0, 1),
            paused: Boolean(activeCutscene.paused),
            speed: activeCutscene.speed,
          }
        : null,
    getObjectiveTarget: findActiveObjectivePoint,
    triggerPlayerActionAnim(kind: PlayerAnimState, duration = 0.65) {
      actionAnimKind = kind;
      actionAnimTimer = duration;
    },
    triggerCelebrationBurst,
    setForceCelebrate(enabled: boolean) {
      forceCelebrate = enabled;
    },
    setRhythmStageEnergy(energy: number) {
      rhythmStageEnergy = T.MathUtils.clamp(energy, 0, 1);
    },
    // Input handlers
    setKey(code: string, down: boolean) {
      if (down) {
        heldKeys.add(code);
        if (code === 'Space') jumpQueued = true;
      } else {
        heldKeys.delete(code);
      }
    },
    clearInput() {
      heldKeys.clear();
      virtualStick.x = 0;
      virtualStick.y = 0;
      jumpQueued = false;
      pointerDrag = null;
    },
    queueJump() {
      jumpQueued = true;
    },
    toggleSprint(force?: boolean) {
      sprintToggled = force !== undefined ? force : !sprintToggled;
      return sprintToggled;
    },
    setVirtualStick(x: number, y: number) {
      virtualStick.x = T.MathUtils.clamp(x, -1, 1);
      virtualStick.y = T.MathUtils.clamp(y, -1, 1);
    },
    rotateCamera(deltaX: number, deltaY: number) {
      const sens = activeStateRef?.settings?.cameraSensitivity ?? 1.0;
      if (studioState.active) {
        studioState.orbitYaw -= deltaX * 0.0045 * sens;
        studioState.orbitPitch = T.MathUtils.clamp(studioState.orbitPitch - deltaY * 0.0038 * sens, -1.1, 1.1);
      } else {
        camYaw -= deltaX * 0.0046 * sens;
        camPitch = T.MathUtils.clamp(camPitch - deltaY * 0.0036 * sens, -0.78, 0.58);
      }
    },
    attachPointerListeners(canvas: HTMLElement, onCameraLook?: () => void) {
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0 || pointerDrag) return;
        pointerDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      };
      const onMove = (e: PointerEvent) => {
        if (!pointerDrag || pointerDrag.id !== e.pointerId) return;
        const dx = e.clientX - pointerDrag.x;
        const dy = e.clientY - pointerDrag.y;
        pointerDrag.x = e.clientX;
        pointerDrag.y = e.clientY;
        if (Math.abs(dx) + Math.abs(dy) > 0) {
          this.rotateCamera(dx, dy);
          onCameraLook?.();
        }
      };
      const onUp = (e: PointerEvent) => {
        if (pointerDrag && pointerDrag.id === e.pointerId) pointerDrag = null;
      };
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      return () => {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
    },
    // Studio controls
    studioState,
    jumpStudioLocation,
    setStudioMode(active: boolean) {
      if (active && !studioState.active) {
        savedStudioPlayerPose = {
          world: currentRealm,
          pos: playerPos.clone(),
          playerYaw,
          camYaw,
        };
      }
      studioState.active = active;
      if (active) {
        jumpStudioLocation(CINEMATIC_LOCATIONS[0].id);
      } else {
        activeCutscene = null;
        if (savedStudioPlayerPose) {
          switchRealm(savedStudioPlayerPose.world);
          playerPos.copy(savedStudioPlayerPose.pos);
          playerYaw = savedStudioPlayerPose.playerYaw;
          camYaw = savedStudioPlayerPose.camYaw;
          playerRig.group.position.copy(playerPos);
          playerRig.group.rotation.y = playerYaw;
          savedStudioPlayerPose = null;
        }
        if (activeStateRef) syncFromState(activeStateRef);
      }
    },
    getPlayerPose: () => ({
      world: currentRealm,
      position: [playerPos.x, playerPos.y, playerPos.z] as [number, number, number],
      // `yaw` is the camera yaw, matching what teleportPlayer() expects (yaw = 0 looks North).
      // player rig faces cameraYaw + Math.PI; keep camYaw exposed separately for the studio restore.
      yaw: camYaw,
      camYaw,
    }),
  };
}
