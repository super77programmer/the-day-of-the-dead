/** These masters have open captions in their pixels. Keep controls below the frame. */
export function bindCinemaFilm(root: HTMLElement, filmName = 'French interview') {
  const video = root.querySelector('video')!;
  const controls = root.querySelector<HTMLElement>('[data-film-controls]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-film-play]')!;
  const seek = root.querySelector<HTMLInputElement>('[data-film-seek]')!;
  const clock = root.querySelector<HTMLOutputElement>('[data-film-clock]')!;
  const mute = root.querySelector<HTMLButtonElement>('[data-film-mute]')!;
  const full = root.querySelector<HTMLButtonElement>('[data-film-fullscreen]')!;
  const status = root.querySelector<HTMLElement>('[data-film-status]')!;

  const time = (s: number) => {
    const seconds = Number.isFinite(s) ? Math.floor(s) : 0;
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const sync = () => {
    const canSeek = Number.isFinite(video.duration) && video.duration > 0;
    play.textContent = video.paused ? 'Play' : 'Pause';
    seek.disabled = !canSeek;
    seek.max = String(canSeek ? video.duration : 0);
    seek.value = String(video.currentTime);
    seek.setAttribute('aria-valuetext', `${time(video.currentTime)} of ${time(video.duration)}`);
    clock.value = `${time(video.currentTime)} / ${time(video.duration)}`;
    mute.textContent = video.muted ? 'Unmute' : 'Mute';
    full.textContent = document.fullscreenElement === root ? 'Exit full screen' : 'Full screen';
  };
  play.onclick = async () => {
    if (!video.paused) { video.pause(); return; }
    status.hidden = true;
    try { await video.play(); }
    catch { status.textContent = `The ${filmName} could not start. Try Play again.`; status.hidden = false; }
  };
  seek.oninput = () => {
    if (!seek.disabled) video.currentTime = seek.valueAsNumber;
  };
  mute.onclick = () => { video.muted = !video.muted; sync(); };
  full.hidden = !document.fullscreenEnabled || !root.requestFullscreen;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      status.textContent = 'Full screen is unavailable. You can still watch here.';
      status.hidden = false;
    }
  };
  for (const event of ['play', 'pause', 'ended', 'loadedmetadata', 'durationchange', 'timeupdate', 'volumechange', 'seeked'])
    video.addEventListener(event, sync);
  document.addEventListener('fullscreenchange', sync);
  video.addEventListener('error', () => {
    status.textContent = `The ${filmName} could not be loaded.`;
    status.hidden = false;
  });
  video.controls = false;
  controls.hidden = false;
  sync();
}
