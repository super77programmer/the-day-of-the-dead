import { groupRoster } from './data.mjs';

/** Class 10E's exhibit catalog, including archived lessons available on demand. */
export const classroomRoute = [
  { id: 'culture', stop: 'threshold', subject: 'Social Studies', title: 'A celebration across borders', speaker: groupRoster[6].name },
  { id: 'story', stop: 'home', subject: 'English', title: 'The Lantern on the Marigold Bridge', speaker: groupRoster[0].name },
  { id: 'design', stop: 'playroom', subject: 'ICT', title: 'From artwork to game disc', speaker: groupRoster[5].name },
  { id: 'math', stop: 'playroom', subject: 'Mathematics', title: 'Drive the six-function bridge', speaker: `${groupRoster[3].name} & ${groupRoster[1].name}` },
  { id: 'production', stop: 'celebration', subject: 'Foreign Languages', title: 'Two stories from the town', speaker: 'French and German teams' },
  { id: 'chemistry', stop: 'workshop', subject: 'Chemistry', title: 'What holds a bone together?', speaker: groupRoster[4].name },
  { id: 'rhetoric', stop: 'kitchen', subject: 'English', title: 'Make the case for the game', speaker: `${groupRoster[2].name} & ${groupRoster[5].name}` },
  { id: 'anatomy', stop: 'graves', subject: 'Biology', title: 'How the body moves', speaker: groupRoster[4].name },
  { id: 'reflection', stop: 'garden', subject: 'Project review', title: 'What we made and learned', speaker: 'The whole group' },
];

export const requiredClassroomRoute = classroomRoute.filter(station => station.id !== 'story' && station.id !== 'rhetoric');
const legacyKey = 'dia-classroom-route-v1';
const currentKey = 'dia-classroom-route-v2';

export function createClassroomProgress(storage, { requiredOnly = false } = {}) {
  const route = requiredOnly ? requiredClassroomRoute : classroomRoute;
  const key = requiredOnly ? currentKey : legacyKey;
  let completed = 0;
  try {
    const saved = storage?.getItem(key);
    if (saved != null) {
      const count = Number(saved);
      if (Number.isInteger(count) && count >= 0 && count <= route.length) completed = count;
    } else if (requiredOnly) {
      const prior = Number(storage?.getItem(legacyKey));
      if (Number.isInteger(prior) && prior >= 0 && prior <= classroomRoute.length) {
        const visited = new Set(classroomRoute.slice(0, prior).map(station => station.id));
        completed = route.filter(station => visited.has(station.id)).length;
      }
    }
  } catch { /* a private visit can still finish in memory */ }

  function save(value) {
    completed = value;
    try { storage?.setItem(key, String(completed)); } catch { /* keep the in-memory progress */ }
  }

  return {
    get completed() { return completed; },
    get next() { return route[completed]; },
    finish(id) {
      if (route[completed]?.id !== id) return false;
      save(completed + 1);
      return true;
    },
    restart() { save(0); },
  };
}
