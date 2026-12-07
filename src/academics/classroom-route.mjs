import { groupRoster } from './data.mjs';
import { visitorName, mokhlesName, malekName } from '../visit-cast.mjs';

const speaker = name => groupRoster.find(person => person.name === name)?.name ?? name;

/** Class 10E's required stations, in the order the guide can walk through town. */
export const classroomRoute = [
  { id: 'culture', stop: 'street', subject: 'Social Studies', title: 'A celebration across borders', speaker: speaker('Karim Hazem') },
  { id: 'story', stop: 'home', subject: 'English', title: 'The group film', speaker: visitorName },
  { id: 'math', stop: 'playroom', subject: 'Mathematics', title: 'Drive the six-function bridge', speaker: mokhlesName },
  { id: 'design', stop: 'playroom', subject: 'ICT', title: 'From artwork to game disc', speaker: malekName },
  { id: 'chemistry', stop: 'workshop', subject: 'Chemistry', title: 'What holds a bone together?', speaker: speaker('Maya Tamer') },
  { id: 'rhetoric', stop: 'kitchen', subject: 'English', title: 'Make the case for the game', speaker: speaker('Sara Kadry') },
  { id: 'production', stop: 'cemetery', subject: 'French & German · Step 4 and Step 8', title: 'Cinema de la Memoria', speaker: 'French and German teams' },
  { id: 'anatomy', stop: 'graves', subject: 'Biology', title: 'How the body moves', speaker: speaker('Maya Tamer') },
  { id: 'reflection', stop: 'garden', subject: 'Project review', title: 'What we made and learned', speaker: 'The whole group' },
];

const key = 'dia-classroom-route-v2';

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
