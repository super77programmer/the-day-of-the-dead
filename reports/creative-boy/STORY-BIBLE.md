# Path of Remembrance — story bible (Creative Boy)

One page for every teammate who writes or places copy, characters or props.
Data lives in `src/creative/`; rules are enforced by `src/creative/cultural-guardrails.mjs`
and `tests/creative-remembrance-script.test.mjs`.

## 1. The spine: one story, walked

The tour retells the group's own short story, *The Lantern on the Marigold Bridge*
(`src/story-pages.mjs`), as the visitor walks it. We invent no new plot: every
`storyBeat` in `remembrance-script.mjs` points at a page of that story.

**Dramatic question:** Lucía (15) cannot choose a photograph of Abuela Rosa for the
empty frame on the family ofrenda. She is afraid of remembering "the wrong person".

**Answer (theme):** *Remembering is not something you keep in a frame. It is something you do.*

**Visual motif:** the **empty frame**. It is introduced at the home ofrenda (stop `home`),
echoed in the bedroom portrait altar (`overlook`), and filled in the last line of the tour
(`sky-crown`). If a builder can place one prop, place an empty frame on the home ofrenda.

## 2. Five acts and pacing

| Act | Stops | Feeling | Pace |
|---|---|---|---|
| 1 Arrival | threshold, street | curiosity, warmth | short captions (dwell 3.0–4.2 s) |
| 2 The open home | home → overlook (7 stops) | intimacy, the problem | slower, personal objects |
| 3 The neighbourhood | celebration → avenue (10 stops) | joy, community, craft | brisk, many sights |
| 4 The cemetery of light | cemetery → garden (5 stops) | quiet, tender | slow, respectful, longest holds |
| 5 World of the Dead (imagined) | terrace → sky-crown (14 stops) | wonder, reunion, promise | 6–10 s holds, story beats in order |

Rule of thumb: **joy in Act 3, hush in Act 4, wonder in Act 5.** The emotional peak is the
café (`cafe`, the bicycle story); the release is the concert; the resolution is the filled frame.

Pacing is tested: every caption fits its stop's hold (`main.ts stopDwellMs`, afterlife
`dwellMs`) at 15 characters/second + 0.6 s, and every narration fits the 25 s story window
(`tour-playback.mjs storyMs`) read aloud at 150 wpm (EN/FR) and 130 wpm (DE).

## 3. Characters (canon)

| Name | Who | Where |
|---|---|---|
| Lucía | 15, the protagonist | whole journey |
| Mamá | Lucía's mother | home, final page |
| Abuela Rosa | Lucía's late grandmother; apron, silver braid, flour on one sleeve | Arrival Terrace onward |
| The candle seller | gives Lucía the paper lantern for free | Living-town market |
| Elena | afterlife baker | Panadería de los Recuerdos |
| Marisol | afterlife flower seller | Florería del Cempasúchil |
| Inés | alebrije painter | Galería de Alebrijes |
| Mateo | café owner | Café del Reencuentro |
| Carmen | Abuela's girlhood friend (bicycle owner's sister) | told, not shown |

Name clashes found in the codebase (reported, not changed): the tour2 Living-town guide is
also called **Marisol** (`src/tour2/guide.ts`); the separate adventure game uses
**Abuela Elena** while the story's baker is **Elena**. See REPORT.md.

## 4. Voice

- Second person, present tense for the visitor; past tense for Lucía's story lines.
- Warm, concrete, sensory: bread, copal smoke, petals, candle heat. One idea per sentence.
- French uses **vous**, German uses **Sie** (museum register). Family dialogue in quotes
  keeps **tu / du**, as in the story.
- Spanish terms stay in Spanish and are explained once: ofrenda, cempasúchil, papel picado,
  pan de muerto, veladoras, calaveras literarias, alebrije, mojigangas, angelitos, mija.
- Typography: curly apostrophes (’) and quotes (“ ” / « » / „ “).

## 5. Cultural guardrails (with reasons)

1. **Not Halloween.** Día de Muertos is a celebration of remembrance and welcome, with its
   own Indigenous and Catholic roots. Never compare it as "Mexican Halloween".
2. **Remembrance, not worship of death.** Families welcome loved ones; they do not worship death.
3. **Customs vary.** Use "many families", "in many places", "often". There is no single correct
   ofrenda (two, three or seven levels, or simply the family table).
4. **Dates.** Around 1 and 2 November; in many places 1 November for children (angelitos),
   2 November for adults. Regional variation exists.
5. **Alebrijes are modern.** Pedro Linares, Mexico City, 1930s, papier-mâché; Oaxacan wood
   carving later. Not ancient, and "spirit guide" alebrijes are fiction: label them imagined.
6. **La Catrina** comes from José Guadalupe Posada's *La Calavera Garbancera* (c. 1912),
   named by Diego Rivera in *Sueño de una tarde dominical en la Alameda Central* (1947).
   She is not Frida Kahlo.
7. **Rising sky lanterns are our artistic image**, not a traditional ritual. Say so wherever
   the lantern release appears.
8. **The World of the Dead is imagined.** Say so on arrival. Mictlán and the dog that helps
   souls cross a river belong to Mexica belief; our waterfalls are a fantasy inspired by it.
9. **Respect real observances.** Ask before photographing families, graves or private altars;
   follow local guidance.
10. **Modern is fine.** Mexico City's big parade began in 2016, inspired by a 2015 film.
    Traditions grow; saying so is accurate and interesting.
11. **Flower names.** Tagetes erecta = cempasúchil. French: *rose d'Inde* / *tagète*, never
    *souci* (Calendula). German: *Studentenblume* / *Tagetes*, never *Ringelblume* (Calendula).
12. **Tone.** No horror vocabulary (spooky, creepy, haunted, gruesome). Skulls smile because
    the celebration laughs *with* death, not at the dead.
13. **Languages.** English, French and German. Arabic stays removed. The existing English +
    Spanish captions stay as they are.

## 6. Glossary (EN / FR / DE)

| Term | English | Français | Deutsch |
|---|---|---|---|
| Día de Muertos | Day of the Dead | le Jour des morts | der Tag der Toten |
| ofrenda | home altar / offering | l'ofrenda, l'autel des offrandes | die Ofrenda, der Gabentisch |
| cempasúchil | Mexican marigold | la rose d'Inde (tagète) | die Studentenblume (Tagetes) |
| papel picado | cut-paper banners | les fanions en papier découpé | die Papierfahnen aus Seidenpapier |
| pan de muerto | bread of the dead | le pain des morts | das Totenbrot |
| calavera de azúcar | sugar skull | le crâne en sucre | der Zuckerschädel |
| veladora | glass candle | la veladora, bougie sous verre | die Veladora, Kerze im Glas |
| copal | tree-resin incense | l'encens de copal | der Copal-Weihrauch |
| velación / alumbrada | night vigil | la veillée | die Nachtwache |

## 7. Sources

UNESCO, *Indigenous festivity dedicated to the dead* (proclaimed 2003, inscribed 2008);
INAH, *Ofrendas para los muertos*; INPI, *¿Conoces el significado de los elementos de una ofrenda?*;
Secretaría de Cultura, *De muertos y tragones*; INAH Pátzcuaro guide. All are already cited in the
app. Posada / Rivera / Linares / 2016 parade facts are cited by name in `SOURCES` without URLs.
A community or teacher review of the French and German by a native speaker is still recommended.
