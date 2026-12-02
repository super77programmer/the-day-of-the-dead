/**
 * Taxi game state contract.
 *
 * The HUD, the radio and the low-end 2D view all read the *same* plain state object, so the
 * fare meter, the passenger card, the minimap pointer and the top-down canvas can never
 * disagree about where the taxi is or what the fare is. Nothing here touches the DOM, the
 * audio graph or the entry flow in `src/main.ts`: the game publishes the state, the widgets
 * read it.
 *
 * Units are metric and honest: metres and kilometres on the town plane, pesos on the meter.
 * The town plane uses +x = east and +y = north, and a heading is measured in radians
 * clockwise from north, which is what the compass pointer expects.
 */

/** A point on the town plane, in metres. */
export interface TaxiPoint {
  x: number;
  y: number;
}

/** The currency every fare in this project is quoted in. */
export const TAXI_CURRENCY = 'MXN';

/** How the meter is configured for the current trip. */
export interface TaxiFare {
  /** Flat charge for boarding, in pesos. */
  base: number;
  /** Charge per kilometre driven, in pesos. */
  perKm: number;
  /** Charge per minute the taxi waits, in pesos. */
  waitPerMinute: number;
  /** Distance driven with the passenger aboard, in kilometres. */
  distanceKm: number;
  /** Time spent waiting, in minutes. */
  waitMinutes: number;
  /** Currency label; defaults to {@link TAXI_CURRENCY}. */
  currency?: string;
}

/** The numbers the fare meter actually shows. */
export interface FareBreakdown {
  base: number;
  distance: number;
  waiting: number;
  total: number;
  distanceKm: number;
  waitMinutes: number;
  currency: string;
}

/**
 * Turn a fare configuration into the numbers on the meter.
 *
 * The meter charges whole pesos: each component is rounded up on its own so a slow trip is
 * never quietly cheaper than a fast one. The breakdown is returned as well so the HUD can
 * show *why* the total is what it is.
 */
export function computeFare(fare: TaxiFare): FareBreakdown {
  const base = Math.max(0, Math.round(fare?.base ?? 0));
  const distanceKm = Math.max(0, fare?.distanceKm ?? 0);
  const waitMinutes = Math.max(0, fare?.waitMinutes ?? 0);
  const perKm = Math.max(0, fare?.perKm ?? 0);
  const waitPerMinute = Math.max(0, fare?.waitPerMinute ?? 0);
  const distance = Math.ceil(distanceKm * perKm);
  const waiting = Math.ceil(waitMinutes * waitPerMinute);
  return {
    base,
    distance,
    waiting,
    total: base + distance + waiting,
    distanceKm,
    waitMinutes,
    currency: fare?.currency || TAXI_CURRENCY,
  };
}

/** The four kinds of arithmetic the passenger card can ask for. */
export type TaxiPromptKind = 'change' | 'coins' | 'tip' | 'twin';

/** The small original motif drawn on a passenger's card portrait. */
export type PassengerMotif = 'lantern' | 'basket' | 'umbrella' | 'letters';

/** A passenger waiting for, or riding in, the taxi. */
export interface TaxiPassenger {
  id: string;
  /** Original invented name for a fictional passenger. */
  name: string;
  motif: PassengerMotif;
  /** Hue (0-360) used to tint the generated portrait. */
  hue: number;
  /** Where they want to go, by name. */
  destination: string;
  /** Where they want to go, on the town plane. */
  destinationPoint: TaxiPoint;
  /** Where they were picked up, on the town plane. */
  pickupPoint: TaxiPoint;
  /** The fare quoted when they got in, in pesos. */
  estimate: number;
  /** What they hand over, in pesos. */
  payment: number;
  promptKind: TaxiPromptKind;
  /** Optional line of flavour shown under the name. */
  note?: string;
}

/** A ready-to-ask arithmetic question with its answer and its working. */
export interface TaxiPrompt {
  kind: TaxiPromptKind;
  question: string;
  answer: number;
  unit: string;
  /** The subtraction or division that answers the question, shown after a wrong attempt. */
  worked: string;
}

/**
 * Build the arithmetic question a passenger asks while they ride.
 *
 * Every answer is a whole number of pesos that can be checked by one subtraction or one
 * division, so a student can see the working rather than guess. The question is built from the
 * quoted fare, never from the live meter, so it does not change under the passenger's feet.
 */
export function buildMathPrompt(passenger: TaxiPassenger): TaxiPrompt {
  const estimate = Math.max(0, Math.round(passenger?.estimate ?? 0));
  const name = passenger?.name || 'Your passenger';
  const destination = passenger?.destination || 'the destination';
  const unit = 'MXN';
  switch (passenger?.promptKind) {
    case 'coins': {
      const coins = Math.max(1, Math.round(estimate / 10));
      return {
        kind: 'coins',
        question: `${name} is paying the ${estimate}-peso fare to ${destination} in ten-peso coins. How many coins does that need?`,
        answer: coins,
        unit: 'coins',
        worked: `${estimate} ÷ 10 = ${coins} coins`,
      };
    }
    case 'tip': {
      const tip = Math.max(0, Math.round(estimate / 10));
      return {
        kind: 'tip',
        question: `${name} adds a ten percent tip to the ${estimate}-peso fare to ${destination}. How many pesos is the tip?`,
        answer: tip,
        unit,
        worked: `10% of ${estimate} is ${estimate} ÷ 10 = ${tip}`,
      };
    }
    case 'twin': {
      const total = estimate * 2;
      return {
        kind: 'twin',
        question: `A companion travels with ${name}: two fares of ${estimate} pesos each to ${destination}. What does the meter read in total?`,
        answer: total,
        unit,
        worked: `${estimate} × 2 = ${total}`,
      };
    }
    case 'change':
    default: {
      const payment = Math.max(estimate, Math.round(passenger?.payment ?? estimate));
      const change = payment - estimate;
      return {
        kind: 'change',
        question: `${name} hands you ${payment} pesos for the ${estimate}-peso trip to ${destination}. How much change do you give back?`,
        answer: change,
        unit,
        worked: `${payment} − ${estimate} = ${change}`,
      };
    }
  }
}

