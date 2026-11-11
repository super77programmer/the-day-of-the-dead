# Resident behavior and journey audit

This release improves residents across both worlds while preserving free exploration, optional questions, the complete music tour, local recordings, and the group's own spoken presentation.

## Living World

- Thirty pedestrians share bounded routines: short errands, individual pauses, brief greetings, conversations, yielding, and turning back when a route is blocked. The two avenue walkers now use the same system as their crossing neighbors.
- Movement sweeps the complete body envelope against actual town collision geometry. Furniture counts as an obstacle; ceilings and unrelated floors do not. Neighbor spacing and visitor personal space are checked before movement. A blocked resident turns back rather than endlessly walking in place.
- Greetings finish even if the visitor stays nearby. Floor checks prevent greetings from downstairs; eye-height line-of-sight checks prevent greetings through walls. Neighbors can look around and blink independently, while seated residents remain anchored to their furniture.
- Gait advances with distance walked. Music seeks, time rewinds, long frames, and offscreen intervals cannot teleport a pedestrian. Motion disabled freezes poses.
- Separate resident collision bounds track their current positions for free walking. Buildings retain their own static geometry. The existing street crowd still uses six instanced draws.

## Concrete problems fixed

The workshop errand path previously passed through a house and patio wall. It now follows clear paving. Safe spawn recovery also updates the rendered model immediately, before animation starts.

Indefinite visitor greetings and unsynchronized avenue pedestrians were replaced with finite, shared routines. Body envelopes include actual waving-hand and foot vertices, rather than testing only a small point around the torso.

## World of the Dead

Five articulated shopkeepers—Luz, Elena, Marisol, Inés, and Mateo—have individual roles, head attention, brief greetings, and small work gestures. Their bodies remain behind their counters. Optional bilingual conversations offer two topics per character; they require no microphone, generated speech, or external AI service.

The six terrace citizens now greet briefly and return to idle. Parade figures have evenly separated offsets, and the dancers occupy a clear inner area. Free walking respects citizens, dancers, parade figures, shopkeepers, and the loved one.

## Verification

Automated tests simulate all 30 living pedestrians for ten minutes against the full town's static geometry and anchored-resident bounds, with changing visitors, upstairs encounters, and repeated interruptions. Every pedestrian must travel meaningfully, remain clear of obstacles, and preserve neighbor spacing. Additional tests cover blocked routes, opposing walkers, unsafe initial placement, pause/seek behavior, and wall visibility.

Geometry tests inspect actual animated body vertices during greetings, shopkeeper body parts against countertops and walls, and all seven parade figures against one another, four dancers, and the stage for a complete lap. The floor-overlap audit excludes tagged character body parts: rotated shoes are not floor surfaces.

PC visual performance and audible playtesting remain unverified because the managed preview relay and shared-browser controls failed in this environment. Geometry and simulation tests do not establish a real-device frame rate or a visual playthrough.
