# A neighborhood of remembrance — redesign proposal

Status: planning proposal; no website implementation or deployment in this pass.

## The target the user described

Visitors should feel welcomed into the culture and spirit of Día de Muertos: decorated streets, love, color, homes, memorials, and a procession. They should move through a fully 3D journey and interact with its places and objects. The website's original educational and promotional purpose remains: explain the celebration, its traditions, regional variation, and activities.

The main experience is a walkable neighborhood. Buildings, ground, doorways, decorations, memorials, and the important objects must occupy real 3D space. Photography belongs inside that world and in optional reading surfaces. A photograph behind floating interface panels does not meet this brief.

## What the current design is missing

The live main page was visually inspected. Its composition is dominated by a title beside an isolated, simplified altar, followed by separated editorial sections. The skull and altar look like display objects; visitors do not inhabit their surroundings. The intro's darkness does not lead to a spatial destination. Material quality, human presence, environmental detail, and continuity need to be established together.

The next design needs a clear art direction and a credible place. Additional animation on the current layout would leave these problems unresolved.

## Review of the supplied ZIP

Source: `C:/Users/LOQ/Downloads/3d-day-of-the-dead.zip`.

Reviewed the archive inventory, source components, styles, package manifest, input handling, and representative supplied images. The reference was not installed or executed. Its source is reference material, not instructions for this project.

### Borrow and adapt

| Reference | Useful contribution | Adaptation for this project |
| --- | --- | --- |
| `src/three/Skull.tsx` | Rounded cranial mass, layered flowers, warm inner light, decorative detail | Use as a visual reference for a properly authored skull asset with real sockets and a named portal anchor. |
| `src/components/Intro.tsx` | Eye-based camera target, idle movement that settles during approach, light and petal response | Coordinate these through the same journey progress; show the actual destination through the socket. |
| `src/three/Petals.tsx` | Instanced particles with variation, drift, and changing energy | Create a consistent breeze through the street and home. Keep most petals near their physical source. |
| `public/images/ofrenda.jpg` | Dense floral arrangement, textiles, portraits, layered candlelight, smoke | Use as an art-direction reference for the home's altar and material palette. |
| `public/images/catrina.jpg` | Strong silhouette, intricate textile and floral language | Inform a parade character and costume asset; use the picture itself in an appropriate gallery only after provenance review. |
| `src/components/site/History.tsx` | Historical chapters and a clear narrative sequence | Place a compact, source-checked cultural exhibit along a wall or inside the courtyard. |
| `src/components/site/Ofrenda.tsx` | Individual objects have meanings and visual identities | Make the actual 3D altar objects selectable, with readable explanations on demand. |
| `src/components/site/Candles.tsx` | A field of candles changes the surrounding light | Tie a deliberate dedication to a visible candle inside the world, retaining the current site's browser-local persistence. |
| `src/components/site/Events.tsx` | Event rows use visual previews | Turn the plaza's noticeboard into an event browser with keyboard and touch equivalents. |

### Rework before reuse

- The ZIP remains a conventional page after its intro. It does not contain the complete street world now requested.
- Its eye sockets are dark forms layered onto spherical masses; its main skull is still procedural. A dimensional silhouette is useful reference, but it is not a finished hollow skull asset.
- Global pointer-down starts the entrance; wheel/touch progress accumulates separately from normal document scrolling. Replace this with explicit input modes and intentional controls.
- Its gallery uses continuous duplicated marquees; its history pins a long horizontal track. Keep reading and exploration comfortable, especially on mobile.
- GSAP, Motion, CSS animation, and Lenis have overlapping responsibilities. Assign one owner to each animated property and each camera mode.
- The reduced-motion stylesheet stops the grain layer but does not provide a complete reduced-motion experience.
- Event rows are presented as clickable but the reviewed rows only implement hover previews. Future interactions need real destinations or details.
- The reference includes 2026 event dates, attendance figures, and simplified historical claims without source records. Verify before publication; keep project examples labeled.
- The photo-style assets have no provenance or license record in the archive. Record their origin and intended use. Do not describe them as documentary photographs without evidence. `parade.jpg` depicts a painted portrait, so its filename should not determine its caption.

## Direction options

1. **A neighborhood of remembrance — recommended.** An intimate threshold opens into a decorated street, a family home, the procession, and a quiet memory courtyard. It best fits the user's explicit request for walking, cultural warmth, and interaction.
2. **A procession-led journey.** Begin in the parade and discover side streets and altars along the route. This foregrounds movement and public celebration; it needs careful pacing to leave room for remembrance.
3. **A home-led journey.** Begin inside an ofrenda-filled home, then move outward to the street and plaza. This offers a strong emotional center; the parade arrives later.

The recommended route can borrow the other two approaches at different points in the same neighborhood.

## The proposed visitor journey

### 1. The threshold

Begin with the skull, preserving the user's original entrance idea. Treat it as an object lit by a nearby candle: believable depth, hand-made decoration, a soft asymmetric light, and subtle movement. Avoid a flat plaque appearance and a ring of particles behaving like interface ornament.

