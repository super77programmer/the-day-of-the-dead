# Original gallery artwork

- File: `public/assets/traditions-triptych.png`
- Method: built-in image generation tool, generated November 1, 2026.
- Usage: the reading view's cultural still-life triptych. The world itself is dimensional geometry.
- Attribution displayed on the site: original AI-created still lifes illustrating traditional objects.

## Generation prompt

Create a single wide editorial art triptych for an educational Día de Muertos website. Three equally sized vertical panels side by side, exact hard straight vertical divisions at one-third and two-thirds, no borders or text. LEFT panel: close-up orange cempasúchil marigolds and luminous tall beeswax candles on deep plum altar cloth. CENTER panel: beautifully decorated ivory sugar skull with pink and orange floral icing, surrounded by marigolds, respectful traditional Mexican artisan still life. RIGHT panel: traditional round pan de muerto with bone-shaped bread decoration on a ceramic plate, papel picado softly out of focus. Sophisticated warm candlelit photographic still lifes, rich dark aubergine shadows, golden highlights, tactile materials, elevated museum editorial photography. No people, no words, no watermarks. Each subject fits comfortably within its own vertical third with breathing room. Overall wide landscape format.

## Supplied Catrina illustration

- File: `public/assets/catrina-reference.jpg`.
- Source: `public/images/catrina.jpg` inside the user's `3d-day-of-the-dead.zip`.
- Used as framed illustrative art in the open home. It is not described as a documentary photograph or a real family member.
- The supplied archive does not identify the original creator or license. The Site and repository remain private.
- Its origin is embedded in the JPEG comment. The triptych's exact generation prompt is embedded in the PNG.

## Dimensional world and sound

Architecture, skull, paper patterns, flowers, ofrenda, dancers, garden, and lantern are original parameterized geometry authored in `src/world/`. They are not flat image substitutes for the environment. No external 3D model is shipped. Blender and a connected 3D authoring service were checked and were not available; geometry is authored directly with Three.js and batched by material and neighborhood zone.

Surface textures and sign lettering are generated locally using Canvas. Fonts are self-hosted Fontsource Fraunces and Source Sans 3. Optional ambience is synthesized filtered noise, enabled only on request; it is not presented as traditional Mexican music.

The named sky lantern is an imagined interaction for this website. It is not claimed to be an established Día de Muertos ritual. Dedications stay in local browser storage.

## Dimensional typography

`src/world/remembrance-font.json` contains only the headline glyphs, converted from the project's existing Fontsource Fraunces 500 WOFF using FontTools. The derived typeface is named Remembrance Display. Original copyright: 2020 The Fraunces Project Authors. License: SIL Open Font License 1.1, distributed in `public/fonts/Fraunces-OFL.txt`. The reproducible conversion is `scripts/build-spatial-font.py`.

The headlines are actual extruded Three.js geometry, not screen-space text or raster cutouts. No new raster images or external model downloads were needed for this refinement.

The upstairs room, children, controllers, white/black console, timber doors and staircase are original procedural geometry. The console has a familiar PlayStation-style silhouette requested by the user, without downloaded logos or models. The TV shows an original locally drawn cooperative kite game, rendered at 384×216 and updated at 10 fps while nearby and animated. It contains no captured commercial game footage.

The moon's crater texture, star field, firework particles, procession flags/lanterns, tiled stair finishes and added domestic objects are authored locally. No stock sky image, commercial game footage, model or sound download was added. Fireworks and the lantern farewell are part of this imagined celebration, not a claim about universal cultural practice.

## Lantern quarter inspiration

The three additional open homes, paper flowers, kitchenware, framed fictional portraits, garlands, carts, ladder, fourteen preparers, extended ground, city blocks and completed rear elevations are original geometry in `living-homes.ts` and `city-envelope.ts`. No film, external model or photography was added. The final memorial and lantern share a single authored location in `memorial-location.mjs`; the activity and sky release remain an imagined website gesture.

The city-of-remembrance expansion is also original procedural geometry: everyday residents, a children's courtyard game, bicycles, porches, 17 decorated fictional graves, an open pavilion, and a distant terrace skyline. Portraits are simple authored shapes, not photographs of real deceased people. No names or historical testimony are invented. Cemetery explanations reference [INPI on community remembrance](https://www.gob.mx/inpi/articulos/aliento-de-cempasuchil-celebracion-de-dia-de-muertos-entre-los-pueblos-indigenas-del-estado-de-mexico) and [Secretaría de Cultura on cemetery offerings](https://www.gob.mx/cultura/articulos/de-muertos-y-tragones?idiom=es); architecture and people remain an imagined setting rather than a reproduction of a particular community.

The expanded canal, bridge, market stalls, roof terraces, retaining walls, 21 additional houses and four market residents are original procedural geometry in `src/world/lantern-quarter.ts`. Palette and primitive materials are shared with the existing town. No film characters, frames, music, textures or downloaded models are used. Coco informed the warm marigold light and layered sense of an inhabited town, researched through [Pixar's film page](https://www.pixar.com/coco) and [Disney's visual-effects article](https://thewaltdisneycompany.com/news/pixars-coco-uses-innovative-visual-effects-celebrate-family-tradition/). These are visual references; the website's educational explanations retain their separate cultural sources.
