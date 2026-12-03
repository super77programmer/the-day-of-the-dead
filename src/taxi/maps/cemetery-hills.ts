/**
 * Cemetery Hills at Night — winding hill roads through the cemetery hills,
 * defaulting to night with candlelit stops.
 *
 * Reuses the town's street scale (TAXI_ROAD) and sits beside the same scale
 * as the cemetery district in src/world/neighborhood.ts (the guitarist's
 * tomb and cemetery lanes around x 54..66, z -31..-21). Switchback grades
 * climb from the cemetery gate to the hilltop overlook, with a spur to the
 * family mausoleum and a descent toward the valley rest stop.
 *
 * Default time of day: night. The player can switch to day or dusk at any
 * time; every sky preset exists for this map.
 */

import type {MapDefinition, RoadEdge, RoadNode, PassengerStop, SpawnPoint} from './types';
import {skySetting, TAXI_ROAD} from './types';

const {width, lanes, tileLength} = TAXI_ROAD;

/** Sampled points in a straight grade between two nodes. */
function grade(a: [number, number, number], b: [number, number, number], samples: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  return points;
}

const CEMETERY_NODES: RoadNode[] = [
  {id: 'cemetery-gate', position: [0, 0, 0], label: 'Cemetery Gate', labelEs: 'Puerta del Cementerio'},
  {id: 'hairpin-left-1', position: [-20, 4, 30], label: 'Hairpin One', labelEs: 'Horquilla Uno'},
  {id: 'hairpin-right-2', position: [20, 9, 60], label: 'Hairpin Two', labelEs: 'Horquilla Dos'},
  {id: 'hairpin-left-3', position: [-20, 14, 90], label: 'Hairpin Three', labelEs: 'Horquilla Tres'},
  {id: 'hilltop-overlook', position: [0, 18, 118], label: 'Hilltop Overlook', labelEs: 'Mirador de la Colina'},
  {id: 'mausoleum-spur', position: [12, 16, 104], label: 'Mausoleum Spur', labelEs: 'Ramal del Mausoleo'},
  {id: 'descent-right', position: [26, 10, 140], label: 'Descent Right', labelEs: 'Descenso Derecha'},
  {id: 'valley-rest', position: [0, 4, 162], label: 'Valley Rest', labelEs: 'Descanso del Valle'},
];

const CEMETERY_EDGES: RoadEdge[] = [
  {id: 'cemetery-edge-gate', from: 'cemetery-gate', to: 'hairpin-left-1', centerline: grade([0, 0, 0], [-20, 4, 30], 10), lanes, speedLimitKmh: 30},
  {id: 'cemetery-edge-left1', from: 'hairpin-left-1', to: 'hairpin-right-2', centerline: grade([-20, 4, 30], [20, 9, 60], 10), lanes, speedLimitKmh: 30},
  {id: 'cemetery-edge-right2', from: 'hairpin-right-2', to: 'hairpin-left-3', centerline: grade([20, 9, 60], [-20, 14, 90], 10), lanes, speedLimitKmh: 30},
  {id: 'cemetery-edge-left3', from: 'hairpin-left-3', to: 'hilltop-overlook', centerline: grade([-20, 14, 90], [0, 18, 118], 10), lanes, speedLimitKmh: 30},
  {id: 'cemetery-edge-mausoleum', from: 'hilltop-overlook', to: 'mausoleum-spur', centerline: grade([0, 18, 118], [12, 16, 104], 4), lanes, speedLimitKmh: 20},
  {id: 'cemetery-edge-descent', from: 'hilltop-overlook', to: 'descent-right', centerline: grade([0, 18, 118], [26, 10, 140], 10), lanes, speedLimitKmh: 30},
  {id: 'cemetery-edge-valley', from: 'descent-right', to: 'valley-rest', centerline: grade([26, 10, 140], [0, 4, 162], 6), lanes, speedLimitKmh: 30},
];

const CEMETERY_SPAWNS: SpawnPoint[] = [
  {id: 'spawn-cemetery-gate', edge: 'cemetery-edge-gate', lane: 1, distance: 12},
  {id: 'spawn-hilltop-overlook', edge: 'cemetery-edge-left3', lane: 1, distance: 30},
];

const CEMETERY_STOPS: PassengerStop[] = [
  {
    id: 'stop-candle-vigil',
    edge: 'cemetery-edge-gate',
    lane: 0,
    distance: 24,
    label: 'Candle Vigil',
    labelEs: 'Vigil de Veladoras',
    curb: 'left',
  },
  {
    id: 'stop-hilltop-overlook',
    edge: 'cemetery-edge-left3',
    lane: 2,
    distance: 32,
    label: 'Hilltop Overlook',
    labelEs: 'Mirador de la Colina',
    curb: 'right',
  },
  {
    id: 'stop-family-mausoleum',
    edge: 'cemetery-edge-mausoleum',
    lane: 0,
    distance: 14,
    label: 'Family Mausoleum',
    labelEs: 'Mausoleo Familiar',
    curb: 'left',
  },
];

const TRIANGLES_PER_TILE = 156;
let estimatedTiles = 0;
for (const edge of CEMETERY_EDGES) {
  let length = 0;
  for (let i = 1; i < edge.centerline.length; i++) {
    const a = edge.centerline[i - 1];
    const b = edge.centerline[i];
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  estimatedTiles += Math.ceil(length / tileLength);
}

export const map: MapDefinition = Object.freeze({
  id: 'cemetery-hills',
  title: 'Cemetery Hills at Night',
  titleEs: 'Colinas del Cementerio de Noche',
  summary: 'Winding switchback roads through the cemetery hills by night: the candle vigil, the hilltop overlook and the family mausoleum.',
  summaryEs: 'Carreteras de horquilla sinuosas por las colinas del cementerio de noche: la vigilia de veladoras, el mirador de la colina y el mausoleo familiar.',
  defaultTimeOfDay: 'night',
  roadWidth: width,
  lanes,
  tileLength,
  nodes: CEMETERY_NODES,
  edges: CEMETERY_EDGES,
  spawns: CEMETERY_SPAWNS,
  stops: CEMETERY_STOPS,
  sky: Object.freeze({
    day: skySetting('day', 'Day', 'Día'),
    dusk: skySetting('dusk', 'Dusk', 'Atardecer'),
    night: skySetting('night', 'Night', 'Noche'),
  }),
  camera: {position: [-8, 32, -18] as [number, number, number], lookAt: [0, 12, 85] as [number, number, number], fov: 55},
  perf: Object.freeze({
    estimatedTiles,
    estimatedDrawCalls: 3,
    estimatedTriangles: estimatedTiles * TRIANGLES_PER_TILE,
  }),
});
