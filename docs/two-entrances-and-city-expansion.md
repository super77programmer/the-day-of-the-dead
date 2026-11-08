# Two entrances and a larger city

The entrance presents two explicit choices:

- **Explore the world only:** walk, visit homes and gardens, use the optional tour, music and reading view. Question plaques, discovery prompts, notebook and level controls are hidden.
- **Explore with questions:** the same complete world, with optional questions discovered at physical objects along the journey. Subjects can be visited in any order; questions do not move the camera or require completion to continue exploring.

Both choices travel through the skull into free walking. Players can return to the entrance to choose a different experience. Existing answers remain stored on the device.

## Measured growth

| Measure | Previous | Updated | Increase |
| --- | ---: | ---: | ---: |
| Supported explorable ground envelope | 4,360.03 m² | 7,406.03 m² | 69.9% |
| Tour distance, including bounded turn allowance | 500.45 m | 814.81 m | 62.8% |
| Named tour destinations | 19 | 31 | 63.2% |

Area counts overlapping floor envelopes only once; furniture and buildings retain their real collision volumes. Tour distance uses the same route-measure algorithm before and after. Characters, doors, furnishings and walking speed remain at their existing human scale.

The eastern garden district adds connected paving, additional house fronts, planted courts, craft tables, an open pavilion, a music patio, a water basin, lanterns, signs and walking neighbors. A clear opening in the cemetery's eastern boundary joins the existing road to the new loop. The tour returns to the original graves and final candle. Its extended progress range preserves the entrance, connected home and stairs, while giving the longer streets and turns enough room.

The [visual research record](altar-grave-and-coco-references.md) explains the altar, grave and marigold-light refinements. [Exploration and character notes](exploration-and-characters.md) describe the restored game flow and model improvements.

Verification: 117 unit and geometry tests, TypeScript checks, production build, question interaction checks, the full added route against real architecture and furniture, and measured area/tour increases. The managed preview relay and desktop accessibility provider remained unavailable; visual browser QA and physical-device frame-rate measurements remain unverified.
