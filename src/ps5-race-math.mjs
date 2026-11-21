import { graphSegments } from './learning-trail.mjs';

export const raceRoad = Object.freeze({ width: 10.6, tileLength: 24, laneCentres: [-2.9, 0, 2.9] });
export const raceJump = Object.freeze({ duration: 0.86, peakHeight: 2.8 });

export function raceJumpHeight(seconds) {
  const u = Math.max(0, Math.min(1, seconds / raceJump.duration));
  return 4 * raceJump.peakHeight * u * (1 - u);
}

export function measureBridge(distance) {
  const x = Math.max(0, Math.min(raceRoad.tileLength, distance));
  const piece = graphSegments.find(segment => x <= segment.hi) ?? graphSegments[graphSegments.length - 1];
  return { x, height: piece.at(x), piece };
}

export const jumpSamples = Array.from({ length: 5 }, (_, i) => {
  const seconds = raceJump.duration * i / 4;
  return { seconds, height: raceJumpHeight(seconds) };
});
