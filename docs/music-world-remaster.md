# Music-led world and portal revision

Validation: 179 full-suite tests passed, TypeScript passed, and the production build succeeded. Six focused playback/text-card tests also passed after the final stale-event guard. A compiled DOM startup smoke test found the player controls, no generated-speech controls, zero unsolicited iframes and zero JavaScript errors.

The group supplies all spoken narration. Recorded English narration files and speech-synthesis UI have been removed. Bilingual reference text, scripts and student microphone recording remain.

## Playback contract

Song 1 is `S2eXKEOw1BU` (Quiéreme mucho, Mariachi Reyna de Los Ángeles); song 2 is `OnFEO6_OrYc` (La Bruja, Rosy Arango). One YouTube IFrame API player advances between the two and stays mounted. Entering/leaving worlds does not seek or restart either song. Audio starts from an explicit entrance gesture, with a visible Play soundtrack fallback if the browser blocks autoplay.

Tour uses the actual player clock and duration. Pause, buffer and seek states control world progression; the route does not run on a separate fixed-length timer. The authored Living World sequence reserves time for the homes and concert, then reaches the Sky Portal at the track boundary. Song 2 continues the same crossing and escort before touring the Afterlife district. Its stage, shops and overlook remain physically connected. These are authored scene cues, not a claim of measured beat detection or lip synchronization.

## Portal and city

The original bridge rose before the camera reached the portal aperture, carrying the view above the opening. The first bridge section now remains level until the camera passes through, then climbs smoothly. The finale hands control to the player at the actual concert arrival pose instead of teleporting back to the terrace.

Afterlife paving, architectural trim, canopy flags, rooftop details and small fantastic animal sculptures give the district a distinct identity. Light threads use actual world coordinates to join living ofrendas to Afterlife welcome locations; candle/offer interactions strengthen their glow. No additional point lights are used.

## PC verification limit

Shared Chrome opened on the desktop. Browser navigation failed with `Browser Use could not read requirements`. Native keyboard fallback failed with `AT-SPI provider with process ID 5228 is unavailable for X11 window 29360131; registry reported 0 provider connections`. Therefore no successful interactive PC playtest, audible playback check or real-GPU frame rate is claimed. Unit/component and headless geometry verification cover the player state machine, song order, paused/buffering time, seeking, portal aperture and continuous camera paths.
