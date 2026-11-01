# Design

## Approved world
A candlelit courtyard with a sculptural ofrenda; an editorial cultural exhibition rather than a ticketing storefront. Mode: Experience, supported by Read sections. The approved spec pins the direction and takes precedence over generic design recommendations.

## Tokens
Ink #21112b; plum #46224c; marigold #ffae32; ivory #fff3dc; hibiscus #de558c; leaf #829a65. Fraunces display, Source Sans 3 body, self-hosted with fallbacks. Body text at least 17px; content measure at most 72ch; fluid gutters 22–80px. Focus outlines marigold. Large display text up to 96px. Small controls use sentence case.

## Composition
First viewport: quiet top navigation, oversized left-aligned title alongside an illuminated interactive altar, with a compact scene toolbar. A marigold horizontal passage leads into a spacious cultural introduction. Follow with an asymmetrical gallery, a landscape map with an adjacent regional story, activity rows, and a candle dedication.

## Interaction and craft
No generic card grid, eyebrow labels, ornamental numbering, or gradient text. SVG icons share a 1.75px stroke. Motion answers interaction; ambient flames can be paused and reduced-motion is respected. Each canvas has matching HTML selection buttons and fallback artwork. Use visible source links and explicit example-event labels.

## Cinematic revision
The user's motion revision makes an isolated 3D calavera the first viewport. Native scrolling drives a reversible GSAP camera path through its left eye into the page. The skull uses original beveled geometry, enamel-like materials, raised floral decoration, and real eye openings. Minimal scroll and skip controls accompany the sculpture. Reduced motion, direct content links, and unavailable WebGL bypass the entrance.

Supporting motion has distinct jobs: an altar reveal, illuminated words in the cultural introduction, a desktop horizontal gallery, a shifting map composition, and candle feedback. Mobile preserves vertical gallery reading order. Ordinary scrolling passes over exhibits; Ctrl/Command-scroll zooms deliberately. GSAP contexts and GPU resources are cleaned up without breaking back-forward caching.

## Review contract
Verify 390px and 1440px compositions, no horizontal overflow, visible keyboard focus, dialog focus restoration, reduced motion, WebGL fallback, persistence, and production build. Use screenshots to judge the actual scene, type, and spacing before delivery.
