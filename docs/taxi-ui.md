# Taxi HUD and radio

`src/taxi/ui/` holds the taxi game's dashboard: the fare meter, the passenger card with its
arithmetic question, the minimap pointer, the in-game radio and the low-end 2D view. Every
part of it reads **one** state object, so the meter, the card, the compass and the top-down
map can never disagree about the run they are showing.

The module is self-contained. It does not import `src/main.ts`, does not change the entry
flow, and does not own the game: the game publishes a state, the HUD draws it. Whoever
integrates the taxi game mounts the HUD and calls `update()`; nothing else is required.

---

## Files

| File | What it owns |
| --- | --- |
| `src/taxi/ui/index.ts` | The public surface. Import from here. |
| `src/taxi/ui/state.ts` | The state contract and the pure arithmetic (fare, prompts, bearings). |
| `src/taxi/ui/town.ts` | An original street plan for the 2D view and the route helper. |
| `src/taxi/ui/dom.ts` | Small DOM helpers, including the "write only when it changed" rule. |
| `src/taxi/ui/fare-meter.ts` | The fare meter panel and its rolling total. |
| `src/taxi/ui/passenger-card.ts` | The passenger card, the generated portrait and the question. |
| `src/taxi/ui/minimap.ts` | The compass pointer and its distance readout. |
| `src/taxi/ui/radio.ts` | Three synthesised stations, the mute control and the scheduler. |
| `src/taxi/ui/lowend-view.ts` | The top-down 2D canvas for school PCs. |
| `src/taxi/ui/hud.ts` | Assembles the dashboard and wires the widgets together. |
| `src/taxi/ui/taxi-ui.css` | The marigold-gold look, tuned for 1366×768 and 1920×1080. |
| `src/taxi/ui/demo.ts` | A seeded run with invented passengers, for previews and tests. |
| `src/taxi/preview.html`, `src/taxi/preview.ts` | A development-only harness (not in the build). |

---

## Mounting it

```ts
import {createTaxiHud} from './taxi/ui';

const hud = createTaxiHud({
  mount: document.querySelector('#taxi-hud')!,
  state: game.readState(),
  onLowEndChange: (enabled) => {
    // Hide the 3D canvas and let the 2D view take over, or the other way round.
    game.setLowEnd(enabled);
  },
  onPromptAnswer: ({correct, prompt, passenger}) => {
    if (correct) game.award(passenger.id, prompt.answer);
  },
});

// In the game loop:
hud.update(game.readState());

// When the game ends:
hud.dispose();
```

`update()` accepts a whole state or a patch of one. `taxi` and `fare` are merged one level
deep, so `hud.update({fare: {distanceKm: 1.2}})` keeps the rest of the fare.

The mount element must be positioned (`position: relative`) - the HUD is an absolute overlay
grid inside it.

### The state contract

```ts
interface TaxiState {
  taxi: {at: {x, y}; heading: number; speedKmh: number};  // metres, heading in radians from north
  fare: {base; perKm; waitPerMinute; distanceKm; waitMinutes; currency?};
  passenger: TaxiPassenger | null;
  phase?: 'hailing' | 'driving' | 'arrived';   // optional; worked out from the passenger if omitted
  streets: TaxiStreet[];
  blocks: TaxiBlock[];
  landmarks: TaxiLandmark[];
  obstacles: TaxiObstacle[];
  route: {x, y}[];
  tripDistanceM: number;                      // the length of the quoted trip, in metres
}
```

Everything is in metres and pesos. The town plane uses `+x` east and `+y` north, and a
heading is measured clockwise from north - the same convention the compass pointer uses.

---

## The fare meter

* `base` is the boarding charge, `perKm` the distance charge, `waitPerMinute` the waiting
  charge.
* Each part is rounded **up** to a whole peso, so a slow trip is never quietly cheaper than
  a fast one. The panel shows the three parts next to the total, so the arithmetic is
  visible rather than magical.
* The total rolls up over about 0.4 s when it changes, the way a mechanical meter does. The
  roll is a single tween over one number; it never animates layout, and it is skipped
  entirely when the visitor asked for reduced motion.

## The passenger card and its question

The card names the passenger, the destination and the quoted fare, then asks one question
about that fare:

