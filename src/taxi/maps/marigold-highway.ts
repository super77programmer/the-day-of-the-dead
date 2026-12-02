/**
 * Marigold Highway with Bridge — a highway across town with a marigold bridge
 * over the Canal de Flores.
 *
 * Reuses the town's street scale (TAXI_ROAD) and the bridge idea from the
 * town's marigold bridge crossings. The centreline climbs a gentle arch over
 * the canal (peak 7 m at mid-span, sampled like the town's measured bridge
 * profiles), then continues straight on both sides.
 *
 * Default time of day: day. The player can switch to dusk or night at any
 * time; every sky preset exists for this map.
 */

import type {MapDefinition, RoadEdge, RoadNode, PassengerStop, SpawnPoint} from './types';
import {skySetting, TAXI_ROAD} from './types';

const {width, lanes, tileLength} = TAXI_ROAD;

const HIGHWAY_NODES: RoadNode[] = [
  {id: 'highway-south', position: [-144, 0, 0], label: 'Highway South', labelEs: 'Sur de la carretera'},
  {id: 'approach-west', position: [-72, 0, 0], label: 'Approach West', labelEs: 'Acceso Oeste'},
  {id: 'bridge-west', position: [-16, 0, 0], label: 'Bridge West', labelEs: 'Puente Oeste'},
  {id: 'bridge-east', position: [16, 0, 0], label: 'Bridge East', labelEs: 'Puente Este'},
  {id: 'approach-east', position: [72, 0, 0], label: 'Approach East', labelEs: 'Acceso Este'},
  {id: 'highway-north', position: [144, 0, 0], label: 'Highway North', labelEs: 'Norte de la carretera'},
];

/** Arch centreline over the canal: x runs across the bridge, y peaks at 7 m. */
function bridgeArc(samples: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  const span = 32;
  const rise = 7;
  for (let i = 0; i <= samples; i++) {
    const s = i / samples;
    const x = -span / 2 + span * s;
    const y = rise * Math.sin(Math.PI * s);
    points.push([x, y, 0]);
  }
  return points;
}

const HIGHWAY_EDGES: RoadEdge[] = [
  {
    id: 'highway-edge-south',
    from: 'highway-south',
    to: 'approach-west',
    centerline: [
      [-144, 0, 0],
      [-108, 0, 0],
      [-72, 0, 0],
    ],
    lanes,
    speedLimitKmh: 70,
  },
  {
    id: 'highway-edge-approach-west',
    from: 'approach-west',
    to: 'bridge-west',
    centerline: [
      [-72, 0, 0],
      [-44, 0, 0],
      [-16, 0, 0],
    ],
    lanes,
    speedLimitKmh: 70,
  },
  {
    id: 'highway-edge-bridge',
    from: 'bridge-west',
    to: 'bridge-east',
    centerline: bridgeArc(12),
    lanes,
    speedLimitKmh: 40,
  },
  {
    id: 'highway-edge-approach-east',
    from: 'bridge-east',
    to: 'approach-east',
    centerline: [
      [16, 0, 0],
      [44, 0, 0],
      [72, 0, 0],
    ],
    lanes,
    speedLimitKmh: 70,
  },
  {
    id: 'highway-edge-north',
    from: 'approach-east',
    to: 'highway-north',
    centerline: [
      [72, 0, 0],
      [108, 0, 0],
      [144, 0, 0],
    ],
    lanes,
    speedLimitKmh: 70,
  },
];

const HIGHWAY_SPAWNS: SpawnPoint[] = [
  {id: 'spawn-highway-south', edge: 'highway-edge-south', lane: 1, distance: 36, headingYaw: 0},
  {id: 'spawn-highway-north', edge: 'highway-edge-north', lane: 1, distance: 36, headingYaw: Math.PI},
];

const HIGHWAY_STOPS: PassengerStop[] = [
  {
    id: 'stop-toll-plaza',
    edge: 'highway-edge-approach-west',
    lane: 0,
    distance: 40,
    label: 'Toll Plaza',
    labelEs: 'Caseta de Peaje',
    curb: 'left',
  },
  {
    id: 'stop-marigold-bridge',
    edge: 'highway-edge-bridge',
    lane: 2,
    distance: 16,
    label: 'Marigold Bridge',
    labelEs: 'Puente de Cempasúchil',
    curb: 'right',
  },
  {
    id: 'stop-roadside-shrine',
    edge: 'highway-edge-north',
    lane: 0,
    distance: 40,
    label: 'Roadside Shrine',
    labelEs: 'Santuario del Camino',
    curb: 'left',
  },
];

const TRIANGLES_PER_TILE = 156;
let estimatedTiles = 0;
for (const edge of HIGHWAY_EDGES) {
  let length = 0;
  for (let i = 1; i < edge.centerline.length; i++) {
    const a = edge.centerline[i - 1];
    const b = edge.centerline[i];
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  estimatedTiles += Math.ceil(length / tileLength);
}

export const map: MapDefinition = Object.freeze({
  id: 'marigold-highway',
  title: 'Marigold Highway with Bridge',
  titleEs: 'Carretera de Cempasúchil con Puente',
  summary: 'A cross-town highway with a marigold bridge over the Canal de Flores: toll plaza, bridge viewpoint and roadside shrine.',
  summaryEs: 'Una carretera transversal con un puente de cempasúchil sobre el Canal de Flores: caseta de peaje, mirador del puente y santuario del camino.',
  defaultTimeOfDay: 'day',
  roadWidth: width,
  lanes,
  tileLength,
  nodes: HIGHWAY_NODES,
  edges: HIGHWAY_EDGES,
  spawns: HIGHWAY_SPAWNS,
  stops: HIGHWAY_STOPS,
  sky: Object.freeze({
    day: skySetting('day', 'Day', 'Día'),
    dusk: skySetting('dusk', 'Dusk', 'Atardecer'),
    night: skySetting('night', 'Night', 'Noche'),
  }),
  camera: {position: [0, 44, -110] as [number, number, number], lookAt: [0, 5, 0] as [number, number, number], fov: 55},
  perf: Object.freeze({
    estimatedTiles,
    estimatedDrawCalls: 3,
    estimatedTriangles: estimatedTiles * TRIANGLES_PER_TILE,
  }),
});
