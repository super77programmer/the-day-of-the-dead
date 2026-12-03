# Lane 11 · cursor tour audit

Base commit: `46c7c55d30918596b0b9a8556c813b116408aa2d`. Visual status: **PENDING_VISUAL_QA**. Real mouse testing: **required, not done**.

Method: headless policy simulation plus static checks of `src/main.ts`. Not a browser test.

## Defects

| Bug | Root event/state transition | Baseline outcome | Corrected behavior | Regression result |
|---|---|---|---|---|
| L11-01 Cursor away from Continue stops the tour | Window pointermove ≥1.5 px → `cursorHoldUntil` → `advanceMusicTour` pauses concert clock | 100 hover pairs: 1 hold/release transitions, 300 held frames | Hover (no button) never holds; only press or open panel holds | 0 transitions, 0 held frames. PASS |
| L11-02 Opening world image on resume | Clock reload (state 3, time 0) reaches `setScoreTime` before the state gate | 2 opening frame(s) in the reload sequence | Loading/error clock holds last good frame | 0 opening frames. PASS |
| L11-03 Press stuck after release outside window | pointerup never reaches window; `pointerIsDown` stays true | Tour held until a later pointerup | `mouseout` with no related target releases the press | PASS (wired); simulated release OK |

## Scenarios

| Scenario | Events | Baseline transitions | Baseline held frames | Corrected transitions | Corrected held frames |
|---|---:|---:|---:|---:|---:|
| hover: 100 mouseenter/mouseleave pairs (Continue button ↔ world) | 300 | 1 | 300 | 0 | 0 |
| stationary tour: pointer drifts for 4 s with no button | 40 | 1 | 40 | 0 | 0 |
| transitioning tour: pointer drifts through a camera move | 40 | 1 | 40 | 0 | 0 |
| intentional pause/resume: 50 press-release cycles | 150 | 1 | 150 | 100 | 100 |
| press released outside the window | 3 | 1 | 3 | 2 | 2 |

Held-frame share in the 100-hover scenario: baseline 100%, corrected 0% of events.

## Not done

- Guitarist, singer and altar figure clicks: no fix made. The world click path (#world click → pickPlayroomAction) only handles the playroom CD and PS5 targets; hotspot buttons come from world.hotspots. Not reproduced without a browser.
- Play DDE6 coordination with Lane 12: not implemented. The launch path is openPs5Game / classroom "Open DDE 6".
- Single authoritative camera controller (task 4): not done. Camera is still written from runtime.ts, upper-home and world-3d.ts.
- Explicit pause/resume state separation (task 5): only the hold inputs are factored into the policy.
