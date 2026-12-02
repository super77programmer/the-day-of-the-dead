/**
 * Taxi maps — Día de Muertos driving maps as data-driven road graphs.
 *
 * Each map is pure data: a road graph of nodes and directed edges with sampled
 * centreline polylines, plus spawn points and passenger stops. A renderer turns
 * each edge into instanced road tiles (see road-tile.ts): ONE merged,
 * vertex-coloured InstancedMesh per map, one material, no point lights and no
 * shadow casters — matching the town's "new districts add no lights or shadow
 * casters" rule.
 *
 * All distances are in metres and reuse the town's street scale:
 *   road width 10.6 m, tile length 24 m, lane centres at -2.9 / 0 / 2.9 m
 *   (the same scale as src/ps5-race-math.mjs raceRoad and the Calle de las
 *   Flores streets in src/world/neighborhood.ts).
 */

export type TimeOfDay = 'day' | 'dusk' | 'night';

export const TIME_OF_DAY: TimeOfDay[] = ['day', 'dusk', 'night'];

export type Vec3 = [number, number, number];

export interface RoadNode {
  id: string;
  position: Vec3;
  label?: string;
  labelEs?: string;
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  /** Sampled points along the road centreline, from the `from` node to the `to` node. */
  centerline: Vec3[];
  lanes: number;
  /** One-way travel from `from` to `to`. Defaults to false. */
  oneWay?: boolean;
  speedLimitKmh?: number;
}

export interface SpawnPoint {
  id: string;
  edge: string;
  /** Lane index across the road width: 0 = left kerb, lanes-1 = right kerb. */
  lane: number;
  /** Metres along the edge centreline from its `from` node. */
  distance: number;
  /** Yaw in radians; defaults to the centreline tangent at the spawn point. */
  headingYaw?: number;
}

export interface PassengerStop {
  id: string;
  edge: string;
  lane: number;
  distance: number;
  label: string;
  labelEs?: string;
  /** Kerb side passengers board from. Lane 0 is the left kerb, lanes-1 the right. */
  curb: 'left' | 'right';
}

export interface SkySetting {
  timeOfDay: TimeOfDay;
  label: string;
  labelEs: string;
  /** Three.js scene background colour (hex). */
  background: string;
  /** Three.js FogExp2 colour (hex). */
  fog: string;
  fogDensity: number;
  /** Directional light colour (hex) — sun by day, moon/streetlamp gold at night. */
  sun: string;
  /** Road accent / underglow colour (hex). */
  ground: string;
}

export interface MapCamera {
  position: Vec3;
  lookAt: Vec3;
  fov?: number;
}

export interface MapPerfHint {
  /** Estimated instanced road tile count across all edges. */
  estimatedTiles: number;
  /** Estimated draw calls: one InstancedMesh per drawn layer. */
  estimatedDrawCalls: number;
  /** Estimated triangles: tiles × triangles per tile (rough upper bound). */
  estimatedTriangles: number;
}

export interface MapDefinition {
  id: string;
  title: string;
  titleEs: string;
  summary: string;
  summaryEs: string;
  /** Time of day the map starts in; the player can pick day, dusk or night. */
  defaultTimeOfDay: TimeOfDay;
  roadWidth: number;
  lanes: number;
  tileLength: number;
  nodes: RoadNode[];
  edges: RoadEdge[];
  spawns: SpawnPoint[];
  stops: PassengerStop[];
  /** Sky/lighting for each player-pickable time of day. */
  sky: Record<TimeOfDay, SkySetting>;
  camera: MapCamera;
  perf: MapPerfHint;
}

/** Shared sky presets reused by every map; each map wires them into its `sky`. */
export const SKY_PRESETS: Record<TimeOfDay, Omit<SkySetting, 'timeOfDay' | 'label' | 'labelEs'>> = {
  day: {
    background: '#f5efe4',
    fog: '#e8ddcc',
    fogDensity: 0.00012,
    sun: '#ffd96a',
    ground: '#f4b353',
  },
  dusk: {
    background: '#8d7fa8',
    fog: '#6b538a',
    fogDensity: 0.00035,
    sun: '#ff9a4e',
    ground: '#d18a41',
  },
  night: {
    background: '#0b0d28',
    fog: '#060818',
    fogDensity: 0.0006,
    sun: '#ffcf48',
    ground: '#3d2e5f',
  },
};

export function skySetting(timeOfDay: TimeOfDay, label: string, labelEs: string): SkySetting {
  const base = SKY_PRESETS[timeOfDay];
  return { timeOfDay, label, labelEs, ...base };
}

