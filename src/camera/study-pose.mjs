/**
 * The camera a reading view hands back.
 *
 * A study takes the camera for as long as it is open: it frames its own model
 * and shows a captured backdrop of the town behind it. When it closes, the town
 * must come back *exactly* as it was found — the same position, the same
 * orientation, the same field of view — because a visitor who only asked to
 * read something must not be moved across the town by doing so.
 *
 * The old code re-derived the pose from the route when a study closed, which
 * meant the frame the visitor returned to was a *new* frame rather than the one
 * they left. That mattered most in the guided tour, where the rail re-authors
 * the camera every frame: the restore and the rail could disagree, and the
 * difference was invisible to the visitor but real.
 *
 * This module is the capture/restore arithmetic with no Three.js and no DOM, so
 * it can be unit-tested and audited headlessly. It works with anything that
 * quacks like a camera: a position with `x`/`y`/`z`, a quaternion with
 * `x`/`y`/`z`/`w`, an `fov`, and `updateProjectionMatrix()`.
 */

/**
 * Read the camera's current pose as plain numbers.
 *
 * The values are copied, never referenced: the study moves the camera while it
 * is open, and the pose the visitor left must survive that.
 */
export function captureStudyPose(camera) {
  const p = camera.position;
  const q = camera.quaternion;
  return {
    position: [p.x, p.y, p.z],
    quaternion: [q.x, q.y, q.z, q.w],
    fov: camera.fov,
  };
}

/**
 * Put a captured pose back on the camera.
 *
 * Returns false when there is nothing to restore, so a caller can tell "the
 * camera was put back" from "there was no pose".
 */
export function restoreStudyPose(camera, pose) {
  if (!pose) return false;
  const [x, y, z] = pose.position;
  const [qx, qy, qz, qw] = pose.quaternion;
  camera.position.set(x, y, z);
  camera.quaternion.set(qx, qy, qz, qw);
  camera.fov = pose.fov;
  camera.updateProjectionMatrix();
  return true;
}

/**
 * The direction the camera is looking, from its quaternion.
 *
 * Three's `getWorldDirection` reads the world matrix, which is only current
 * after a render. The quaternion is always current, so the heading can be
 * recovered the instant the study closes rather than one frame later.
 */
export function forwardFromQuaternion(quaternion) {
  const [x, y, z, w] = quaternion;
  // Rotate (0, 0, -1) by the quaternion: the camera's own forward axis.
  const tx = 2 * (y * -1 - z * 0);
  const ty = 2 * (z * 0 - x * -1);
  const tz = 2 * (x * 0 - y * 0);
  const cx = y * tz - z * ty;
  const cy = z * tx - x * tz;
  const cz = x * ty - y * tx;
  return [w * tx + cx, w * ty + cy, -1 + w * tz + cz];
}

/**
 * The heading the free-roam camera keeps beside the quaternion.
 *
 * Yaw is measured the way the world measures it — zero looks down -Z — and
 * pitch is clamped to the hemisphere so a restored camera can never be left
 * looking upside down.
 */
export function yawPitchFromForward(forward) {
  const [fx, fy, fz] = forward;
  const yaw = Math.atan2(-fx, -fz);
  const pitch = Math.asin(Math.min(1, Math.max(-1, fy)));
  return { yaw, pitch };
}

/**
 * The whole hand-back in one call: put the pose back and recover the heading.
 *
 * Returns false when there was no captured pose.
 */
export function restoreStudyPoseWithHeading(camera, pose) {
  if (!restoreStudyPose(camera, pose)) return false;
  return { ...yawPitchFromForward(forwardFromQuaternion(pose.quaternion)) };
}