/** Parse what a student typed into the answer box. */
export function parseAnswer(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  // Strip currency symbols, spaces and thousands separators; keep digits and one decimal point.
  const cleaned = raw.replace(/[^\d.-]/g, '');
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) ? value : null;
}

/** Check a typed answer against the prompt. */
export function checkAnswer(prompt: TaxiPrompt | null, raw: string): { correct: boolean; value: number | null } {
  const value = parseAnswer(raw);
  if (!prompt || value === null) return { correct: false, value: null };
  return { correct: Math.abs(value - prompt.answer) < 0.0001, value };
}

/** A street the 2D view can draw. */
export interface TaxiStreet {
  id: string;
  name: string;
  a: TaxiPoint;
  b: TaxiPoint;
  /** Full width of the carriageway, in metres. */
  width: number;
}

/** A block of buildings between streets. */
export interface TaxiBlock {
  id: string;
  name: string;
  kind: 'plaza' | 'market' | 'park' | 'block';
  polygon: TaxiPoint[];
}

/** A named place the 2D view can mark. */
export interface TaxiLandmark {
  id: string;
  name: string;
  kind: 'home' | 'market' | 'plaza' | 'cemetery' | 'bridge' | 'theatre';
  at: TaxiPoint;
}

/** Something the taxi has to drive around. */
export interface TaxiObstacle {
  id: string;
  at: TaxiPoint;
  /** Radius in metres. */
  radius: number;
  kind: 'cart' | 'stand' | 'barrier';
}

/** Where the taxi is right now. */
export interface TaxiCar {
  at: TaxiPoint;
  /** Heading in radians, clockwise from north. */
  heading: number;
  speedKmh: number;
}

/** The whole published state of one taxi run. */
export interface TaxiState {
  taxi: TaxiCar;
  fare: TaxiFare;
  passenger: TaxiPassenger | null;
  /**
   * Where the trip stands. When it is left out the HUD works it out: a passenger aboard
   * means driving, no passenger means waiting for a fare.
   */
  phase?: 'hailing' | 'driving' | 'arrived';
  streets: TaxiStreet[];
  blocks: TaxiBlock[];
  landmarks: TaxiLandmark[];
  obstacles: TaxiObstacle[];
  /** The road path the taxi is expected to follow, in order. */
  route: TaxiPoint[];
  /** Meters the current trip is expected to cover; 0 when there is no trip. */
  tripDistanceM: number;
}

/** Distance between two points, in metres. */
export function distanceBetween(a: TaxiPoint, b: TaxiPoint): number {
  const dx = (b?.x ?? 0) - (a?.x ?? 0);
  const dy = (b?.y ?? 0) - (a?.y ?? 0);
  return Math.hypot(dx, dy);
}

/**
 * Bearing from one point to another, in radians clockwise from north.
 * North is +y, so the angle is measured from the +y axis towards +x.
 */
export function bearingBetween(from: TaxiPoint, to: TaxiPoint): number {
  const dx = (to?.x ?? 0) - (from?.x ?? 0);
  const dy = (to?.y ?? 0) - (from?.y ?? 0);
  if (dx === 0 && dy === 0) return 0;
  return Math.atan2(dx, dy);
}

/** The compass letter for a bearing in radians. */
export function compassPoint(bearing: number): string {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const wrapped = ((bearing % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const index = Math.round(wrapped / (Math.PI / 4)) % 8;
  return names[index];
}

/** Shortest signed difference between two angles, in radians. */
export function angleDelta(a: number, b: number): number {
  const twoPi = Math.PI * 2;
  return ((((b - a) % twoPi) + twoPi + Math.PI) % twoPi) - Math.PI;
}

/**
 * Build a passenger with a consistent, exactly-solvable prompt.
 *
 * The estimate is rounded to a multiple of ten pesos so that "how many ten-peso coins" and
 * "a ten percent tip" both come out as whole numbers, and the amount handed over is derived
 * from the prompt kind so the question can never contradict the money.
 */
export function createTaxiPassenger(input: {
  id: string;
  name: string;
  motif?: PassengerMotif;
  hue?: number;
  destination: string;
  destinationPoint: TaxiPoint;
  pickupPoint: TaxiPoint;
  estimate: number;
  promptKind?: TaxiPromptKind;
  change?: number;
  note?: string;
}): TaxiPassenger {
  const estimate = Math.max(20, Math.round((input.estimate ?? 0) / 10) * 10);
  const kind: TaxiPromptKind = input.promptKind ?? 'change';
  const change = Math.max(10, Math.round((input.change ?? 50) / 10) * 10);
  const payment = kind === 'change' ? estimate + change : kind === 'twin' ? estimate * 2 : estimate;
  return {
    id: input.id,
    name: input.name,
    motif: input.motif ?? 'lantern',
    hue: input.hue ?? 34,
    destination: input.destination,
    destinationPoint: input.destinationPoint,
    pickupPoint: input.pickupPoint,
    estimate,
    payment,
    promptKind: kind,
    note: input.note,
  };
}
