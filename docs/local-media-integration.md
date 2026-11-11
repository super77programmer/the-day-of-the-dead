# Local soundtrack integration — recordings pending

This branch prepares native local playback. It does **not** contain the two requested artist recordings, and it is not a completed replacement for production version24. Both `src/local-soundtrack.json` sources remain null until the actual media files are supplied.

The official pages identify song1 as Quiéreme mucho (Mariachi Reyna de Los Ángeles) and song2 as La Bruja (Rosy Arango). Research found streaming pages and an all-rights-reserved publisher page, not a creator-provided download intended for self-hosting. No streaming-service extraction or substitute recording was used.

## Prepared functionality

- One native HTML media owner reads local video/audio playback time. It preserves pause, seek, buffering, rate changes and song1 → song2 ordering without a YouTube iframe or API script.
- Bundled sources use same-origin `/media/` paths. Visitors may also choose files on their device; IndexedDB keeps them where available, and a session-only fallback remains playable when storage fails.
- Blob URLs, tracks and audio nodes are released on replacement/disposal. File names stay text, supported types and size are validated, and stale events cannot change the active recording.
- A captured copy of the native audio feeds a silent analyser path for gentle world lighting. The original audible playback is never rerouted. Unsupported analysis leaves the native player untouched; reduced motion suppresses the lighting response.
- Music-tour pacing gives interior movement more time per metre. The Afterlife camera interpolates viewing angles so its target never passes through the camera during a turn.

## Finish once the files arrive

Use the supplied MP4s or authorized audio recordings in the requested order:

```sh
node tools/prepare-local-soundtrack.mjs --first /path/quiereme-mucho.mp4 --second /path/la-bruja.mp4
npm run verify
```

The importer accepts local files only, requires an audio stream, creates browser-compatible H.264/AAC MP4 or AAC audio, avoids upscaling small inputs, enables fast-start metadata, enforces a 24 MB per-file target, and updates the source manifest only after both files encode successfully. It does not download or extract streaming media.

Import validation used temporary synthetic one-second black video with a generated sine tone. The output was H.264/AAC at160×90, and both files were prepared in a temporary directory. These fixtures are not shipped or represented as the requested recordings.

## Verification

The full application suite passed185 tests, TypeScript, and the production build. Local playback, source ordering, missing media, storage fallback/persistence, audio-response cleanup and file-picker safety have focused tests. Interactive PC playback remains unverified because the prior shared-browser and native input failures have not been resolved.

Production publication remains pending the actual recordings. The current published site is version24; this branch is prepared for review and media integration.
