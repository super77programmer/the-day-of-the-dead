# Path of Remembrance - Group 2, 10E

A Day of the Dead maths runner for Task Sheet 2. Follow six connected functions through a small Mexican town, collect marigolds, and bring them to the ofrenda.

## Open it (Windows)

Double-click `index.html`; it opens in your default browser (Opera or Chrome both work). If another program opens it, right-click `index.html` → **Open with** → Opera or Chrome. No server, install, build, or internet connection is needed. All art is drawn on the canvas; there are no image or sound files.

## Controls

| Key | Action |
| --- | --- |
| Enter (or click) | Start the run from the title screen |
| Space / Up / W | Jump. Hold for a full jump, tap for a short hop |
| Down / S | Slide for about 0.6 s under papel picado banners (in the air: drop fast) |
| T | Recording mode: invincible 25-second auto-run; press again to return |
| G | Toggle the full assignment grid (0–28 by 0–35) |
| R | Restart the current mode from x = 0 |
| M | Mute / unmute sound |
| K | Screen shake on / off |
| − / + | Runner pace 3.5, 4.0 (default) or 4.5 x-units/s for the next start |

Jumps forgive slightly late presses (about 90 ms coyote time) and early presses (about 110 ms buffer). Three hurdle types (candle cluster, sugar skull, marigold crate) must be jumped; banners must be slid under. A hit puts out one of three candles and makes you blink, invulnerable, for 1.2 s. Losing the last candle restarts the current piece with three candles and keeps your marigolds. Each jump lands by the end of its piece.

## Maths

The HUD shows piece n of 6, the equation, domain, type and the slope (lines) or a (parabolas), plus a mini graph with a moving dot. When grounded the hero's feet are exactly at `f(x)`; jumping only adds a temporary vertical offset. Joins x = 4, 8, 12, 16, 20 belong to the piece on their right; the last piece includes x = 24.

## Recording

Start your screen recorder, then press **T**. The hero walks from (0, 0) to (24, 2) in 25 s with large equation labels over each piece, a gold trace line, a clean HUD and a finish card at the altar. **R** records another take.

## Tests

```sh
node --test tests/pathmodel.test.mjs tests/runner.test.mjs
```

See [the verification report and screenshots](reports/pathgame/REPORT.md).
