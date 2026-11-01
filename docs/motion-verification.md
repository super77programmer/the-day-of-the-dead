# Motion verification

Verified locally on November 1, 2026:

- TypeScript check, production build, and all eight Node tests pass. Four tests cover portal camera progression, eye alignment, mobile framing, and reversibility; four cover dedication storage.
- Browser inspection: isolated skull, approach and eye-crossing frames, main-page reveal, and return to the opening frame.
- 390 × 844 mobile: first-frame composition, no horizontal overflow, keyboard skip focuses the page heading, stage opacity becomes zero and stops intercepting input.
- 1440 × 900 desktop: horizontal gallery track changes with scrolling; keyboard activation of the third story opens the correct dialog; Escape closes it.
- Candle regression: light then clear returns the flame to CSS opacity 0.2, removes inline tween properties, and clears the dedication.
- No-WebGL route: portal is bypassed; offering and regional controls still work; both exhibits report fallback mode.
- Browser console: no errors or warnings during the final gallery, candle, and fallback checks.
- Focused review identified a candle-state issue, which was fixed and checked in the browser. Follow-up review found no actionable regression in candle clearing, wheel handling, or resource ownership.

The OS reduced-motion branch is implemented with GSAP matchMedia and CSS preferences; the browser tool did not provide OS motion-preference emulation. No claim is made of physical touch-device performance testing. Impeccable's mechanical pass reported only the existing Fraunces font choice, retained from the approved visual system.
