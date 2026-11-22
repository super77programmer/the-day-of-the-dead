import { groupRoster } from './data.mjs';

/** Class 10E's required stations, in the order the guide can walk through town. */
export const classroomRoute = [
  { id: 'culture', stop: 'threshold', subject: 'Social Studies', title: 'A celebration across borders', speaker: groupRoster[6].name },
  { id: 'story', stop: 'home', subject: 'English', title: 'The Lantern on the Marigold Bridge', speaker: groupRoster[0].name },
  { id: 'design', stop: 'playroom', subject: 'ICT', title: 'From artwork to game disc', speaker: groupRoster[5].name },
  { id: 'math', stop: 'playroom', subject: 'Mathematics', title: 'Drive the six-function bridge', speaker: `${groupRoster[3].name} & ${groupRoster[1].name}` },
  { id: 'production', stop: 'celebration', subject: 'Foreign Languages', title: 'Two stories from the town', speaker: 'French and German teams' },
  { id: 'chemistry', stop: 'workshop', subject: 'Chemistry', title: 'What holds a bone together?', speaker: groupRoster[4].name },
  { id: 'rhetoric', stop: 'kitchen', subject: 'English & Arabic', title: 'Make the case for the game', speaker: `${groupRoster[2].name} & ${groupRoster[5].name}` },
  { id: 'anatomy', stop: 'graves', subject: 'Biology', title: 'How the body moves', speaker: groupRoster[4].name },
  { id: 'reflection', stop: 'garden', subject: 'Project review', title: 'What we made and learned', speaker: 'The whole group' },
];

const key = 'dia-classroom-route-v1';

export function createClassroomProgress(storage) {
  let completed = 0;
  try {
    const saved = Number(storage?.getItem(key));
    if (Number.isInteger(saved) && saved >= 0 && saved <= classroomRoute.length) completed = saved;
  } catch { /* a private visit can still finish in memory */ }

  function save(value) {
    completed = value;
    try { storage?.setItem(key, String(completed)); } catch { /* keep the in-memory progress */ }
  }

  return {
    get completed() { return completed; },
    get next() { return classroomRoute[completed]; },
    finish(id) {
      if (classroomRoute[completed]?.id !== id) return false;
      save(completed + 1);
      return true;
    },
    restart() { save(0); },
  };
}