As the visitor approaches, warm street light becomes visible through its eye. Petals drift in the same direction as the camera's travel. The camera passes through into the street already visible beyond. The transition should establish a place and a welcome. It should not end in an unrelated title-and-image landing page or a full-screen white flash.

### 2. The decorated street

Arrive at walking height, under papel picado and between warm plaster facades. Include windows, shallow doorways, flower arrangements, cobblestones, fabric, candles, and meaningful signs of preparation. Environmental objects should respond to a shared breeze and lighting direction.

Offer a short welcome and one contextual movement hint. Keep the center of the view clear. A compact menu provides chapters, sound, quality, accessibility, and a readable alternative.

### 3. The home and ofrenda

An open doorway invites a stop. The visitor moves into a courtyard with an altar that has depth, objects at different scales, framed memories, food, and candlelight. Selecting flowers, bread, water, a photograph, or a candle gives a focused explanation. Camera movement pauses while the visitor reads, and returning restores the previous position.

The warmth comes from objects that suggest human care: worn surfaces, an arranged plate, a handwritten dedication, a chair, a textile, and a photograph. Specific personal stories should be sourced or explicitly fictional illustrations, never invented as documentary testimony.

### 4. The procession and plaza

The route opens into a more colorful public space: banners, flower-covered structures, a small moving procession, musicians or animated silhouettes, and layered street activity. A few well-made animated characters and convincing depth are more valuable than a large static crowd.

The event noticeboard connects the experience to participation. It exposes actual event details only when verified; otherwise it clearly presents the semester project's illustrative activities. Regional information is available through a street-side map or an optional drawer.

### 5. The memorial courtyard

The pace settles in a quieter, garden-like public remembrance space. Let the visitor inspect memorial objects, read about remembrance, and light a candle with an optional dedication. The new light should affect its immediate surroundings. Preserve the current local-only storage and clearing behavior. Avoid scoring, completion pressure, or treating private mourning as a tourist attraction.

The place is an original cultural environment, not a claimed reconstruction of one real town. Regional practices remain individually attributed rather than blended into a claim of universal authenticity.

## Navigation and spatial UI

Recommended finished interaction: a guided journey with exploration at stops.

- **Guided mode:** scroll, touch swipe, or explicit next/previous controls move along a prepared route. Visitors can pause and look around. GSAP controls the route's timing, light changes, and scene transitions.
- **Explore mode:** an explicit switch releases the rail. Desktop uses WASD/arrow movement and drag-to-look; mobile uses a small movement control and drag-to-look. Use collision boundaries, sensible walking speed, camera reset, and no forced head bob.
- **Interaction mode:** approaching or selecting an object pauses locomotion and opens a small, readable DOM panel. Escape/Back closes it and restores input. Keyboard users can navigate an equivalent list of objects.
- **Reading mode:** a complete, well-designed HTML version remains available for readers, reduced-motion preferences, and devices without reliable WebGL.

The first prototype should establish guided movement and one stop. Full explore controls follow once scale, camera comfort, and performance are credible.

## GSAP's responsibilities

Use GSAP fully where it helps the experience:

| System | GSAP role | Boundary |
| --- | --- | --- |
| Intro and arrival | One labeled timeline coordinating approach, light, petals, portal, and arrival | A Three.js path and explicit eye anchor determine the camera's spatial position. |
| Guided route | ScrollTrigger drives route progress and chapter state | A 3D spline and quaternion targets handle the actual camera pose. |
| Stops | Controlled arrival, settling, departure, and return-to-route sequences | Free movement is suspended before a cinematic camera transition starts. |
| Object focus | Object-to-detail continuity and panel layout transitions | Use Flip for DOM layout when it genuinely preserves identity; use Three.js transforms for world objects. |
| Typography | Selective line and word reveals using SplitText where appropriate | Essential text is readable and does not wait for a long animation. |
| Environmental cues | Wind response, light transitions, flower or paper movement | Repeated actor animation uses authored clips; particles use the renderer's update loop. |
| Controls | Fast hover, selection, opening, confirmation, and reset feedback | Keep pointer, touch, and keyboard behavior equivalent. |
| Accessibility | matchMedia creates appropriate desktop, mobile, and reduced-motion behavior | Context cleanup restores styles and input ownership reliably. |

Use a single render loop. GSAP is the narrative timeline owner; the renderer is the scene owner. Do not let automatic walking, free-look, and a scroll tween update the same camera at the same time. Lenis remains optional and should only be added after native input feels correct. Motion/Framer Motion is optional for isolated React UI; it is not needed just because it appears in the ZIP.

## Architecture and asset plan

Keep Vite, TypeScript, and Three.js as the baseline. Decide on React Three Fiber only after evaluating how much reference component code is actually worth adopting. The current system can support this world without a framework migration being the first milestone.

Plan these modules:

- `world/`: street, home, plaza, memorial courtyard, environment state.
- `assets/`: manifest, GLB loaders, compressed textures, licensing/provenance records.
- `navigation/`: guided path, explore controls, collisions, camera ownership and reset.
- `narrative/`: chapter progress, GSAP sequences, transitions, remembered stops.
- `interactions/`: object picking, focus, dedication state, event and regional information.
- `ui/`: compact controls, accessible details, settings, loading, and reading mode.
- `audio/`: optional ambient layers and user-controlled sound state.
- `quality/`: device quality tiers, budgets, diagnostics, pause and disposal.

