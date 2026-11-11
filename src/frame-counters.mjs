/** Count the entire composed frame, including scene, shadow and postprocessing passes. */
export function renderWithFrameCounters(info, render) {
  const autoReset = info.autoReset;
  info.autoReset = false;
  info.reset();
  try {
    return render();
  } finally {
    info.autoReset = autoReset;
  }
}
