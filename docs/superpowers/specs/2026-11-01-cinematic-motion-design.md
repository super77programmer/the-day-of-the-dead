# Cinematic motion revision

The user requests a motion-led redesign and explicitly specifies the entry: only a 3D skull, followed by a scroll-controlled zoom through its eye into the website. This request pins the concept and authorizes the revision within the existing website.

## Motion thesis
The skull's eye is a portal into remembrance. Begin with a large sculptural ivory calavera against an almost-black plum field. Build real eye openings and a decorated dimensional surface. Scrolling aligns the skull, advances the camera through the left eye, and dissolves the dark field into the existing celebration. Scrolling backward reverses the same frame sequence. Minimal skip and scroll controls remain available.

Carry the same camera-like grammar into the page: a staged altar reveal, word-by-word illumination of the cultural introduction, an editorial horizontal gallery on larger screens, a moving map composition, and a final candle moment. Avoid making every section the same fade-and-rise.

## Runtime
GSAP ScrollTrigger owns deterministic progress and section timing. Three.js renders an original procedural skull and the existing exhibits. Separate the pure portal frame calculation from rendering, so clamping, finite camera values, eye alignment, and reversibility can be tested. Use a sticky entry stage overlapping the first page viewport; do not intercept wheel or touch input.

## Accessibility and performance
Provide a keyboard-operable skip entrance control and native scrolling. Reduced motion and WebGL failure skip the portal and keep the entire site readable. Rebuild motion contexts when the preference changes. Stop ambient rendering offscreen and in hidden tabs. Cap pixel ratio and use shared or instanced geometry. Limit pinning to the intro and desktop gallery; mobile gallery retains vertical reading order. Hash navigation can go directly into content. Dispose timelines and GPU resources when genuinely leaving the page, while preserving the back-forward cache.

## References and tool selection
- Hilo Studio Tabasco case study: https://hilostudiolab.com/en/projects/tabasco — scroll as a narrative timeline, with distinct 3D chapters.
- Bruno Simon: https://bruno-simon.com/ — a coherent interactive world, with explicit controls and quality options.
- GSAP official ScrollTrigger docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/ — scrub, refresh after layout changes, and animation-level updates.
- Impeccable animate guidance and UI/UX Pro Max's continuous-scrub guidance inform the choreography.
- Remotion was considered: its fixed-frame video model informs deterministic timing, but a pre-rendered video cannot replace the user-controlled Three.js camera.
- Canva and Figma capabilities were inspected. They can support artwork or design artifacts; the requested live 3D animation belongs in the website runtime.

## Verification
Test the pure frame function and existing storage behavior; typecheck and build. Inspect entry, mid-zoom, eye crossing, page reveal, reverse scrolling, direct hash entry, skip, desktop gallery focus, mobile overflow, motion controls, and no-WebGL fallback. Publish the tested update to the same private Site and GitHub repository.
