# Original soundtrack check, Dec 6

## Published v77: observed

On the public build, Read the cultural guide → Listen → Courtyard Waltz changed the track's Play button to Pause and the site's music indicator to `playing`. After closing the Listening Room and moving to Inside an ofrenda, the indicator remained playing. The cloud browser could not initialize WebGL, so I did not verify normal 3D stop-to-stop audio, a real laptop/phone output, or a simultaneous tour-effect recording. An on-page playing indicator is not audio captured from speakers.

## Private review: changed

- Reuse the original, locally synthesized Courtyard Waltz as the living-world Academic Tour bed, with the existing Ofrenda de Luz score in Afterlife. No composition, instrument sample, or concert recording changed. Quiéreme mucho, La Bruja and the older Godfather background option remain separate controls. Free Roam still uses the existing location music rules.
- Both Academic entry paths can start it on a real click; opening through the reading view also supplies explicit playback consent for that visit. The chooser fade triggers an audio refresh after it finishes rather than waiting for the visitor to move. An explicit mute is still respected.
- The Academic Tour no longer changes the living-world score between ordinary stops. When a dialog temporarily pauses it, resume keeps the musical position instead of rebuilding the score from beat one; a stale asynchronous resume cannot start a second scheduler.
- Lower the background during guide stories and Academic lesson panels. Keep the existing shared output and independent effects controls, and leave cinema dialogs in the existing audio-pause set to avoid competing with the class film.
- Selecting a separate concert or film recording does not write an unintended persistent mute for the original.

## Device replay for sign-off

1. In a fresh browser session, enter Academic Tour normally and verify Courtyard Waltz starts after the click while 3D loads. Check explicit mute and return.
2. Walk across two ordinary checkpoints, then open and close a short blocking interaction. Verify the opening phrase does not restart. Cross into the Afterlife and verify one transition to its existing theme.
3. Trigger guide audio/candle effects with the music enabled; confirm intelligibility and volume, then start a cinema clip to verify the background yields. Repeat on Opera and a real phone using the same candidate.
4. Keep the public site unchanged until the candidate is approved.

Automated music, tour, and transport checks are separate from this physical replay.
