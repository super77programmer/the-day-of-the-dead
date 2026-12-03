# Original gallery artwork

- File: `public/assets/traditions-triptych.webp` (converted from the generated November 1 source PNG for web delivery)
- Method: built-in image generation tool, generated November 1, 2026.
- Usage: the reading view's cultural still-life triptych. The world itself is dimensional geometry.
- Attribution displayed on the site: original AI-created still lifes illustrating traditional objects.

## Generation prompt

Create a single wide editorial art triptych for an educational Día de Muertos website. Three equally sized vertical panels side by side, exact hard straight vertical divisions at one-third and two-thirds, no borders or text. LEFT panel: close-up orange cempasúchil marigolds and luminous tall beeswax candles on deep plum altar cloth. CENTER panel: beautifully decorated ivory sugar skull with pink and orange floral icing, surrounded by marigolds, respectful traditional Mexican artisan still life. RIGHT panel: traditional round pan de muerto with bone-shaped bread decoration on a ceramic plate, papel picado softly out of focus. Sophisticated warm candlelit photographic still lifes, rich dark aubergine shadows, golden highlights, tactile materials, elevated museum editorial photography. No people, no words, no watermarks. Each subject fits comfortably within its own vertical third with breathing room. Overall wide landscape format.

## Supplied Catrina illustration

- File: `public/assets/catrina-reference.jpg`.
- Source: `public/images/catrina.jpg` inside the user's `3d-day-of-the-dead.zip`.
- Used as framed illustrative art in the open home. It is not described as a documentary photograph or a real family member.
- The supplied archive does not identify the original creator or license. The repository is private; the existing Site audience is public.
- Its origin is embedded in the JPEG comment. The triptych's exact generation prompt is embedded in the PNG.

## Dimensional world and sound

Architecture, skull, paper patterns, flowers, ofrenda, dancers, garden, and lantern are original parameterized geometry authored in `src/world/`. They are not flat image substitutes for the environment. No external 3D model is shipped. Blender and a connected 3D authoring service were checked and were not available; geometry is authored directly with Three.js and batched by material and neighborhood zone.

Most surface textures and sign lettering are generated locally using Canvas; the town plaster and paving materials added below use CC0 photographic maps. Fonts are self-hosted Fontsource Fraunces and Source Sans 3. Optional music is an original violin-and-guitar waltz using the CC0 instrument samples documented below; it is not presented as traditional Mexican repertoire.

The named sky lantern is an imagined interaction for this website. It is not claimed to be an established Día de Muertos ritual. Dedications stay in local browser storage.

## Dimensional typography

`src/world/remembrance-font.json` contains only the headline glyphs, converted from the project's existing Fontsource Fraunces 500 WOFF using FontTools. The derived typeface is named Remembrance Display. Original copyright: 2020 The Fraunces Project Authors. License: SIL Open Font License 1.1, distributed in `public/fonts/Fraunces-OFL.txt`. The reproducible conversion is `scripts/build-spatial-font.py`.

The headlines are actual extruded Three.js geometry, not screen-space text or raster cutouts. No new raster images or external model downloads were needed for this refinement.

The upstairs room, children, controllers, white/black console, timber doors and staircase are original procedural geometry. The console has a familiar PlayStation-style silhouette requested by the user, without downloaded logos or models. The TV shows an original locally drawn cooperative kite game, rendered at 384×216 and updated at 10 fps while nearby and animated. It contains no captured commercial game footage.

The moon's crater texture, star field, firework particles, procession flags/lanterns, tiled stair finishes and added domestic objects are authored locally. No stock sky image, commercial game footage, model or sound download was added. Fireworks and the lantern farewell are part of this imagined celebration, not a claim about universal cultural practice.

## Lantern quarter inspiration

## Image-led neighborhood and recorded narration — November 3, 2026

The Plazuela de las Flores, six stone arcade shop bays, three open planted courtyard homes, five street houses, fountain, benches, flowering vines, cream sedan, blue compact car and parked bicycle are original Three.js geometry. The nine courtyard residents and nine new square residents use an original articulated everyday-clothes rig. The family patio replaces the branded speaker scene with supper, acoustic musicians, dancing and preparation. These are stylized original people, not scanned or photoreal human assets. The user's approved concept board is the visual direction; it is not presented as a screenshot of the build.

