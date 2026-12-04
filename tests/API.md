# Runner3D Core API (owned jointly by Runner Tests + Runner Core)

This file is the contract between `tests/r3d-core.test.mjs` and `src/core.js`.
Runner Tests owns the file. Runner Core must implement these exact names and
semantics. If Core needs a name or shape changed, edit THIS file and the tests
together; never weaken an assertion in the test file.

`src/core.js` must be pure logic: no THREE, no DOM, no network, no timers.
It must assign `window.R3D.Core = api` in a browser and `module.exports = api`
under Node. It may read `pathmodel.js` from `globalThis.PathModel` (tests set
this first) or, under Node, fall back to `require('../pathmodel.js')`.

Load order used by the tests:

```js
const mod = await import('../pathmodel.js');
globalThis.PathModel = mod.default;
const Core = createRequire(import.meta.url)('../src/core.js');
```

## Constants

| Name | Value | Meaning |
| --- | --- | --- |
| `LANE_COUNT` | `3` | lanes are the integers `0, 1, 2` (left, centre, right) |
| `LANE_WIDTH` | `2.2` | metres between lane centres (art contract) |
| `START_LANE` | `1` | centre lane |
| `END_X` | `PathModel.end` (`24`) | forward `x` at the altar |
| `BASE_SPEED` | `4` | forward x-units/second at `x = 0` |
| `MAX_SPEED` | `8` | forward x-units/second at `x = END_X` |
| `GRAVITY` | `30` | y-units/second² during a jump |
| `JUMP_VELOCITY` | `9` | initial upward velocity, y-units/second |
| `JUMP_DURATION` | `0.6` | full airtime `2 * JUMP_VELOCITY / GRAVITY` |
| `JUMP_HEIGHT` | `1.35` | peak `JUMP_VELOCITY² / (2 * GRAVITY)` |
| `SLIDE_DURATION` | `0.6` | seconds a slide lasts on the ground |
| `MAX_LIVES` | `3` | |
| `COIN_SCORE` | `10` | score added per coin |
| `COIN_RADIUS` | `0.6` | x-distance that collects a coin |
| `OBSTACLE_DEPTH` | `0.5` | half-length of an obstacle along x for collisions |
| `INVULNERABLE` | `1.0` | seconds of immunity after a hit |
| `BARRIER_HEIGHT` | `0.8` | minimum jump offset that clears a barrier |

`OBSTACLE_TYPES` is a frozen object with exactly these keys and passive data:

```js
{
  barrier: { height: 0.8, jumpable: true,  slidePass: false, blocksLane: false },
  banner:  { height: 2.2, jumpable: false, slidePass: true,  blocksLane: false },
  train:   { blocksLane: true,  jumpable: false, slidePass: false },
  cart:    { blocksLane: true,  jumpable: false, slidePass: false }
}
```

## Pure helpers

- `clampLane(value)` -> integer `0..2` (`Math.round` then clamp; invalid -> 0).
- `laneOffset(lane)` -> `(clampLane(lane) - 1) * LANE_WIDTH` (lateral metres; centre = 0).
- `heightAt(x)` -> `PathModel.f(x)` (the road height; `NaN` outside `[0, END_X]`).
- `xForDistance(distance)` -> `Math.min(END_X, Math.max(0, distance))`.
- `speedAt(x)` -> `BASE_SPEED + (MAX_SPEED - BASE_SPEED) * Math.min(1, Math.max(0, x / END_X))`.
  Monotonic non-decreasing; `speedAt(0) === BASE_SPEED`, `speedAt(END_X) === MAX_SPEED`.
- `coinPosition(x, lane)` -> `{ x, lane: clampLane(lane), y: PathModel.f(x) }`.
  `y` is EXACTLY `PathModel.f(x)` (no hover offset; renderers add hover).
- `collides(player, obstacle)` -> boolean. `player` has `{ lane, x, offset, sliding }`;
  `obstacle` has `{ lane, x, type }`. Rules, in order:
  1. different lane -> `false`;
  2. `Math.abs(player.x - obstacle.x) > OBSTACLE_DEPTH` -> `false`;
  3. `train` / `cart` -> `true` regardless of jump or slide (they fill the lane);
  4. `barrier` -> `player.offset < BARRIER_HEIGHT` (a high enough jump clears it);
  5. `banner` -> `!player.sliding` (jumping does NOT clear a banner);
  6. unknown type -> `false`.

