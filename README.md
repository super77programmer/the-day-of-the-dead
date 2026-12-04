# Path of Remembrance - Group 2, 10E

A Day of the Dead maths runner for Task Sheet 2. Follow six connected functions through a Mexican town, collect marigolds, and bring them to the ofrenda.

## Play locally

Open `index.html` in a modern desktop browser. No server, install, build, or internet connection is needed.

| Key | Action |
| --- | --- |
| Enter | Start the runner |
| Space or Up | Jump over ground obstacles |
| Down (hold) | Slide under papel picado obstacles |
| − / + | Choose 3.5, 4.0 (default), or 4.5 x-units/s for the next runner start |
| T | Start a 25-second, obstacle-free trace; press again to return to the runner title |
| G | Toggle the zoomed course and the full assignment grid (0–28 by 0–35); the run continues |
| R | Restart the current mode from x = 0 |

You automatically gather a flower when you pass each whole x from 1 to 23. A hit extinguishes one of three candle lives and slows you briefly. Losing your last candle restarts the current piece with three lives and keeps the flowers you've gathered. Jump before a join: each jump must land by the end of its piece. The finish is at (24, 2).

## Maths and recording

The HUD shows the current function, type, and domain. Adjacent equations agree at their shared endpoints. For the HUD lookup, each join belongs to the piece on its right; the last piece includes x = 24. The player's feet are at `f(x)` when grounded, and jumping only adds a temporary vertical offset.

Start recording, then press **T**. Trace mode runs at 0.96 x-units/s with large equations and a gold trail. Press **G** to show the full grid or **R** to record another take from the beginning.

## Tests

```sh
node --test tests/pathmodel.test.mjs
```

See [the verification report and screenshots](reports/pathgame/REPORT.md).
