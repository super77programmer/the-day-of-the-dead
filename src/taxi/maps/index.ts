/**
 * Taxi map registry: three original Día de Muertos driving maps as
 * data-driven road graphs. Each entry is pure map data (nodes, edges,
 * spawns, stops, sky settings) — no textures, no new image assets.
 *
 *   plaza-loop         Old Town Plaza Loop              (starts in day)
 *   marigold-highway   Marigold Highway with Bridge    (starts in day)
 *   cemetery-hills     Cemetery Hills at Night          (starts in night)
 *
 * Every map supports all three player-pickable times of day: day, dusk, night.
 */

import type {MapDefinition, TimeOfDay} from './types';
import {map as plazaLoopMap} from './plaza-loop';
import {map as marigoldHighwayMap} from './marigold-highway';
import {map as cemeteryHillsMap} from './cemetery-hills';

export {plazaLoopMap, marigoldHighwayMap, cemeteryHillsMap};

export const maps: readonly MapDefinition[] = Object.freeze([plazaLoopMap, marigoldHighwayMap, cemeteryHillsMap]);

export function getMap(id: string): MapDefinition | undefined {
  return maps.find((m) => m.id === id);
}

export function listMaps(): {id: string; title: string; titleEs: string; defaultTimeOfDay: TimeOfDay}[] {
  return maps.map((m) => ({
    id: m.id,
    title: m.title,
    titleEs: m.titleEs,
    defaultTimeOfDay: m.defaultTimeOfDay,
  }));
}
