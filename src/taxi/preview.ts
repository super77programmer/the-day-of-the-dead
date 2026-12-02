/**
 * A development preview for the taxi HUD.
 *
 * This page is a harness, not part of the site: it mounts the dashboard over a plain night
 * backdrop and drives a fake run so the fare, the passenger card, the minimap and the
 * low-end 2D view can all be seen working together. It is served by `npm run dev` at
 * /src/taxi/preview.html and is not part of the production build.
 *
 * The game itself is not simulated here - the HUD only ever reads the state it is given.
 */

import { createDemoTaxiState, createTaxiHud, DEMO_PASSENGERS } from './ui';
import type { TaxiState } from './ui';

const stage = document.querySelector<HTMLElement>('#taxi-stage');
const mount = document.querySelector<HTMLElement>('#taxi-hud');
if (!stage || !mount) throw new Error('The taxi preview needs #taxi-stage and #taxi-hud.');

const state: TaxiState = createDemoTaxiState();
const hud = createTaxiHud({mount, state});

/* A slow, honest drive along the route: the fare counts up as the taxi moves. */
let leg = 0;
let travelled = 0;
let last = performance.now();

const route = state.route;
const legLength = (index: number) => {
  const a = route[index];
  const b = route[Math.min(index + 1, route.length - 1)];
  return Math.hypot(b.x - a.x, b.y - a.y);
};

const step = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const total = route.length - 1;
  const from = route[Math.min(leg, total)];
  const to = route[Math.min(leg + 1, total)];
  const length = legLength(leg) || 1;
  travelled += (38 / 3.6) * dt; // 38 km/h along the route
  const along = travelled % length;
  const ratio = Math.min(1, along / length);
  const x = from.x + (to.x - from.x) * ratio;
  const y = from.y + (to.y - from.y) * ratio;
  const heading = Math.atan2(to.x - from.x, to.y - from.y);

  const passenger = DEMO_PASSENGERS[leg % DEMO_PASSENGERS.length];
  const distanceKm = (travelled / 1000) % 4;

  hud.update({
    taxi: {at: {x, y}, heading, speedKmh: 38},
    fare: {base: 28, perKm: 22, waitPerMinute: 6, distanceKm, waitMinutes: (now / 60000) % 3},
    passenger,
  });

  if (along >= length - 0.01) {
    travelled = 0;
    leg = (leg + 1) % total;
  }
  requestAnimationFrame(step);
};

requestAnimationFrame(step);
