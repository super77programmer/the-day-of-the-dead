// Walk short connections. A long leg gets a scene transition so the next
// subject can open promptly, including on a slow renderer.
export function classroomArrival(distance, { now, sceneReady, motion, direct }) {
  if (!sceneReady || !motion || direct || distance < .05) return { kind: 'now' };
  if (distance > 16) return { kind: 'cut' };
  return { kind: 'walk', deadline: now + 6500 };
}