Google Maps Street View at Portal de Vasco de Quiroga / Iturbe, Pátzcuaro, was inspected as an architectural reference. The [INAH Pátzcuaro guide](https://difusion.inah.gob.mx/images/guias/patzcuaro.pdf) supports the portales, courtyards, tiled roofs and domestic scale. No Google imagery or film assets are shipped in the environment.

Town plaster maps derive from [ambientCG Plaster001](https://ambientcg.com/view?id=Plaster001); paving maps derive from [PavingStones006](https://ambientcg.com/view?id=PavingStones006). Both are [CC0](https://docs.ambientcg.com/license/). Color, OpenGL normal and roughness maps were reduced from 1K JPEG sources to 512px WebP files in `public/textures/town/` (about 423 kB total). The original downloads were retained locally; no non-CC0 third-party model is included.

Six English narration files in `public/audio/` use HeyGen's verified **Jackson - Narration** stock voice, ID `ccf05082198240f18053e57ac1dc2b5c`, with synthesis speed 0.9 and natural phrase pauses. The live connector omitted an engine parameter; saved-default/returned legacy `orca` metadata is retained as returned. No voice cloning or actor imitation was used. This is an original narrator direction with calm, measured pacing. Exact submitted text, provider references, returned timing and measured file metadata are in `docs/narration/`; the runtime manifest is `src/narration-manifest.json`.

The returned URLs ended in `.wav`, but inspection found MPEG Layer III audio: 44.1 kHz mono. Files were saved as `.mp3` without stretching, pitch changes or other audio processing. Measured durations: home 18.103 s, workshop 17.371 s, kitchen 17.189 s, preparation 21.394 s, cemetery 19.435 s, garden 16.692 s. Audio loads only after a visitor opens a host story. Spanish text is clearly labeled as a transcript; recordings remain English. Browser testing verified actual `playing`, stop, language-change and navigation lifecycle states. Subjective full-take listening and pronunciation review were unavailable in the automation surface and are not claimed to have passed.

## Domestic architecture and host sources

The enlarged rooms, tile/wood material maps and six educational hosts are original procedural work. The floor plan published by [INAH for Casa de Allende](https://lugares.inah.gob.mx/sites/default/files/museos/museo_historico_casa_allende_gto2.pdf) informed connected domestic functions and courtyards. The official [Museo Frida Kahlo account of La Casa Azul](https://www.museofridakahlo.org.mx/wp/wp-content/uploads/2022/08/LA-CASA-AZUL.pdf), particularly its kitchen account, informed timber shelving, tiles, pottery and household details. Neither museum is reproduced or treated as the universal Mexican home.

The flower-frame preparation and its original bilingual host script reference the [Michoacán culture ministry’s documented ofrenda](https://cultura.michoacan.gob.mx/noticias/secum-acercara-el-simbolismo-de-la-ofrenda-purepecha-al-museo-del-estado/), with tradition-bearer knowledge credited in the source. Real-event examples use that October 28–November 2, 2026 exhibition and the state’s [October 24 program announcement](https://michoacan.gob.mx/noticias/desfiles-ferias-y-altares-preparate-para-vivir-la-noche-de-muertos-en-michoacan/) for Morelia’s November 1 parade and Uruapan’s October 24–November 2 Festival de las Velas. They are completed-program references, not ticket listings. Other host scripts reference existing INAH, INPI and UNESCO sources and clearly identify the fictional cemetery and website lantern gesture. The six host stories now use the recorded English narration documented below, with complete English and Spanish transcripts. Device speech has been removed.

The three additional open homes, paper flowers, kitchenware, framed fictional portraits, garlands, carts, ladder, fourteen preparers, extended ground, city blocks and completed rear elevations are original geometry in `living-homes.ts` and `city-envelope.ts`. No film, external model or photography was added. The final memorial and lantern share a single authored location in `memorial-location.mjs`; the activity and sky release remain an imagined website gesture.

The city-of-remembrance expansion is also original procedural geometry: everyday residents, a children's courtyard game, bicycles, porches, 17 decorated fictional graves, an open pavilion, and a distant terrace skyline. Portraits are simple authored shapes, not photographs of real deceased people. No names or historical testimony are invented. Cemetery explanations reference [INPI on community remembrance](https://www.gob.mx/inpi/articulos/aliento-de-cempasuchil-celebracion-de-dia-de-muertos-entre-los-pueblos-indigenas-del-estado-de-mexico) and [Secretaría de Cultura on cemetery offerings](https://www.gob.mx/cultura/articulos/de-muertos-y-tragones?idiom=es); architecture and people remain an imagined setting rather than a reproduction of a particular community.

The expanded canal, bridge, market stalls, roof terraces, retaining walls, 21 additional houses and four market residents are original procedural geometry in `src/world/lantern-quarter.ts`. Palette and primitive materials are shared with the existing town. No film characters, frames, music, textures or downloaded models are used. Coco informed the warm marigold light and layered sense of an inhabited town, researched through [Pixar's film page](https://www.pixar.com/coco) and [Disney's visual-effects article](https://thewaltdisneycompany.com/news/pixars-coco-uses-innovative-visual-effects-celebrate-family-tradition/). These are visual references; the website's educational explanations retain their separate cultural sources.

## Connected town, rebuilt household and guide — November 3–4, 2026

The new continuous town fabric contains 116 ground-supported houses, connected streets and a church, surrounded by original rolling terrain and a shader-authored dusk sky. Obsolete elevated skyline/terrace backdrops were removed. Source geometry, street neighbors, house furnishings and the resident guide remain original procedural work. The rebuilt first home uses the existing CC0 plaster/paving palette, timber, tile and household props; all seven indoor family figures now use ordinary clothes and articulated hands/feet.

Three additional English recordings extend the same Jackson stock narrator to arrival, family supper and upstairs playroom. Their measured MP3 durations are 18.651 s, 20.297 s and 19.566 s respectively. Exact provider responses and submitted wording are in docs/narration/street-en.json, family-en.json and playroom-en.json. The runtime manifest now contains nine recordings. All eighteen non-entrance stops have English/Spanish written guidance. The user approved finishing with the existing recordings when the provider quota was exhausted; no device-speech or actor clone fallback was added.

The rebuilt reading guide has ten offering explanations and source links from UNESCO, INPI, INAH, INAFED, UNAM and INBAL. It separates the imagined world from documented practice and completed public-event references. These are original paraphrases, not reproduced articles.

Music now uses the original score and three CC0 acoustic notes documented in [instrument provenance](instrument-license.md). The complete upstream CC0 license ships with the samples. No Godfather or Coco film melody, recording, character, image or commercial game footage is included.
## November 4 revision

The bedroom, shared study, full upper floor, town fence/gates, expanded ridge geometry, repair porch, car detailing and additional acoustic duo/delivery work are original procedural geometry. The user supplied https://youtu.be/AJgE_dLWsuQ as the exact desired Godfather recording. The site links and embeds that video through YouTube after an explicit button press; no soundtrack file is downloaded or redistributed. Original courtyard music remains a separate option.

## Ordered external soundtrack

The user-selected YouTube order is now **Quiéreme mucho (Love Me a Lot)** by Mariachi Reyna de Los Ángeles (`S2eXKEOw1BU`), followed by **La Bruja** performed by Rosy Arango (`OnFEO6_OrYc`). Artist and title metadata were checked against the original YouTube pages. They remain official external embeds; the recordings are not copied into this repository. The Living World sequence emphasizes family and mariachi gathering; the second song accompanies the portal flight, remembered city and Afterlife concert.

## Taxi HUD, radio and low-end view — December 2, 2026

`src/taxi/ui/` is original work. The fare meter, the passenger card, the minimap pointer, the radio panel and the top-down 2D view are built from code: the panel art is CSS, the passenger portraits are four small motifs drawn as inline SVG (a paper lantern, a market basket, a cempasúchil and a folded letter), and the street plan in `src/taxi/ui/town.ts` is an invented grid of five north-south and five east-west streets that borrows the town's own place names. No photograph, no texture, no downloaded model and no map service data is used.

The three radio stations - Marigold Hour, Calle Lenta and Ruta Dorada - are synthesised in the browser from oscillators and one small noise buffer generated locally, and they play through the project's shared `AudioContext`. No recording, sample library, third-party audio file or borrowed station name is included. The station names, the passengers (Marisol Vega, Nicanor Ruiz, Ximena Pardo, Teo Cadena) and the fares are this project's own invention; the passengers are fictional characters, not real people, and the destinations are the project's invented places rather than a reproduced town.

The mathematics on the passenger card is real arithmetic on the quoted fare - change from a note, a number of ten-peso coins, a ten percent tip, or two fares on one trip - with the working shown after a wrong answer. The low-end 2D view is a merged-layer canvas of the same game state for school PCs. `docs/taxi-ui.md` documents the module.
