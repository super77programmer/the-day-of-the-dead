# The Day of the Dead — website design

## Purpose
Create a complete, responsive educational and promotional website for a semester project about Día de Muertos. The display title is “The Day of the Dead”; the GitHub repository slug is `the-day-of-the-dead`, under the authenticated user's account. Create the repository as private by default. A public repository or publicly accessible deployment can be selected by the user.

## Selected experience
An atmospheric, candlelit 3D ofrenda anchors a scrollable editorial website. Visitors can drag to rotate the altar, zoom within limits, select its objects, and read their cultural meanings. An explicit reset-view control restores the initial composition. Visible HTML controls provide the same information for keyboard and screen-reader users.

The user selected all three proposed directions: the interactive ofrenda, visual storytelling and a gallery, and a 3D festival map. Combine these in a single cohesive website with shared navigation. Load the map scene when needed rather than running two continuous 3D scenes at once.

## Visual direction
Apply the installed Impeccable, UI/UX Pro Max, and frontend-design skills as requested. Impeccable guides the visual concept, craft review, and responsive verification; UI/UX Pro Max supplies interaction and accessibility guidance; frontend-design guides subject-specific typography, composition, and restraint. The cultural brief takes precedence over generic database recommendations.

Proposed tokens: ink purple `#21112B`, plum `#46224C`, marigold `#FFAE32`, candle ivory `#FFF3DC`, hibiscus `#DE558C`, and leaf green `#829A65`. Use Fraunces for expressive display text and Source Sans 3 for readable body text, with system fallbacks. Let the illuminated altar be the primary visual anchor. Use an editorial image sequence for stories, a distinct landscape region for the map, and a simple schedule for activities rather than repeating identical cards in every section.

Use warm ivory display typography against an ink-purple background, marigold orange accents, candlelight, and restrained magenta details. Large editorial headlines and generous spacing provide contrast with the detailed scene. Decorative papel picado and flowers support the theme without competing with readable text. Mobile layouts stack content and keep controls large enough to tap.

## Content and navigation
1. Opening: title, short introduction, November 1–2 seasonal dates, Explore the Ofrenda and Discover the Traditions links.
2. The celebration: remembrance, family, community, and the relationship between Indigenous traditions and Catholic observances; explain that practices vary among communities.
3. Interactive ofrenda: selectable candles, marigolds, water, pan de muerto, sugar skulls, and a picture frame. Each selection updates a named information panel.
4. Traditions and visual stories: ofrendas, cempasúchil, papel picado, food, and remembrance. Include an image gallery with captions, credits, keyboard-accessible previous/next controls, and an enlarged detail view. Use licensed photographs or original illustrations appropriate to each subject.
5. Interactive 3D map: a stylized, explorable map of Mexico with selectable locations including Mexico City, Oaxaca, and Michoacán. Each selection explains regional practices and provides a source link. Provide matching HTML location buttons. Verify regional cultural claims before implementation. Map markers represent educational locations, not confirmed future event venues.
6. Events and participation: clearly identified example activities for the semester project, such as an altar workshop, bread demonstration, storytelling, and a candlelit remembrance gathering. Do not present invented locations, tickets, or times as confirmed real-world events. Filter activities by category and show details in an accessible dialog.
7. Personal participation: visitors can light a virtual candle with an optional dedication. Save this only in the visitor's browser, clearly explain the storage scope, and allow clearing it. No account or server is needed.
8. Sources and credits: link cultural references and any third-party asset licenses. Include respectful participation guidance.

## Technical architecture
Use Vite, TypeScript, and Three.js for a static website. Keep editorial content and controls in semantic HTML, with a dedicated module for the 3D scene and separate data for traditions and activities. Build the altar with procedural geometry and materials, avoiding dependence on externally hosted 3D models. Configure a reproducible npm installation and production build.

Each scene owns its renderer, camera, lighting, object picking, orbit controls, resize handling, animation loop, and cleanup. The page owns navigation, gallery controls, dialogs, activity filtering, dedication state, and accessible controls. Selection flows from either the canvas or an HTML button into the same information panel.

## Accessibility and failure handling
Respect reduced-motion settings and provide an animation toggle. Pause rendering when the scene is offscreen or the tab is hidden. Cap device pixel ratio and reduce scene detail on smaller screens. If WebGL initialization fails, show a styled static altar illustration and retain the complete HTML exploration controls. Handle unavailable browser storage without preventing interaction. Dialogs support Escape, sensible focus management, and restoration to the opener.

## Verification and delivery
Verify the production build and TypeScript checks. In a real browser, check the first render, scene rotation and object selection, map location selection, gallery navigation, reset and motion controls, tradition details, activity filters and dialogs, candle persistence and clearing, mobile layout, keyboard navigation, and the fallback experience. Inspect for runtime errors. Deliver the complete local project with README, setup commands, cultural sources, asset credits, and an honest report of checks performed.

Create the requested GitHub repository and push the tested source if repository creation and authentication are available. The connected GitHub account is `super77programmer`. The connector exposes repository reads and file writes but does not expose a repository-creation operation, and GitHub CLI is currently unavailable. Use an authenticated supported fallback if available; otherwise report this specific external blocker without claiming the remote repository exists.

## Cultural sources
- UNESCO, Indigenous festivity dedicated to the dead: https://ich.unesco.org/en/RL/day-of-the-dead-heritage-00054
- Mexico Secretaría de Cultura, traditional offerings: https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos
- INAH, historical context: https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos

The site should paraphrase source material and link references. Treat events as project examples until a real organizer's program is supplied or verified.
