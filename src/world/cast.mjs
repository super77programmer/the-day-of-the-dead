// Tour cast data: real-team characters in the 24-stop tour.
// Names only, no surnames, no photos or likeness. English only, original lines.
// Pure data, no DOM, no THREE, so node --test can import it directly.
// Stop ids and order match src/world/journey.mjs `stops` (24 stops).
// Manual stops follow TOUR_BRIEF.md section 5c (Dot list): #1, #2, #6, #7,
// #10, #11, #13, #17, #20, #24. Section 3 list is a subset of this set.
// Maths gate (#8 west-study) is not a listen stop: Continue needs play or assist.
// Final stop (#24 garden) is manual and offers Finish Tour.

export const CAST = Object.freeze({
  ahmad: Object.freeze({ name: 'Ahmad', role: 'tourist' }),
  mokhless: Object.freeze({ name: 'Mokhless', role: 'tour guide' }),
  sara: Object.freeze({ name: 'Sara', role: 'reporter (French/German)' }),
  maya: Object.freeze({ name: 'Maya', role: 'decor, ofrendas and altars' }),
  omar: Object.freeze({ name: 'Omar', role: 'skeleton and chemistry expert' }),
  malek: Object.freeze({ name: 'Malek', role: 'guide of the world of the dead' }),
  karim: Object.freeze({ name: 'Karim', role: 'maths game developer' }),
});

export const CAST_NAMES = Object.freeze(Object.values(CAST).map(c => c.name));

export const MANUAL_STOP_IDS = Object.freeze([
  'threshold',
  'street',
  'family',
  'playroom',
  'celebration',
  'plazuela',
  'crossing',
  'kitchen',
  'cemetery',
  'garden',
]);

