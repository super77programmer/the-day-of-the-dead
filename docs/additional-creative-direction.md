ADDITIONAL CREATIVE AND TECHNICAL DIRECTION

Treat the two worlds as parts of one living system.

1. CROSS-WORLD CAUSE AND EFFECT

Create visible relationships between actions in the Living World and changes in the Afterlife.

Examples:
- Lighting a candle strengthens a corresponding light in the Afterlife.
- Placing marigold petals makes part of the portal route bloom.
- Examining a family photograph reveals or summons the remembered person connected to it.
- Music performed in one world can be faintly heard or visually echoed in the other.
- Completing an offering changes an Afterlife resident’s dialogue, animation, or surroundings.

Keep these reactions meaningful and readable. Avoid turning every decoration into a collectible.

2. PORTAL TRANSITION

Build the portal as a continuous emotional sequence rather than a teleport.

The transition should include:
- A clear point of approach and visual invitation.
- Gradual changes in sound, color, particles, gravity, and architecture.
- Brief glimpses of the destination before fully crossing.
- Smooth preservation of camera direction and player movement.
- A readable landing space with no immediate UI interruption.
- A reversible return journey that feels related but not identical.
- Safe recovery when the sequence is paused, cancelled, interrupted, or entered from an unexpected position.

Avoid sudden camera snapping, long loss of control, opaque loading screens, and unexplained coordinate jumps.

3. AFTERLIFE DISTRICT IDENTITY

Give every district a recognizable purpose, silhouette, color family, sound, residents, and activity.

Potential districts:
- Arrival and remembrance customs.
- Marigold market and flower workshops.
- Music and dance plaza.
- Alebrije makers’ quarter.
- Rooftop neighborhood for remembered families.
- Canal or waterfall promenade.
- Quiet archive of names and photographs.
- Overlook connecting visually to the cemetery below.

Each district should contain at least one meaningful interaction and one memorable visual landmark. Interiors should reveal something unavailable from the street.

4. NPC MEMORY AND REACTIONS

Give important NPCs a small state machine:
- Initial greeting.
- Reaction to the player’s recent action.
- Follow-up conversation.
- Acknowledgment after completing a related activity.
- A short cooldown before repeating dialogue.

NPCs should notice nearby music, offerings, the portal opening, celebrations, and the player returning from another world. Use gaze, gestures, body orientation, and movement before adding more dialogue.

Prevent greetings through walls, across floors, behind counters, or outside the NPC’s intended area.

5. GUIDANCE WITHOUT UI CLUTTER

Use the world itself to guide the player:
- Marigold petals for important routes.
- Warm light around interactable characters.
- Music and crowd direction near celebrations.
- Architectural framing and landmarks for navigation.
- Subtle companion behavior when the player appears lost.

Reserve explicit markers for accessibility or optional guidance. Let players disable guidance without losing access to content.

6. CAMERA COMFORT

Audit every guided camera segment for:
- Sudden yaw changes.
- Clipping through walls or roofs.
- Excessive speed indoors.
- Low ceilings and narrow doors.
- Poor sight lines after control returns.
- Motion sickness caused by simultaneous rotation and vertical movement.

Prefer paths with anticipatory turns. Slow down before entrances, landings, and focal moments. Never return control while the camera is facing a wall.

7. PERFORMANCE BUDGETS

Establish budgets per representative view, with special attention to Arrival:
- Visible draw submissions.
- Visible triangles.
- Shadow-casting lights and objects.
- Transparent particle layers.
- Texture memory.
- Animation and NPC update cost.
- Main-thread frame time and GPU frame time.

Optimize initial Arrival by loading or activating districts in stages. Merge small static props by material and culling zone. Pause distant NPC logic. Avoid creating one enormous batch that defeats spatial culling.

Measure before and after every major optimization.

8. AUDIO EXPERIENCE

Verify the two bundled recordings using their real duration and playback state.

Required behaviors:
- Correct song order and world association.
- No overlapping playback.
- Pause, resume, seek, tab switching, and autoplay rejection work safely.
- Visual reactions use the media clock rather than a separate timer.
- Ambient sound and effects duck gently around the music.
- Returning from the background does not cause a burst, restart, or timing jump.
- Built-in narration remains absent.

Provide visible Play controls whenever autoplay is blocked.

9. ACCESSIBILITY AND INPUT

Support:
- Keyboard and mouse.
- Touch controls.
- Reduced motion.
- Adjustable look sensitivity.
- Subtitles or text equivalents for meaningful audio.
- High-contrast interaction prompts.
- Focus trapping and Escape behavior in menus.
- A way to recover if the player becomes stuck.
- A manual graphics-quality option independent of automatic quality.

Test at laptop size, phone landscape, and browser zoom.

10. SAVE AND RECOVERY

Persist:
- Current world and safe position.
- Completed activities.
- Discovered destinations.
- Settings and accessibility choices.
- Music state only when restoring it will not violate autoplay rules.

Never restore the player inside a portal animation, wall, locked room, or moving camera sequence. Use named safe checkpoints.

11. VISUAL POLISH

Focus on composition before adding more objects.

Improve:
- Contact between characters and the ground.
- Consistent object scale.
- Doorway and stair clearance.
- Light sources that visibly explain the lighting.
- Foreground, middle-ground, and background separation.
- District silhouettes visible from a distance.
- Controlled bloom that preserves readable faces and text.
- Reduced visual noise around interaction points.

Do not solve empty spaces by scattering unrelated props.

12. PLAYTEST LOOP

Perform repeated playthroughs with different intentions:
- First-time visitor following guidance.
- Free explorer ignoring the expected route.
- Player who repeatedly enters and exits interiors.
- Player interrupting every guided sequence.
- Player using poor graphics settings or a small window.
- Returning player restoring saved progress.
- Player who refuses or cannot start audio.

For every problem found, record:
- Exact location and reproduction steps.
- Expected and actual behavior.
- Performance evidence where relevant.
- Screenshot or recording.
- Fix and regression check.

Do not merge or deploy until the complete PC browser journey has been played successfully and the evidence is attached to the pull request.