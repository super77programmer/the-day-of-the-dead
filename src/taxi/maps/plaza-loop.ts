/**
 * Old Town Plaza Loop — a closed driving loop around the town plaza.
 *
 * Reuses the town's street scale (TAXI_ROAD: 10.6 m wide, 24 m tiles, three
 * lanes) and sits at the same scale as the Calle de las Flores streets in
 * src/world/neighborhood.ts. The centreline is an ellipse arc around the
 * plaza, so the road is a drivable loop: a taxi can circle indefinitely.
 *
 * Default time of day: day. The player can switch to dusk or night at any
 * time; every sky preset exists for this map.
 */

import type {MapDefinition, RoadEdge, RoadNode, PassengerStop, SpawnPoint} from './types';
import {skySetting, TAXI_ROAD} from './types';

const {width, lanes, tileLength} = TAXI_ROAD;

const TAU = Math.PI * 2;

/** Sampled points along an ellipse arc (x = rx*cos(a), z = rz*sin(a)). */
function plazaArc(rx: number, rz: number, a1: number, a2: number, samples: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const a = a1 + (a2 - a1) * (i / samples);
    points.push([rx * Math.cos(a), 0, rz * Math.sin(a)]);
  }
  return points;
}

// Eight cardinal/intercardinal nodes around the plaza (rx 38 m, rz 30 m).
const PLAZA_NODES: RoadNode[] = [
  {id: 'plaza-north', position: [0, 0, 30], label: 'Plaza North', labelEs: 'Norte de la plaza'},
  {id: 'plaza-north-east', position: [26.87, 0, 21.21], label: 'Plaza North East', labelEs: 'Noreste de la plaza'},
  {id: 'plaza-east', position: [38, 0, 0], label: 'Plaza East', labelEs: 'Este de la plaza'},
  {id: 'plaza-south-east', position: [26.87, 0, -21.21], label: 'Plaza South East', labelEs: 'Sureste de la plaza'},
  {id: 'plaza-south', position: [0, 0, -30], label: 'Plaza South', labelEs: 'Sur de la plaza'},
  {id: 'plaza-south-west', position: [-26.87, 0, -21.21], label: 'Plaza South West', labelEs: 'Suroeste de la plaza'},
  {id: 'plaza-west', position: [-38, 0, 0], label: 'Plaza West', labelEs: 'Oeste de la plaza'},
  {id: 'plaza-north-west', position: [-26.87, 0, 21.21], label: 'Plaza North West', labelEs: 'Noroeste de la plaza'},
];

const angles = [Math.PI / 2, Math.PI / 4, 0, -Math.PI / 4, -Math.PI / 2, -3 * Math.PI / 4, Math.PI, 3 * Math.PI / 4];

const PLAZA_EDGES: RoadEdge[] = [];
for (let i = 0; i < PLAZA_NODES.length; i++) {
  const from = PLAZA_NODES[i];
  const to = PLAZA_NODES[(i + 1) % PLAZA_NODES.length];
  PLAZA_EDGES.push({
    id: `plaza-edge-${i}`,
    from: from.id,
    to: to.id,
    centerline: plazaArc(38, 30, angles[i], angles[(i + 1) % angles.length], 9),
    lanes,
    speedLimitKmh: 22,
  });
}

const PLAZA_SPAWNS: SpawnPoint[] = [
  {id: 'spawn-plaza-north', edge: 'plaza-edge-0', lane: 1, distance: 18},
  {id: 'spawn-plaza-east', edge: 'plaza-edge-2', lane: 1, distance: 18},
  {id: 'spawn-plaza-south', edge: 'plaza-edge-4', lane: 1, distance: 18},
  {id: 'spawn-plaza-west', edge: 'plaza-edge-6', lane: 1, distance: 18},
];

const PLAZA_STOPS: PassengerStop[] = [
  {
    id: 'stop-plaza-bandstand',
    edge: 'plaza-edge-0',
    lane: 2,
    distance: 22,
    label: 'Plaza Bandstand',
    labelEs: 'Kiosco de la Plaza',
    curb: 'right',
  },
  {
    id: 'stop-panaderia-la-memoria',
    edge: 'plaza-edge-2',
    lane: 0,
    distance: 20,
    label: "Panadería La Memoria",
    labelEs: "Panadería La Memoria",
    curb: 'left',
  },
  {
    id: 'stop-community-ofrenda',
    edge: 'plaza-edge-6',
    lane: 0,
    distance: 18,
    label: 'Community Ofrenda',
    labelEs: 'Ofrenda Comunitaria',
    curb: 'left',
  },
  {
    id: 'stop-cemetery-gate',
    edge: 'plaza-edge-4',
    lane: 2,
    distance: 22,
    label: 'Cemetery Gate',
    labelEs: 'Puerta del Panteón',
    curb: 'right',
  },
];

// Per tile: asphalt 12 + kerbs 24 + two lane-dash boundaries × 5 dashes × 2 = 20 → 56 triangles.
const TRIANGLES_PER_TILE = 156;
let estimatedTiles = 0;
for (const edge of PLAZA_EDGES) {
  let length = 0;
  for (let i = 1; i < edge.centerline.length; i++) {
    const a = edge.centerline[i - 1];
    const b = edge.centerline[i];
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  estimatedTiles += Math.ceil(length / tileLength);
}

export const map: MapDefinition = Object.freeze({
  id: 'plaza-loop',
  title: 'Old Town Plaza Loop',
  titleEs: 'Bucle de la Plaza Vieja',
  summary: 'A closed loop around the heart of town: pass the bandstand, the bakery, the community ofrenda and the cemetery gate.',
  summaryEs: 'Un bucle cerrado alrededor del corazón del pueblo: pasa por el kiosco, la panadería, la ofrenda comunitaria y la puerta del panteón.',
  defaultTimeOfDay: 'day',
  roadWidth: width,
  lanes,
  tileLength,
  nodes: PLAZA_NODES,
  edges: PLAZA_EDGES,
  spawns: PLAZA_SPAWNS,
  stops: PLAZA_STOPS,
  sky: Object.freeze({
    day: skySetting('day', 'Day', 'Día'),
    dusk: skySetting('dusk', 'Dusk', 'Atardecer'),
    night: skySetting('night', 'Night', 'Noche'),
  }),
  camera: {position: [0, 15, -56] as [number, number, number], lookAt: [0, 0, 0] as [number, number, number], fov: 55},
  perf: Object.freeze({
    estimatedTiles,
    estimatedDrawCalls: 3,
    estimatedTriangles: estimatedTiles * TRIANGLES_PER_TILE,
  }),
});
