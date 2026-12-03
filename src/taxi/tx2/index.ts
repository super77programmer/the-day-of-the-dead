/**
 * tx2 — CITY AND ART lane, public API.
 *
 * `createTaxiCity(scene)` is the single entry point: it returns the city root,
 * the fare stop positions for the gameplay lanes, the taxi spawn pose, build
 * counts and update/dispose hooks. The lower-level builders are re-exported
 * for the car, traffic and gameplay lanes that want the pieces separately.
 */

export {createTaxiCity, type FareStop, type TaxiCity, type TaxiCityCounts} from './city';
export {createTaxiGeometry, createTaxiMeshes, type TaxiGeometry} from './taxi';
export {createTrafficFleet, type TrafficCar, type TrafficFleet} from './traffic';
export {ALEBRIJE_KINDS, ALEBRIJE_HEIGHT, alebrijeTemplate, type AlebrijeKind} from './alebrijes';
export {FARE_STOPS, OFRENDA_VARIANTS, ofrendaTemplate, ofrendaFlames, type FareStopSpec, type OfrendaVariant} from './stops';
export {measureCity, cityNumbers, type CityMetrics} from './metrics';
export {
  BLOCKS, ROAD_LINES, ROAD_HALF, LANE, KERB, WALK_DEPTH, WALK_Y, FRONTAGE, HOUSE_DEPTH, STOP_OFFSET, ALTAR_OFFSET,
  block, sideMidpoint, sideRoad, stopSpot, ringLoop, ringPose, onRoad, laneDistance, laneDashes,
  type Block, type Side, type StopSpot, type RingLoop, type RingPose,
} from './layout';