## Seeded rows

`generateRows(seed = 1, options = {})` -> array of rows sorted by increasing `x`.
Options: `{ startX = 4, endX = END_X, minGap = 5, maxGap = 8 }`.

A row is plain data:

```js
{
  id: 0,
  x: 4.13,
  obstacles: [{ lane: 0, type: 'barrier' }, { lane: 2, type: 'train' }],
  coins: [{ id: 0, lane: 1, x: 4.13, y: PathModel.f(4.13) }]
}
```

Guarantees (all tested):

- deterministic: same seed + options -> deep-equal rows; different seeds differ;
- `rows[i].x` strictly increases, first `>= startX`, last `< endX`;
- every row has 1 or 2 obstacles (never 3), distinct lanes, so at least one
  lane is always free; `type` is one of the four `OBSTACLE_TYPES` keys;
- every coin has `lane` in `0,1,2` and `y === PathModel.f(x)` exactly;
- rows cover the run far enough that coins exist in every pathmodel piece when
  called with a small gap (the tests use `{ startX: 1, endX: END_X, minGap: 2, maxGap: 3 }`).

## Game

`createGame(options = {})` -> a plain-data game object. Options:
`{ seed = 1, lives = MAX_LIVES, rows = null, speed = null }`.
If `rows` is given the game uses those rows (handy for focused tests); otherwise
it uses `generateRows(seed)`. `speed` overrides the starting speed only.

```js
{
  seed, lane: START_LANE, targetLane: START_LANE,
  x: 0, speed: BASE_SPEED,
  offset: 0, vy: 0, airborne: false, jumping: false,
  sliding: false, slideTimer: 0,
  lives: MAX_LIVES, score: 0, coins: 0, coinsCollected: [],
  status: 'running',          // 'running' | 'finished' | 'crashed'
  time: 0, invulnerable: 0, hits: 0,
  rows,                        // the seeded rows array
  rowIndex: 0,
  events: []
}
```

`step(game, input = {}, dt = 1 / 120)` -> a NEW game object (input object is
never mutated; previous game is never mutated). `input` fields are edge
triggered "pressed this frame" booleans: `left`, `right`, `jump`, `slide`.
Order of operations:

1. If `status !== 'running'`, return a copy with `events: []` (no movement).
2. `time += dt`. Lane: `right && !left` -> `+1`; `left && !right` -> `-1`;
   both -> no change; clamp `0..2`.
3. If `input.slide && !airborne`, set `slideTimer = SLIDE_DURATION`.
4. If `input.jump && !airborne`, set `vy = JUMP_VELOCITY`, `airborne = true`,
   `jumping = true` (no double jump in the air).
5. Physics: if airborne, `offset += vy * dt; vy -= GRAVITY * dt`; when
   `offset <= 0` land (`offset = 0, vy = 0, airborne = false, jumping = false`,
   event `'land'`). `slideTimer = max(0, slideTimer - dt)`;
   `sliding = !airborne && slideTimer > 0`.
6. Advance `x = min(END_X, x + speedAt(x) * dt)` and set `speed = speedAt(x)`.
   Add event `'jump'` when a jump starts, `'slide'` when a slide starts,
   `'finish'` and `status = 'finished'` when `x` reaches `END_X`.
7. `invulnerable = max(0, invulnerable - dt)`. If `invulnerable === 0`, any row
   within `OBSTACLE_DEPTH` whose obstacle `collides(...)` causes a hit: `hits++`,
   `lives--`, `invulnerable = INVULNERABLE`, event `'hit'`; if `lives <= 0`,
   `status = 'crashed'` and event `'crash'`. A hit costs exactly one life per
   invulnerable window (not one per frame).
8. Coins in that row with `coin.lane === lane`, `Math.abs(coin.x - x) <= COIN_RADIUS`
   and an id not already in `coinsCollected` are collected: `score += COIN_SCORE`,
   `coins++`, id pushed, event `'pickup'`. Each coin is collected at most once.
9. `events` contains only this step's strings; all data stays JSON-serialisable.