// One entry per stop, in tour order. `tourist` is always Ahmad (the player).
// `speaker` is the person who speaks `line` to the tourist at that stop.
// ICT (#7 playroom) has no cast member: speaker is the generic "Kids".
// English presenter (#24 garden) is unassigned: generic "Presenter".
export const TOUR_CAST = Object.freeze([
  { stopId: 'threshold', stopNumber: 1, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'Welcome to the town. I will walk with you, and we will stop at each place to listen before we go on.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'street', stopNumber: 2, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'Here is our festival brochure. Open it with me and see how the celebration began and why families gather.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'home', stopNumber: 3, speaker: 'Maya', speakerRole: 'decor, ofrendas and altars', tourist: 'Ahmad', line: 'Come in. I will show you how we make a home feel ready for guests and for remembering.', manual: false, continueAfter: 'immediate' },
  { stopId: 'music-salon', stopNumber: 4, speaker: 'Host', speakerRole: 'host', tourist: 'Ahmad', line: 'Music fills this room. Take a moment to look around before we move to the next door.', manual: false, continueAfter: 'immediate' },
  { stopId: 'hearth-parlor', stopNumber: 5, speaker: 'Host', speakerRole: 'host', tourist: 'Ahmad', line: 'This quiet corner is for stories. We will pause here, then continue when you are ready.', manual: false, continueAfter: 'immediate' },
  { stopId: 'family', stopNumber: 6, speaker: 'Maya', speakerRole: 'decor, ofrendas and altars', tourist: 'Ahmad', line: 'This table is our ofrenda. Every flower, candle and photo here says: we remember you.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'playroom', stopNumber: 7, speaker: 'Kids', speakerRole: 'kids (ICT stop, no cast member)', tourist: 'Ahmad', line: 'Hi! Come play with us. When you are ready, press Continue and we will keep going together.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'west-study', stopNumber: 8, speaker: 'Karim', speakerRole: 'maths game developer', tourist: 'Ahmad', line: 'I build games from real things. Watch how a cart and a marigold become objects you can play with.', manual: false, continueAfter: 'play-or-assist', gate: 'maths' },
  { stopId: 'overlook', stopNumber: 9, speaker: 'Host', speakerRole: 'host', tourist: 'Ahmad', line: 'This is a shared room for resting and talking. Nothing is required here, just look around.', manual: false, continueAfter: 'immediate' },
  { stopId: 'celebration', stopNumber: 10, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'The courtyard is full of colour and sound. We will stop here and listen together.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'plazuela', stopNumber: 11, speaker: 'Sara', speakerRole: 'reporter (French/German)', tourist: 'Ahmad', line: 'Bonjour! I am a reporter. May I ask you a few questions about your trip for my story?', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'plaza', stopNumber: 12, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'Follow the procession with me. We walk slowly so everyone can stay together.', manual: false, continueAfter: 'immediate' },
  { stopId: 'crossing', stopNumber: 13, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'These marigolds light the way. We will cross together and then continue on the other side.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'market', stopNumber: 14, speaker: 'Sara', speakerRole: 'reporter (French/German)', tourist: 'Ahmad', line: 'Hallo! I am reporting from the market. Tell me, what have you seen so far?', manual: false, continueAfter: 'immediate' },
  { stopId: 'artisan-courtyard', stopNumber: 15, speaker: 'Artisan', speakerRole: 'artisan', tourist: 'Ahmad', line: 'We make flowers from paper here. Look closely at the colours and the careful work.', manual: false, continueAfter: 'immediate' },
  { stopId: 'workshop', stopNumber: 16, speaker: 'Artisan', speakerRole: 'artisan', tourist: 'Ahmad', line: 'Every petal is cut and shaped by hand. This is how our street stays bright.', manual: false, continueAfter: 'immediate' },
  { stopId: 'kitchen', stopNumber: 17, speaker: 'Oma', speakerRole: 'grandmother (comic character)', tourist: 'Ahmad', line: 'Sit with me in the kitchen. I will tell you a short story about a lemon and a grandmother.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'preparation', stopNumber: 18, speaker: 'Maya', speakerRole: 'decor, ofrendas and altars', tourist: 'Ahmad', line: 'We are decorating the home now. Each colour and light has a meaning for our family.', manual: false, continueAfter: 'immediate' },
  { stopId: 'avenue', stopNumber: 19, speaker: 'Mokhless', speakerRole: 'tour guide', tourist: 'Ahmad', line: 'This neighbourhood is where families live and gather. We will walk through and then go on.', manual: false, continueAfter: 'immediate' },
  { stopId: 'cemetery', stopNumber: 20, speaker: 'Omar', speakerRole: 'skeleton and chemistry expert', tourist: 'Ahmad', line: 'Here we study bones and how they hold us up. Press the skeleton and explore each part.', manual: true, continueAfter: 'listen-or-12s' },
  { stopId: 'tomb', stopNumber: 21, speaker: 'Malek', speakerRole: 'guide of the world of the dead', tourist: 'Ahmad', line: 'Beyond this gate is the world of the dead. I will guide you and tell you what you will see.', manual: false, continueAfter: 'immediate' },
  { stopId: 'tombs', stopNumber: 22, speaker: 'Maya', speakerRole: 'decor, ofrendas and altars', tourist: 'Ahmad', line: 'These side altars hold candles and photos. Each one is a small promise to remember.', manual: false, continueAfter: 'immediate' },
  { stopId: 'graves', stopNumber: 23, speaker: 'Malek', speakerRole: 'guide of the world of the dead', tourist: 'Ahmad', line: 'Among these memories, the dead are not far. Listen, and we will walk on together.', manual: false, continueAfter: 'immediate' },
  { stopId: 'garden', stopNumber: 24, speaker: 'Presenter', speakerRole: 'presenter (unassigned)', tourist: 'Ahmad', line: 'Thank you for visiting. Our group video is ready, and the Finish Tour button will end the tour.', manual: true, continueAfter: 'finish-tour', finish: true },
]);

const byId = new Map(TOUR_CAST.map(c => [c.stopId, c]));

export function castForStop(stopId) {
  return byId.get(stopId) ?? null;
}

export function isManualStop(stopId) {
  return MANUAL_STOP_IDS.includes(stopId);
}

export function nextStopId(stopId) {
  const i = TOUR_CAST.findIndex(c => c.stopId === stopId);
  if (i < 0 || i >= TOUR_CAST.length - 1) return null;
  return TOUR_CAST[i + 1].stopId;
}

export function firstStopId() {
  return TOUR_CAST[0]?.stopId ?? null;
}

export function lastStopId() {
  return TOUR_CAST[TOUR_CAST.length - 1]?.stopId ?? null;
}

// Dead-end check: returns true if the visitor can leave this stop.
// - manual: after narration ends or 12 s (audio failure never blocks)
// - maths gate: after playing to the finish, or via assist (3 fails / 4 min)
// - final: via Finish Tour (works even if the video fails)
// - others: Continue is immediate
export function canContinue(stopId, state = {}) {
  const entry = castForStop(stopId);
  if (!entry) return false;
  if (entry.finish) return state.finishTour === true || state.videoFailed === true || state.finished === true;
  if (entry.gate === 'maths') return state.playedToFinish === true || state.assist === true || state.loadFailed === true;
  if (entry.manual) return state.listened === true || state.timedOut === true || state.audioFailed === true;
  return true;
}

// Walk the whole tour from the first stop using only allowed actions.
// Returns the visited stop ids, or null if the tour dead-ends.
export function walkTour() {
  const visited = [];
  let current = firstStopId();
  const seen = new Set();
  while (current) {
    if (seen.has(current)) return null;
    seen.add(current);
    visited.push(current);
    const entry = castForStop(current);
    let ok = false;
    if (entry.finish) ok = canContinue(current, { finishTour: true });
    else if (entry.gate === 'maths') ok = canContinue(current, { assist: true });
    else if (entry.manual) ok = canContinue(current, { listened: true });
    else ok = canContinue(current, {});
    if (!ok) return null;
    current = nextStopId(current);
  }
  return visited;
}
