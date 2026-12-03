// WebGL context loss/restore wiring shared by the 3D game modes.
// Returns a detach() function so disposal can remove both listeners.

/**
 * @param {EventTarget|null|undefined} canvas WebGL canvas (renderer.domElement).
 * @param {{onLost?:()=>void, onRestored?:()=>void}} handlers
 * @returns {() => void} detach
 */
export function attachContextRecovery(canvas, { onLost, onRestored } = {}) {
  if (!canvas || typeof canvas.addEventListener !== 'function') return () => {};
  const lost = (event) => {
    // Without preventDefault the browser will not offer a restore.
    event?.preventDefault?.();
    onLost?.();
  };
  const restored = () => onRestored?.();
  canvas.addEventListener('webglcontextlost', lost, false);
  canvas.addEventListener('webglcontextrestored', restored, false);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost, false);
    canvas.removeEventListener('webglcontextrestored', restored, false);
  };
}