/** Town-scale road constants reused by every taxi map. */
export const TAXI_ROAD = Object.freeze({
  width: 10.6,
  lanes: 3,
  tileLength: 24,
  /** Lane centres across the width, mirroring raceRoad.laneCentres. */
  laneCentres: [-2.9, 0, 2.9] as const,
});

/** Metres along a polyline centreline. */
export function edgeLength(centerline: Vec3[]): number {
  let length = 0;
  for (let i = 1; i < centerline.length; i++) {
    const dx = centerline[i][0] - centerline[i - 1][0];
    const dy = centerline[i][1] - centerline[i - 1][1];
    const dz = centerline[i][2] - centerline[i - 1][2];
    length += Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  return length;
}

/** Position at distance along a polyline centreline (clamped to ends). */
export function pointAlong(centerline: Vec3[], distance: number): Vec3 {
  if (centerline.length === 0) return [0, 0, 0];
  if (centerline.length === 1 || distance <= 0) return centerline[0];
  const length = edgeLength(centerline);
  if (distance >= length) return centerline[centerline.length - 1];
  let walked = 0;
  for (let i = 1; i < centerline.length; i++) {
    const a = centerline[i - 1];
    const b = centerline[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const segment = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (walked + segment >= distance) {
      const t = (distance - walked) / segment;
      return [a[0] + dx * t, a[1] + dy * t, a[2] + dz * t];
    }
    walked += segment;
  }
  return centerline[centerline.length - 1];
}

/** Unit tangent of the polyline at distance along the centreline. */
export function tangentAlong(centerline: Vec3[], distance: number): [number, number, number] {
  const length = edgeLength(centerline);
  const d = Math.max(0, Math.min(length, distance));
  let walked = 0;
  for (let i = 1; i < centerline.length; i++) {
    const a = centerline[i - 1];
    const b = centerline[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const segment = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (walked + segment >= d || i === centerline.length - 1) {
      const norm = segment || 1;
      return [dx / norm, dy / norm, dz / norm];
    }
    walked += segment;
  }
  return [0, 0, 1];
}

/** Resample a polyline so no segment exceeds `maxSegment` metres. */
export function resampleCenterline(centerline: Vec3[], maxSegment: number): Vec3[] {
  if (centerline.length < 2 || maxSegment <= 0) return centerline.slice();
  const out: Vec3[] = [centerline[0]];
  for (let i = 1; i < centerline.length; i++) {
    const a = out[out.length - 1];
    const b = centerline[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const segment = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const splits = Math.ceil(segment / maxSegment);
    for (let s = 1; s < splits; s++) {
      const t = s / splits;
      out.push([a[0] + dx * t, a[1] + dy * t, a[2] + dz * t]);
    }
    out.push(b);
  }
  return out;
}

/** Lane centre x across the road width (negative = left of centre). */
export function laneX(lane: number, lanes: number, width: number): number {
  return -width / 2 + (lane + 0.5) * (width / lanes);
}

/** Validation errors for a map definition; empty array means the graph is sound. */
export function validateMap(map: MapDefinition): string[] {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  const spawnIds = new Set<string>();
  const stopIds = new Set<string>();

  for (const node of map.nodes) {
    if (!node.id) errors.push(`node without id`);
    else if (nodeIds.has(node.id)) errors.push(`duplicate node id ${node.id}`);
    nodeIds.add(node.id);
    if (!node.position.every(Number.isFinite)) errors.push(`node ${node.id} has non-finite position`);
  }

  for (const edge of map.edges) {
    if (!edge.id) errors.push(`edge without id`);
    else if (edgeIds.has(edge.id)) errors.push(`duplicate edge id ${edge.id}`);
    edgeIds.add(edge.id);
    if (!nodeIds.has(edge.from)) errors.push(`edge ${edge.id} references unknown node ${edge.from}`);
    if (!nodeIds.has(edge.to)) errors.push(`edge ${edge.id} references unknown node ${edge.to}`);
    if (!Array.isArray(edge.centerline) || edge.centerline.length < 2) {
      errors.push(`edge ${edge.id} needs a centreline of at least two points`);
      continue;
    }
    if (!edge.centerline.every((p) => p.every(Number.isFinite))) {
      errors.push(`edge ${edge.id} centreline has non-finite points`);
    }
    const fromNode = map.nodes.find((n) => n.id === edge.from);
    const toNode = map.nodes.find((n) => n.id === edge.to);
    if (fromNode) {
      const first = edge.centerline[0];
      const d = Math.hypot(first[0] - fromNode.position[0], first[1] - fromNode.position[1], first[2] - fromNode.position[2]);
      if (d > 0.5) errors.push(`edge ${edge.id} centreline start is ${d.toFixed(1)} m from its from-node`);
    }
    if (toNode) {
      const last = edge.centerline[edge.centerline.length - 1];
      const d = Math.hypot(last[0] - toNode.position[0], last[1] - toNode.position[1], last[2] - toNode.position[2]);
      if (d > 0.5) errors.push(`edge ${edge.id} centreline end is ${d.toFixed(1)} m from its to-node`);
    }
    if (!(edge.lanes >= 1 && edge.lanes <= (map.lanes ?? 8))) errors.push(`edge ${edge.id} has unsupported lane count ${edge.lanes}`);
    if (edge.speedLimitKmh !== undefined && !(edge.speedLimitKmh > 0)) errors.push(`edge ${edge.id} has invalid speed limit`);
  }

  const edgeLengths = new Map<string, number>();
  for (const edge of map.edges) edgeLengths.set(edge.id, edgeLength(edge.centerline));

  for (const spawn of map.spawns) {
    if (!spawn.id) errors.push(`spawn without id`);
    else if (spawnIds.has(spawn.id)) errors.push(`duplicate spawn id ${spawn.id}`);
    spawnIds.add(spawn.id);
    if (!edgeLengths.has(spawn.edge)) errors.push(`spawn ${spawn.id} references unknown edge ${spawn.edge}`);
    const edge = map.edges.find((e) => e.id === spawn.edge);
    if (edge && !(spawn.lane >= 0 && spawn.lane < edge.lanes)) errors.push(`spawn ${spawn.id} lane ${spawn.lane} out of range for ${edge.lanes} lanes`);
    if (edge && edgeLengths.get(edge.id)! !== undefined && !(spawn.distance >= 0 && spawn.distance <= edgeLengths.get(edge.id)!)) {
      errors.push(`spawn ${spawn.id} distance ${spawn.distance} outside edge length`);
    }
  }

  for (const stop of map.stops) {
    if (!stop.id) errors.push(`stop without id`);
    else if (stopIds.has(stop.id)) errors.push(`duplicate stop id ${stop.id}`);
    stopIds.add(stop.id);
    if (!edgeLengths.has(stop.edge)) errors.push(`stop ${stop.id} references unknown edge ${stop.edge}`);
    const edge = map.edges.find((e) => e.id === stop.edge);
    if (edge && !(stop.lane >= 0 && stop.lane < edge.lanes)) errors.push(`stop ${stop.id} lane ${stop.lane} out of range for ${edge.lanes} lanes`);
    if (edge && edgeLengths.get(edge.id)! !== undefined && !(stop.distance >= 0 && stop.distance <= edgeLengths.get(edge.id)!)) {
      errors.push(`stop ${stop.id} distance ${stop.distance} outside edge length`);
    }
    const lastLane = edge ? edge.lanes - 1 : 0;
    if (stop.curb === 'left' && stop.lane !== 0) errors.push(`stop ${stop.id} left kerb stop not in lane 0`);
    if (stop.curb === 'right' && stop.lane !== lastLane) errors.push(`stop ${stop.id} right kerb stop not in lane ${lastLane}`);
  }

  if (!TIME_OF_DAY.includes(map.defaultTimeOfDay)) errors.push(`invalid default time of day ${map.defaultTimeOfDay}`);
  for (const tod of TIME_OF_DAY) {
    if (!map.sky[tod]) errors.push(`sky missing time of day ${tod}`);
    else if (map.sky[tod].timeOfDay !== tod) errors.push(`sky ${tod} timeOfDay mismatch`);
  }
  if (!map.sky[map.defaultTimeOfDay]) errors.push(`default time of day has no sky setting`);

  if (!(map.camera.position.every(Number.isFinite) && map.camera.lookAt.every(Number.isFinite))) {
    errors.push('camera position or lookAt is not finite');
  }

  const { estimatedTiles, estimatedDrawCalls, estimatedTriangles } = map.perf;
  if (!(Number.isFinite(estimatedTiles) && estimatedTiles >= 0)) errors.push('invalid perf.estimatedTiles');
  if (!(Number.isFinite(estimatedDrawCalls) && estimatedDrawCalls >= 0)) errors.push('invalid perf.estimatedDrawCalls');
  if (!(Number.isFinite(estimatedTriangles) && estimatedTriangles >= 0)) errors.push('invalid perf.estimatedTriangles');

  return errors;
}

/** Per-map performance ceilings used by tests and renderers. */
export const MAP_PERF_BUDGET = Object.freeze({
  estimatedTiles: 512,
  estimatedDrawCalls: 16,
  estimatedTriangles: 200_000,
});
