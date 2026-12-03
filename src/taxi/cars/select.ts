/**
 * Car-select screen data model.
 *
 * Pure, UI-agnostic state: a list of purchasable/unlocked car options plus a
 * single selected car. The select screen renders one card per option; choosing
 * an option records its id so the game can spawn that model with its handling
 * stats and procedural paint.
 *
 * No DOM, no scene graph — just plain data so it can be hydrated, serialized
 * and tested in node.
 */

import {carModel, CAR_MODEL_IDS, type CarModel} from './models.ts';
import {handlingFor, type HandlingStats} from './handling.ts';

export interface CarOption {
  id: string;
  name: string;
  /** Display label shown on the select card. */
  label: string;
  /** Short flavour text shown beneath the name. */
  flavour: string;
  /** Procedural paint colour rendered on the car body and hubcaps. */
  paint: string;
  /** Handling stats for this car. */
  handling: HandlingStats;
  /** Whether the player can select this car right now. */
  unlocked: boolean;
  /** Order index for display (lower = shown earlier). */
  order: number;
}

export interface CarSelect {
  options: CarOption[];
  /** Id of the currently selected car (always an unlocked option). */
  selectedId: string;
  /** Select a car by id. Returns false if the id is unknown or locked. */
  select(id: string): boolean;
  /** The currently selected option. */
  selected(): CarOption | null;
  /** The currently selected car model geometry (for the preview viewport). */
  selectedModel(): CarModel | null;
}

/** Default roster of the five original taxi cars. */
export const CAR_OPTIONS: readonly CarOption[] = Object.freeze([
  {
    id: 'marigold-taxi',
    name: 'Marigold Taxi',
    label: 'Marigold Taxi',
    flavour: 'Cempasúchil-orange sedan. Balanced and nimble.',
    paint: '#f29821',
    handling: {speed: 0.60, grip: 0.70, weight: 0.70, drift: 0.40},
    unlocked: true,
    order: 0,
  },
  {
    id: 'calavera-van',
    name: 'Calavera Van',
    label: 'Calavera Van',
    flavour: 'Tall cream van. Heavy, sure-footed, sugar-skull ready.',
    paint: '#fbf2e2',
    handling: {speed: 0.45, grip: 0.60, weight: 0.90, drift: 0.30},
    unlocked: true,
    order: 1,
  },
  {
    id: 'papel-picado-bug',
    name: 'Papel-Picado Bug',
    label: 'Papel-Picado Bug',
    flavour: 'Small bright runabout. Light, zippy, loves to drift.',
    paint: '#e83c78',
    handling: {speed: 0.55, grip: 0.50, weight: 0.35, drift: 0.60},
    unlocked: true,
    order: 2,
  },
  {
    id: 'ofrenda-pickup',
    name: 'Ofrenda Pickup',
    label: 'Ofrenda Pickup',
    flavour: 'Rugged pickup with an open bed. Heavy and steady.',
    paint: '#a34e34',
    handling: {speed: 0.50, grip: 0.65, weight: 0.85, drift: 0.35},
    unlocked: true,
    order: 3,
  },
  {
    id: 'skeleton-sports-car',
    name: 'Skeleton Sports Car',
    label: 'Skeleton Sports Car',
    flavour: 'Low exposed-frame racer. Fastest, most prone to drifting.',
    paint: '#291d29',
    handling: {speed: 0.85, grip: 0.75, weight: 0.40, drift: 0.75},
    unlocked: true,
    order: 4,
  },
]);

/** Build a car-select model whose selection always resolves to an unlocked car. */
export function createCarSelect(options: CarOption[] = [...CAR_OPTIONS]): CarSelect {
  const byId = new Map(options.map((o) => [o.id, o]));
  const firstUnlocked = options.find((o) => o.unlocked)?.id ?? options[0]?.id ?? '';
  let selectedId = firstUnlocked;

  return {
    get options() {
      return [...options].sort((a, b) => a.order - b.order);
    },
    get selectedId() {
      return selectedId;
    },
    select(id: string): boolean {
      const option = byId.get(id);
      if (!option || !option.unlocked) return false;
      selectedId = id;
      return true;
    },
    selected(): CarOption | null {
      return byId.get(selectedId) ?? null;
    },
    selectedModel(): CarModel | null {
      const option = this.selected();
      if (!option) return null;
      try {
        return carModel(option.id);
      } catch {
        return null;
      }
    },
  };
}

export function optionFor(id: string): CarOption | undefined {
  return CAR_OPTIONS.find((o) => o.id === id);
}

export function modelIds(): string[] {
  return [...CAR_MODEL_IDS];
}
