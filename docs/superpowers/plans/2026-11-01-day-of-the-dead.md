# The Day of the Dead Implementation Plan

> Execute inline using executing-plans; the user's approved scope supplies the design checkpoint.

**Goal:** Deliver the complete approved cultural exhibition and its GitHub repository.

**Architecture:** Static Vite application with semantic HTML content, focused TypeScript interaction modules, and procedural Three.js scenes. Browser-local candle storage is isolated from presentation; both scenes share lifecycle controls.

**Tech Stack:** Vite, TypeScript, Three.js, Node test runner, browser verification.

## Tasks
- [ ] Scaffold package.json, tsconfig.json, index.html, .gitignore; install dependencies and local font assets.
- [ ] Write meaningful storage tests in tests/memories.test.mjs; run `node --test` to confirm missing behavior, then implement src/memories.mjs with safe parsing, persistence, clearing, and unavailable-storage handling.
- [ ] Implement semantic page in src/main.ts and responsive approved tokens in src/style.css. Content data lives in src/content.ts. Supply dialog, navigation, gallery, filters, and candle actions with accessible state feedback.
- [ ] Implement src/scenes.ts with procedural altar objects, selection, orbit controls, reset, reduced motion, paused offscreen rendering, pixel-ratio caps, resource cleanup, and SVG geometric fallback. Implement lazy regional map and matching HTML controls.
- [ ] Add original generated gallery assets or properly credited licensed images to public/assets. Verify regional claims using authoritative sources; include references on the page.
- [ ] Run `npm run check`, `npm test`, and `npm run build`; inspect desktop and mobile renders, interactions, and console. Fix observed problems and run the Impeccable detector once on finished UI.
- [ ] Write README with setup, controls, cultural sources, assets, and sample-program explanation. Commit tested source, create private GitHub repository through available authenticated tools, and push. Publish an owner-private Sites preview if supported. Report only verified outputs and specific remaining external blockers.
