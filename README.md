# The Day of the Dead

An interactive 3D Mexican town of remembrance for a semester project. Enter through a decorated calavera, visit a family home and its ofrenda, follow musicians into a community square, cross the canal and visit working households, then reach a decorated cemetery. The final candle sends a lantern into the sky.

[Visit the website](https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/)

Built with TypeScript, Three.js, GSAP and Vite. Architecture, people and domestic scenes are original stylized geometry, informed by Mexican cultural and architectural sources.

## Run

Use Node 22.12+ or 24 LTS. On Windows use npm.cmd if PowerShell blocks npm.ps1.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
```

Open the URL printed by Vite. Add --host 0.0.0.0 for LAN previews. Deploy dist/ at a domain root; root-relative assets need adjustment for a repository subpath. No runtime API keys or backend are required.

## The visit

- Nineteen destinations connect through a measured physical route. Scroll intent, acceleration, turns and a 2 m/s speed cap prevent large gestures from skipping the world. Arrows walk to adjacent places; Journey visits a destination through a short fade. Manual keys stop immediately on release; wheel intent expires after about 90–110 ms of inactivity. Auto tour visits every stop with timed pauses, with live 1×, 1.8×, 2.5× and 3× speed choices.
- The first home connects the altar room, family supper, finished stairs, upstairs playroom, private bedroom and shared study/lounge. Ordinary-clothed relatives and children share the household. The TV shows an original cooperative kite game with held controllers and a PlayStation-style console.
- A planted square includes six covered shop bays, a fountain, parked cars, a bicycle, three courtyard homes and five street houses. Musicians, diners, decorators, dancers and walking neighbors populate it. The branded party speaker is removed.
- Three additional homes host paper flowers, bread making and portrait/garland decoration. Their floors are 9.9 Ã— 5.2 m, with plaster walls, timber ceilings, recessed windows, kitchens, storage and sitting areas.
- The surrounding fabric adds 116 ground-supported low-rise houses, roads, footpaths, planted courts and a church. The canal, land parcels, dusk sky and hills embed the town in a landscape. Closed background homes frame the town without advertising unfinished interiors.
- Seventeen fictional graves include flowers, candles, pottery and original portraits. The final candle comes after the cemetery. Its optional dedication stays on this device and can be cleared. The sky lantern is an imagined website gesture, not a claim about a traditional ritual.
- Bilingual chapter titles occupy real extruded 3D space. English is primary: it holds for 12 seconds after movement stops, then transitions over two seconds. Moving or revisiting resets English immediately. Reduced motion and newly opened guide stories remain English by default. Dialogs blur a retained frame of the actual world.
- The rebuilt Read view explains country, purpose, history, dates, activities, ten offering elements, regional variation and respectful visiting. A chapter index, timeline, offering tabs, sources and direct 3D links support browsing.

## Guide, sound and accessibility

Choose **Begin the six levels** or **Explore freely**. Start an automatic tour through Journey; Guide and sound can be enabled separately. An original welcoming resident stays at the entrance while narration accompanies the visitor; stories begin only after settling at a stop. Nine English recordings use one HeyGen stock narrator. Written English and Spanish cover all eighteen non-entrance stops; unrecorded stories are explicitly written guidance. Walking, navigation, details, reading, hidden page and ending cancel narration.

Music offers three original 16-bar violin-and-guitar pieces: Courtyard Waltz, Marigold Path and After the Candlelight. Three CC0 acoustic violin samples load only after explicit sound consent and are shared across the pieces. The listening room is in More or Read; it also offers traditional-song discovery links and an opt-in YouTube playlist field. Reading and modal details pause the score unless a visitor explicitly chooses to listen there. The earlier Godfather recording remains under More, streamed by YouTube without downloading or bundling it. See [instrument provenance](docs/instrument-license.md).

Explore uses WASD, arrows and drag-to-look, with touch walking controls and Escape to return. Height-aware colliders and supported floors govern movement. The guide hides where safe placement is unavailable.

Read preserves the route position; /#read opens it directly. Reduced motion and unavailable WebGL provide the reading alternative. /?no3d explicitly disables 3D. Motion and quality controls remain available. The ending offers Skip, Return to the memorial and Begin again.

## Code and verification

The world modules separate the route, bounded travel, scene assembly, rendering, buildings, landscape and actors. Reading, guide delivery, recorded narration and Web Audio have separate ownership modules. Static geometry shares materials and uses spatial merging/instancing, frustum/interior/native frustum culling, cached static shadows and distance culling. Balanced quality caps pixel density at one. Hidden and reading views pause rendering; no new scene light was added.

See [current verification](docs/complete-town-verification.md), [earlier verification](docs/neighborhood-verification.md), [asset provenance](docs/assets.md) and [design](DESIGN.md). Tests cover movement, physical clearance/support, consent, audio lifetime, narration ownership, walkers, lettering and local memory. Browser QA supplements scene-derived geometry audits. Frame rates are device-specific; physical phone hardware and full subjective voice/music listening were unavailable in automation.

## Sources and licenses

The reading view links primary accounts from UNESCO, INPI, INAH, UNAM and other cultural institutions. The town draws architectural reference from INAH's PÃ¡tzcuaro guide and museum accounts. Traditions vary by family and community; the website does not invent personal testimony or event bookings.

Surface maps use CC0 ambientCG materials; violin samples use CC0 VSCO 2 Community Edition. Fonts are self-hosted Fraunces and Source Sans 3 with their font licenses; the derived spatial font includes its OFL. The framed Catrina is supplied illustrative art with unspecified original creator/license; the triptych is original AI-generated still-life art. Detailed origins and narration records are in docs/. The Site is public; the GitHub repository remains private.
The November 4 revision adds a full town fence with four road gates, more varied surrounding mountains, a flower-preparation/repair porch beside the cars, additional musicians and walking delivery neighbors. Whole-room and actor distance visibility cutoffs were removed; distance throttles animation instead. Floor cutouts and joined decks remove overlapping exposed materials. See [revision verification](docs/responsive-town-verification.md).


## Learning trail

See [learning trail and exploration verification](docs/learning-trail-verification.md) for the optional game, controls and browser checks.

See [six world levels and device optimization](docs/levels-and-device-optimization.md) for the current campaign, automatic rendering policies and device checks.

See [minimal controls, editorial Read and music](docs/visual-refresh-and-music.md) for the latest interface, original compositions and verification.

## Learning objects inside the 3D world

Approach a plaque, choose a learning object in Journey, or use the level-arrival pill. Nine physical exhibits cover the complete story, a playable six-function 3D courier course, social history, chemistry, anatomy and joint models, GIMP artwork, persuasion, filming guidance and reflection. Discover answers can be selected on 3D cards; reading text and prepared draft files are optional. See [in-world learning](docs/in-world-learning.md) for the object map, performance design, verification and remaining human/teacher tasks.


## Marigold light and parade

A broad mystical path flows along the ground toward the skull. Enter the town and explore normally, discovering questions in any order along the journey. Sixty additional residents bring the street and procession to life. The original fantasy effect freezes with ambient motion off and uses two draws; the added crowd uses six instanced draws. See [update and verification notes](docs/marigold-parade-update.md).

See [exploration and character improvements](docs/exploration-and-characters.md) for question discovery, character models, smooth controls and current verification limits.


## Two entrance modes and the expanded city

Choose Explore the world only or Explore with questions. The eastern garden district expands supported ground by 69.9%, the measured tour by 62.8%, and destinations from 19 to 31. See [expansion and verification](docs/two-entrances-and-city-expansion.md) and [altar, grave and Coco references](docs/altar-grave-and-coco-references.md).
