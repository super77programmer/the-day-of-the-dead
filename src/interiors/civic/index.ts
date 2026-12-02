// Civic interiors: the plaza, the artisan workshops, the town hall, the church and the
// musicians' hall. Each one is its own module, loaded with a dynamic import the first time a
// visitor enters it, so the scene only pays for the rooms that are actually opened.
import type {CivicInterior} from './kit';

export type {CivicInterior, InteriorStats, Rect, Footprint} from './kit';

export const CIVIC_INTERIOR_IDS = ['plaza', 'artisans', 'town-hall', 'church', 'musicians-hall'] as const;
export type CivicInteriorId = (typeof CIVIC_INTERIOR_IDS)[number];

const builders: Record<CivicInteriorId, () => Promise<{build: () => CivicInterior}>> = {
  plaza: () => import('./plaza'),
  artisans: () => import('./artisans'),
  'town-hall': () => import('./town-hall'),
  church: () => import('./church'),
  'musicians-hall': () => import('./musicians-hall'),
};

export function isCivicInteriorId(value: string): value is CivicInteriorId {
  return (CIVIC_INTERIOR_IDS as readonly string[]).includes(value);
}

/** Loads one interior module and builds it. The caller adds `group` to its scene and calls `dispose()` when leaving. */
export async function loadCivicInterior(id: CivicInteriorId): Promise<CivicInterior> {
  if (!isCivicInteriorId(id)) throw new Error(`unknown civic interior: ${id}`);
  const module = await builders[id]();
  return module.build();
}
