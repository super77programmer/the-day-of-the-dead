# Taxi Maths engine and learning rubric

This document defines the project rubric used by the original taxi game's maths engine. It is a local design rubric for this game, not a claim that an unavailable school or teacher rubric has been verified. The engine supplies practice, hints, worked feedback and a consistent score; it does not claim a learner has met an external assessment standard.

## Learning outcomes mapped to the engine

| Rubric item | Learner demonstrates | Pure engine mapping | Question and evidence | Taxi-game moment |
| --- | --- | --- | --- | --- |
| Fare arithmetic | Multiply kilometres by a per-kilometre rate in Mexican pesos (MXN); at higher levels include a fixed starting fare | `calculateFare(distance, rate, baseFare?)`; `generateQuestion({ category: 'fare' })` | Fare question, numeric MXN answer, two-step hints, worked calculation | Pickup: estimate/confirm fare |
| Change and money | Subtract an MXN fare from payment and express the result in exact centavos | `makeChange(total, paid)`; `generateQuestion({ category: 'change' })` | Change-due question and denomination breakdown; game answer is an MXN amount | Drop-off: settle fare |
| Speed, distance and time | Select and use `d = st`, `s = d/t`, or `t = d/s` in kilometres and km/h | `calculateDistance`, `calculateSpeed`, `calculateTravelTime`; `generateQuestion({ category: 'speed' })` | One unknown is requested, with units and operation hints | Mid-ride: reason about route/time |
| Ratios and sharing | Simplify a ratio or divide an MXN total into equal ratio parts | `simplifyRatio`, `ratioShare`; `generateQuestion({ category: 'ratio' })` | Share question asks for one party's amount; steps identify total parts | Pickup or mid-ride: agree on a shared amount |
| Percent tips | Convert a percentage to a decimal and calculate a tip in MXN to the nearest centavo | `calculateTip`; `generateQuestion({ category: 'tip' })` | Tip-rate question and cent-rounded answer with conversion hints | Drop-off: calculate tip |
| Algebra: one-step equations | Isolate `x` using inverse addition or multiplication | `solveLinearEquation(a,b,c)` models `ax+b=c`; level 1/2 `algebra` generators emphasize one operation | Solve-for-x item and inverse-operation hints | Available at all three moments |
| Algebra: multi-step equations | Apply inverse operations, distribute brackets, and collect variable terms | `solveLinearEquation`; level 3–5 `algebra` generators progress from `ax+b=c` to brackets and variables on both sides | Generated equation has an integer solution; explanation shows the transformation | Available at all three moments |

All six categories can be generated at each level for deliberate practice. The level controls complexity and number size: algebra level 1 is one-step addition; level 2 is one-step multiplication; level 3 adds a constant; level 4 includes brackets and variables on both sides; level 5 collects variable terms on both sides. Fare, time, change and tip values also grow gradually with level. Levels 1–5 are game difficulty steps, not official Grade 10 standards or grade-equivalency claims.

## Scoring, hints and reproducibility

`scoreAnswer(question, response, { attempts, hintsUsed })` awards at most 100 points for a correct answer, subtracting 15 points per hint used and 10 per retry; incorrect answers score zero. Money answers are compared to the nearest cent. Other numeric answers use the same small numeric tolerance. Generated questions provide staged hints and a worked explanation; callers decide when to reveal them and count hint use. This is formative game scoring, not a teacher mark.

`generateQuestion` and `generateQuestionSet` take explicit seeds and use a small in-repository deterministic generator. Equal inputs return equal question content, which supports repeatable testing and predictable runs without an external dependency. Question records are immutable and contain `prompt`, `answer`, `hints`, and `explanation`; the game should treat `answer` and `explanation` as evaluation data and not reveal them before submission.

## Taxi game integration contract

Import the pure API from `src/taxi/math/engine.mjs` (TypeScript declarations are in `engine.d.mts`). Call `createPickupChallenge({ level, seed })`, `createMidRideChallenge(...)`, or `createDropOffChallenge(...)`. Each returns `{ phase, question }`; render `question.prompt`, reveal hints as requested, then pass the submitted response and counters to `scoreAnswer`. `phase` selects appropriate topics: pickup uses fare/ratio/algebra, mid-ride uses speed/ratio/algebra, and drop-off uses change/tip/algebra. The phase challenge and all math helpers are deterministic, side-effect-free, and do not access game state, browser APIs, randomness outside the supplied seed, or third-party content. Integrators may choose to call the lower-level generator with an explicit category when the game needs a particular learning objective.

## Verification

`tests/taxi-math.test.mjs` checks each calculation, validation boundaries, repeatable seeded output, all six topics at each level, the five algebra difficulty shapes, scoring behavior, and the three phase entry points. The pure engine has no dependency on the entry flow or the visual/3D world.