| Kind | The question | The answer |
| --- | --- | --- |
| `change` | "...hands you 200 pesos for the 140-peso trip. How much change?" | 200 − 140 |
| `coins` | "...is paying the 140-peso fare in ten-peso coins. How many coins?" | 140 ÷ 10 |
| `tip` | "...adds a ten percent tip to the 140-peso fare. How many pesos is the tip?" | 140 ÷ 10 |
| `twin` | "A companion travels along: two fares of 140 pesos each. What does the meter read?" | 140 × 2 |

Every answer is a whole number of pesos that can be checked with one operation, and the
working is shown when the first attempt is wrong. The quoted fare is rounded to a multiple
of ten so the coin and tip questions stay exact.

The portrait is drawn in code from four small original motifs (lantern, basket, cempasúchil,
letters), tinted by the passenger's hue. No photograph, no downloaded artwork and no real
person's likeness is used.

## The minimap pointer

A marigold needle that points at the destination **relative to the way the taxi is facing**,
so it reads like a driver's compass: up is straight ahead. The distance and the compass
letter are real text under the dial, and the canvas carries an `aria-label` with both.

## The radio

Three stations, all synthesised in the browser:

| Station | Sound |
| --- | --- |
| **Marigold Hour** | Marimba tune in three over a bass, 92 bpm |
| **Calle Lenta** | Slow sawtooth pads with a low pulse, 64 bpm |
| **Ruta Dorada** | Bright square-wave plucks and a shuffle, 104 bpm |

No recording, sample library or downloaded audio file is involved: the loops are note
patterns rendered with oscillators and one small noise buffer generated locally. The station
names are this project's own.

* The radio uses the project's single `AudioContext` (`src/audio-manager.ts`), so it can
  never add a second audio graph to a weak machine.
* Scheduling is a small look-ahead loop: one 25 ms timer while the radio is actually
  playing, notes queued 0.16 s early. Muting, pausing or hiding the tab stops the timer, so
  a muted radio costs nothing.
* Browsers only allow sound after a gesture. Call `hud.radio.unlock()` from the game's first
  pointer or key event, or let the visitor press a station button - both work.
* The mute choice is remembered in `localStorage` (`dde.taxi.radio.muted.v1`) and survives a
  storage error quietly.

## The low-end 2D view

The **2D lite view** toggle shows a top-down canvas of exactly the same run: the same fare,
the same passenger, the same route, the same obstacles. It needs no WebGL, which is what
makes it usable on a school PC.

It is deliberately cheap:

* the town is drawn as **merged layers** - one path for every block, one for every street,
  one for the places, one for the obstacles - so a frame is a handful of fill and stroke
  calls (16 for the whole town) instead of one call per object;
* the canvas backing store is capped at 1.25 device pixels;
* the loop is capped at 30 frames a second and only repaints when the state moved;
* nothing runs while the view is hidden or the tab is in the background;
* the choice is remembered in `localStorage` (`dde.taxi.lowend.v1`).

`onLowEndChange(enabled)` tells the game to swap its renderer.

---

## Performance notes

* The HUD is pushed a state every frame while the taxi drives, so every widget writes to
  the DOM **only when a value actually changed** (`setText` and friends compare first).
* The passenger card redraws its portrait and rebuilds its question only when the passenger
  or the quoted fare changes - not on every frame.
* The fare meter's roll is the only animation loop in the DOM, and it stops when it settles.
* The radio's scheduler only runs while the radio is audible.
* The 2D view is merged, capped at 30 fps and stops when it is hidden.

## Accessibility

* Every control is a native button or input, reachable with Tab and activated with Enter.
* The passenger's answer box is labelled, and the feedback line is a `role="status"` region
  that announces the result and the working.
* The compass dial carries an `aria-label` with the distance and the direction; the numbers
  are also visible as text.
* The radio's station buttons use `aria-pressed`, and the mute button is pressed state.
* Reduced motion disables the meter roll and the equaliser animation.

## Development preview

`npm run dev` and open `/src/taxi/preview.html`. The preview mounts the HUD over a plain
backdrop and drives a fake run so the fare, the card, the pointer and the 2D view can be
seen together. It is a harness: it is not part of the production build and it is not linked
from the site.

## Tests

`tests/taxi-ui.test.mjs` covers the fare arithmetic, the four question kinds, the compass
bearings, the radio (stations, switching, muting, and that muting really stops the
scheduling), the merged 2D drawing, the low-end toggle, and a guard that every class the
HUD writes has a rule in the stylesheet.
