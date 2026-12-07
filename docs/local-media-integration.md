# Bundled soundtrack and world synchronization

The two MP3 recordings supplied by the owner are included in the published build as same-origin AAC audio. They require no YouTube player or visitor file selection:

| World | Recording | Encoded duration | Size |
| --- | --- | --- | --- |
| Living World | Quiéreme mucho · Mariachi Reyna de Los Ángeles | 237.388 s | 3.65 MiB |
| World of the Dead | La Bruja · Rosy Arango | 233.593 s | 3.61 MiB |

`src/local-soundtrack.json` records the local paths, duration, size, SHA-256, and measured loudness envelopes. The audio files live in `public/media/soundtrack/`. No substitute recordings, generated narration, or streaming-service extraction were used.

## Playback and tour

- One native media element owns the soundtrack. Audio-only sources use compact audio controls; videos selected by a visitor use video controls.
- Music requires a direct choice to enable playback. The Music setting stops the score, soundtrack and external player together. In free exploration, each world repeats its own recording; crossing between worlds changes the song once. Walking to another destination within the same world does not restart the music. A visitor's explicit stop is respected.
- The music tour follows native playback time, not a parallel timer. Song 1 visits the Living World and begins the portal ascent during its closing section. Song 2 completes the bridge and loved-one escort, then tours the concert, districts, overlook, and falls. Pauses, seeks, loading, playback-rate changes, and background tabs hold or update the corresponding camera pose.
- Concert performance time follows the media clock in free exploration too, without moving the visitor. Ordinary residents use a separate simulation clock so music pause/seek does not freeze their routines.
- The supplied recordings' measured loudness drives gentle world lighting without requiring browser audio capture. It returns to zero when paused and follows seeks. Reduced motion suppresses the response. Custom device files can use optional captured-copy analysis; unsupported analysis never changes audible playback.
- Device overrides remain optional and stay in IndexedDB, with session-only fallback. Forgetting an override restores the included recording. Device files remain separate from progress backups.

## Afterlife and camera

The active scene includes ten destinations: Arrival Terrace, the Living World overlook, Plaza de los Ancestros, marigold waterfalls, Spirit Street, the remembrance pavilion, bakery, flower shop, alebrije gallery, and café. Shops have open interiors and residents. Optional bilingual stories and questions accompany the discoveries. The continuous marigold stair and bridge support walking uphill and back down; remembrance lights link the worlds visually.

This release also fixes the Follow Loved One camera jumping behind the concert stage. Its view now stays behind the character along the walkable terrace and promenade. Tour turns keep their look target away from the camera lens; indoor travel receives more time per metre. Leaving the music tour during flight lands the visitor on the walkable Arrival Terrace, avoiding a stranded midair camera. All built-in spoken narration remains removed for the group presentation.

## Reimport local recordings

```sh
node tools/prepare-local-soundtrack.mjs --first /path/quiereme-mucho.mp3 --second /path/la-bruja.mp3
npm run verify
```

The importer requires audio, creates browser-compatible AAC audio or H.264/AAC video, avoids upscaling, enables fast-start metadata, enforces a 24 MiB/file target, and writes the manifest after both files encode successfully. It measures dynamics from the encoded audio itself. Original MP3s remain unmodified.

## Verification limits

The full suite passed 191 tests; 15 final focused checks also passed after the last animation-clock change. TypeScript, the production build, and full-length decoding of both AAC files passed. Automated checks cover song integrity/order, native playback and looping, pause/seek, missing-file handling, storage fallback/persistence, dynamics, the portal aperture, continuous sky-path walking, shop entry, and camera continuity. TypeScript and the production build are also checked.

The managed PC preview relay again failed with `timed out waiting for relay readiness`. Interactive PC playback, audible synchronization, and real GPU frame timing remain unverified; automated checks do not establish those results.