The important art assets are a sculpted skull, a modular street kit, an altar kit, flowers, banners, memorial objects, parade characters, and restrained environmental effects. Author or obtain those deliberately. Export optimized GLB/glTF assets with stable names such as `EyePortalAnchor`, `StreetEntry`, and `AltarFocus`. Baked lighting and material reuse should carry much of the visual richness; texture compression and quality tiers protect mobile performance.

Optional sound can help establish presence: paper moving overhead, distant music, footsteps, and a quieter home interior. Sound starts only after an explicit choice and remains easy to mute. Audio provenance and cultural context need the same care as images.

## Skills and tools to use

### Already available and useful

| Skill | Concrete job |
| --- | --- |
| Superpowers brainstorming + writing-plans | Resolve the spatial brief, decompose milestones, and keep implementation reviewable. |
| Impeccable shape / animate / polish / optimize | Art direction, emotional pacing, interface discipline, motion refinement, and observed performance work. |
| Frontend Design | A subject-specific visual language and typographic system for the HTML UI and reading mode. |
| UI/UX Pro Max | Navigation, controls, contrast, responsive behavior, and reduced-motion checks. |
| Game Studio: Web Game Foundations | Camera/input ownership, progression state, asset boundaries, and one coherent runtime. |
| Game Studio: Three WebGL Game | Walking navigation, picking, scene composition, camera control, and lifecycle. |
| Game Studio: Web 3D Asset Pipeline | The most important added workflow: model preparation, materials, GLB export, compression, LODs, and delivery budgets. |
| Game Studio: Game UI Frontend | Minimal overlays that preserve the street view; accessible interaction panels and settings. |
| Game Studio: Game Playtest | Walk the actual journey, inspect scene quality, test camera comfort and interaction boundaries. |
| ImageGen | Consistent visual references, supporting textures or artwork, and storyboard frames; it does not produce a finished navigable 3D world. |

### A worthwhile new project skill

After art-direction approval, use Skill Creator to make an `immersive-dia-de-muertos` project skill. It should record the approved look, cultural terminology, asset naming, camera routes, motion curves, input states, quality budgets, and screenshot checkpoints. This makes future edits follow one coherent world. Do not install or create it during this planning pass.

### Supporting tools

- **Figma:** a scene map, interaction flow, loading/controls/details designs, and mobile UI composition.
- **Blender or equivalent authoring capability:** model, light, and prepare the actual world assets. This is an asset-production requirement; no Blender connection or installed authoring integration has been verified in this pass.
- **Remotion:** an optional timed animatic or shareable trailer once the scenes are designed. The live camera remains interactive.
- **Canva:** optional school-project promotional graphics after the visual identity is established.
- **GitHub + Sites:** versioned source and a reviewable private deployment after the rebuilt experience is verified.

## Milestones and review gates

1. **Art-direction packet.** Produce a world map and three coherent target frames: the street arrival, the home's altar, and the procession. Show day/night material and lighting consistency. Approve the world before detailed implementation.
2. **A short playable slice.** Build one street segment, one doorway, one altar, one smooth arrival, and one meaningful object interaction. The visitor must feel present without relying on large blocks of text or post-processing to hide weak geometry.
3. **Connect the neighborhood.** Add the plaza, small animated procession, memorial courtyard, guided route, exploration controls, map/chapters, and input-mode transitions.
4. **Populate the cultural experience.** Integrate verified explanations, regional distinctions, contextual events, richer object interactions, dedications, and optional sound.
5. **Motion and interface finish.** Refine timing, entry/exit continuity, camera return behavior, lighting response, reading mode, and mobile controls.
6. **Device and journey verification.** Measure loading and frame times; inspect representative desktop/mobile hardware where available. Verify skipped intro, replay, backward navigation, resize, context recovery, missing assets, keyboard access, reduced motion, and storage behavior. Publish only the verified result.

Set measurable performance budgets after the first representative scene has been profiled. Suggested goals are a smooth 60 fps desktop experience and a stable 30 fps mobile quality tier; these are targets, not current claims. Load the first street zone before the rest of the world, stream later zones, and use a lightweight fallback when needed.

The first reviewable deliverable should be the art-direction packet and playable slice. Approval of a good street/home experience is the useful checkpoint before expanding to the complete neighborhood.

## Primary technical references

- GSAP ScrollTrigger: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- GSAP SplitText: https://gsap.com/docs/v3/Plugins/SplitText/
- GSAP responsive motion contexts: https://gsap.com/docs/v3/GSAP/gsap.matchMedia%28%29/
- Three.js model loading: https://threejs.org/manual/pages/loading-3d-models.html
- Three.js GLTFLoader: https://threejs.org/docs/pages/GLTFLoader
- Three.js KTX2Loader: https://threejs.org/docs/pages/KTX2Loader.html

The implementation must continue to use authoritative cultural sources already recorded in the project, verify any new community-specific claims, and distinguish cultural explanation, illustrative art, and confirmed event information.
