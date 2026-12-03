# Lane 09 — Lighting & Environment Rendering Audit

- **Pass (source/configuration):** true
- **Visual verification:** pending browser screenshots; no Node exposure or quality claim.
- **Ordinary interior clipping target:** <2%; not measured.

## Scene / preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification

| Scene / preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification |
|---|---|---|---|---|---|
| Living town / dusk → night; interior candle-warm and night-practical | City batches could remain hidden until progress 0.157; Light Lane layer began hidden | Arrival progress controlled base visibility; layer visibility depended on prewarm/update | Persistent valid mood, prewarmed emissives, progress-independent city visibility, spatial culling retained | High: 1 directional shadow caster; low: 0; max 4 bounded, non-shadow point practicals | Screenshot arrival threshold, neighboring street, home/market interiors; <2% clip target pending |
| Afterlife city / timeless blue hour; terrace, opera, burial | Deferred geometry risked appearing without warmed shaders, while illumination state needed to be ready | Geometry preparation happened at crossing; rig itself can and should exist earlier | Hemisphere/key/fog rig created eagerly; emissive city sources; halo strength reduced | 0 shadow casters; 0 real point practicals | Screenshot first visible frame, opera/windows, burial wide + candle close-up; pending |
| Sky crown / night sky preset | Preserve successful crown framing | Not identified as an activation defect | Existing sky presentation retained; emissive/proxy sources remain bounded | No added shadow casters or point practicals | Capture authored skyline lookout against approved reference; pending |

## Audit findings

- **Root cause:** The arrival threshold was coupled to base visibility of every city static batch. Separately, the Light Lane visual group starts hidden by design and is made visible in prewarm/update; callers that did not prewarm could show a blank first frame.
- **Black surfaces / mismatches:** source review confirms hemisphere fill, matte non-mirror metal/water materials and warm window emissives; no pixel-level validation performed.
- **Burial composition:** geometry/layout was not changed. Reduced halo energy only; composition and candle detail need human visual confirmation.
- **Interior/window lighting:** authored interior presets retained; existing window emissives and matte glass retained.
- **Sky crown:** no sky layout change made.
- **Activation/readiness contract:** runtime prewarms living emissive groups and constructs the afterlife lighting rig before deferred geometry preparation.

## Configuration validation

- PASS — persistent startup state
- PASS — afterlife lighting rig constructed before deferred geometry
- PASS — city batches not gated by arrival progress
- PASS — Light Lane district state starts fully on
- PASS — bounded pooled real lights
- PASS — living and afterlife lighting presets exist
- PASS — warm window emissives exist
- PASS — burial composition remains authored in afterlife district layout
- living-town: runtime living HemisphereLight + DirectionalLight; Light Lane emissives; preset living-dusk-night; persistent=true, pre-arrival=true, shadow budget=high 1/low 0, practical pool=4.
- afterlife-city: eager afterlife HemisphereLight + DirectionalLight; emissive city sources; preset timeless-blue-hour; persistent=true, pre-arrival=true, shadow budget=high 0/low 0, practical pool=0.
- memorial-market: living-town; preset night-practical; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- supper-court: living-town; preset candle-warm; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- cathedral: living-town; preset night-practical; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- offerings: living-town; preset candle-warm; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- candle-home: living-town; preset candle-warm; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- music-home: living-town; preset candle-warm; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.
- tomb: living-town; preset night-practical; persistent=true, pre-arrival=true, shadow budget=inherited, practical pool=inherited.

## Required screenshot evidence

- Before/after ordinary interior (home and market) at fixed camera/exposure, with non-emissive highlight clipping mask/count below 2%.
- Living arrival threshold and neighboring street view: capture immediately before and after crossing progress 0.157; verify no dark/blank frame or lighting pop.
- Burial area wide composition plus close tomb-candle/altar detail, comparing halo reduction and preserving focal hierarchy.
- Sky crown view from the authored skyline lookout; compare against approved reference to ensure framing and glow are unchanged.
- Afterlife arrival terrace and opera interior/window view before player arrival, followed by first visible frame.

## Limitations

This audit checks source contracts and metadata only. It does not run a renderer, measure exposure, count clipped pixels, or judge visual quality. Capture screenshots in the browser at fixed camera and renderer settings before declaring visual acceptance.
