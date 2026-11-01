# The Day of the Dead

An interactive cultural exhibition about Día de Muertos, built for a semester project using Vite, TypeScript, and Three.js. Visual design follows the user-approved Impeccable, UI/UX Pro Max, and frontend-design direction.

## Run locally

Requires Node.js 22.12+ or 24 LTS.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To make the preview reachable from another device on your local network, use `npm run dev -- --host 0.0.0.0` and the printed Network URL.

```sh
npm run check
npm test
npm run build
npm run preview
```

The deployable static website is in `dist/`. Deploy it at the root of a domain. To deploy under a GitHub Pages repository path, configure Vite's `base` and update root-relative asset URLs first.

## Cinematic motion

The site opens with an original 3D sugar skull. Scroll to align with its left eye, pass through the socket, and reveal the celebration. GSAP ScrollTrigger scrubs the camera sequence in both directions. Skip entrance moves directly into the page and places keyboard focus on its title. Reduced-motion preferences and unavailable WebGL bypass the entrance.

The page continues with a staged altar reveal, word-by-word illumination, a horizontal gallery chapter on desktop, a moving map composition, and candle feedback. Mobile keeps the gallery in vertical reading order. `src/portal-frames.mjs` makes the camera framing deterministic; `src/skull.ts` owns the sculpture; `src/motion.ts` owns GSAP timelines and cleanup.

Motion references and the rationale for using a live Three.js camera rather than a rendered video are documented in `docs/superpowers/specs/2026-11-01-cinematic-motion-design.md`.

## Explore

- Rotate the procedural 3D altar with a mouse drag; hold Ctrl or Command while scrolling over it to zoom. Ordinary scrolling continues through the page. On touchscreens, use two fingers to rotate or zoom; one-finger swipes scroll the page.
- Select an object or use the six HTML offering buttons to read its meaning. Use Reset view to return to the original composition.
- Pause motion with the scene toolbar. The site respects `prefers-reduced-motion`. Rendering pauses offscreen and in hidden tabs; the map renders only when needed.
- Browse three illustrated stories in a keyboard-accessible gallery, with previous/next controls and arrow-key navigation. Escape closes the dialog and restores focus.
- Explore a stylized Mexico map and select Michoacán, Mexico City, or Oaxaca using markers or HTML buttons.
- Filter the example activity program and open details.
- Light a candle with an optional dedication, retained only in this browser's local storage. Clear it at any time. If storage is blocked, the current visit still works.
- Open `/?no3d` to verify the static fallback. All educational information and controls remain available without WebGL.

## Content and cultural sources

The activity program is explicitly a set of semester-project examples, not a confirmed schedule, booking service, or list of public events. The map markers are approximate educational locations. Customs vary by community; private remembrance is not automatically a tourist attraction.

- [UNESCO: Indigenous festivity dedicated to the dead](https://ich.unesco.org/en/RL/day-of-the-dead-heritage-00054)
- [Secretaría de Cultura: celebrations and offerings](https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos)
- [INAH: historical context](https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos)
- [INALI: living community traditions](https://www.inali.gob.mx/detalle/2018-10-31-18-10-36)
- [Secretaría de Relaciones Exteriores: pan de muerto](https://www.gob.mx/sre/articulos/pan-de-muerto-or-mexican-bread-of-the-dead-a-delicious-tradition)

## Assets and credits

`public/assets/traditions-triptych.png` is original AI-created illustrative imagery generated with the built-in image generation tool for this project. It is not documentary photography. Its prompt is recorded in `docs/assets.md`. The Three.js scenes are original procedural geometry. The memorial portrait is abstract and does not represent a real individual.

Fraunces and Source Sans 3 are bundled locally via Fontsource and distributed under their SIL Open Font Licenses. Three.js is MIT licensed. Dependency license notices are provided in their respective packages. No analytics, backend, API keys, external 3D models, or user-data transmission are required.

## Project structure

`src/main.ts` handles the semantic page and interaction state; `src/content.ts` holds educational content; `src/scenes.ts` owns rendering, picking, camera controls, and cleanup; `src/memories.mjs` isolates safe browser storage; `src/style.css` defines the responsive visual system. Product, design, and approval records are in `PRODUCT.md`, `DESIGN.md`, and `docs/superpowers/`.

The optional `.openai/hosting.json` links the owner-private Sites deployment. It contains no credentials.
