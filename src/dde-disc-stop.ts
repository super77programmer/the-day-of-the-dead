import { ddeDiscArtwork, ddeDiscProject } from './dde-disc-assets';
import './dde-disc-stop.css';

export function mountDdeDiscStop(
  mount: HTMLElement,
  { reducedMotion, play, walk }: { reducedMotion: boolean; play: () => void; walk: () => void },
) {
  mount.innerHTML = `
    <div class="dde-disc-shell">
      <header>
        <p>DDE Playroom</p>
        <h2 id="dde-disc-title">The Day of the Dead</h2>
      </header>
      <div class="dde-disc-scene" data-disc-state="ready" aria-hidden="true">
        <div class="dde-shelf"></div>
        <div class="dde-console"><div class="dde-console-core"></div><div class="dde-slot"></div></div>
        <div class="dde-disc"><div class="dde-disc-rim"></div><div class="dde-disc-face"></div></div>
        <div class="dde-console-lip"></div>
      </div>
      <p class="dde-disc-prompt" role="status">Pick up the game disc beside the console.</p>
      <div class="dde-disc-actions">
        <button type="button" class="primary-button" data-disc-action>Pick up disc</button>
        <button type="button" class="quiet-button" data-disc-skip>Skip disc and open math</button>
        <button type="button" class="quiet-button" data-disc-walk>Return to walking</button>
      </div>
    </div>`;
  const scene = mount.querySelector<HTMLElement>('.dde-disc-scene')!;
  const disc = scene.querySelector<HTMLElement>('.dde-disc')!;
  const prompt = mount.querySelector<HTMLElement>('.dde-disc-prompt')!;
  const action = mount.querySelector<HTMLButtonElement>('[data-disc-action]')!;
  const skip = mount.querySelector<HTMLButtonElement>('[data-disc-skip]')!;
  const walking = mount.querySelector<HTMLButtonElement>('[data-disc-walk]')!;
  if (ddeDiscArtwork) {
    scene.querySelector<HTMLElement>('.dde-disc-face')!.style.setProperty('--disc-art', `url("${ddeDiscArtwork}")`);
  }
  if (ddeDiscProject) {
    const download = document.createElement('a');
    download.className = 'dde-project-download';
    download.href = ddeDiscProject;
    download.download = 'PS5_Disc_The_Day_of_the_Dead.xcf';
    download.textContent = 'Download editable GIMP project';
    mount.querySelector('.dde-disc-shell')!.append(download);
  }

  scene.classList.toggle('dde-reduced-motion', reducedMotion);
  let finished = false;
  function finish(next: () => void) {
    if (finished) return;
    finished = true;
    next();
  }

  action.onclick = async () => {
    if (scene.dataset.discState === 'ready') {
      scene.dataset.discState = 'held';
      prompt.textContent = ddeDiscArtwork
        ? 'The front shows a lantern-lit city, marigolds and a white PS5 band. Insert the disc when you’re ready.'
        : 'The disc is ready. Insert it to open the DDE game and math activity.';
      action.textContent = 'Insert disc';
      return;
    }
    if (scene.dataset.discState !== 'held') return;
    scene.dataset.discState = 'inserting';
    prompt.textContent = 'Loading the DDE game and math activity…';
    action.setAttribute('aria-disabled', 'true');
    if (!reducedMotion) await Promise.allSettled(disc.getAnimations().map(animation => animation.finished));
    finish(play);
  };
  skip.onclick = () => finish(play);
  walking.onclick = () => finish(walk);
  return { focus: () => action.focus({ preventScroll: true }), dispose: () => { finished = true; mount.replaceChildren(); } };
}
