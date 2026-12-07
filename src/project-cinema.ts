import {classroomInterviewSources,frenchInterviewPoster,germanComicFilmPoster,germanComicFilmSources} from './language-films.mjs';

const films = {
 fr: {label:'Français',title:'Le Jour des morts',kind:'Animated interview'},
 de: {label:'Deutsch',title:'Eine Zitrone für Oma',kind:'Comic bonus film'},
 group: {label:'Group film',title:'Paths of Remembrance',kind:'Class presentation'},
};
type Film = keyof typeof films;

export function projectCinemaHTML(){
 return `<div class="language-film-choices" role="group" aria-label="Choose a film">
  ${Object.entries(films).map(([id,film])=>`<button type="button" data-language-film="${id}" aria-pressed="false"><strong>${film.label}</strong><span>${film.kind}</span></button>`).join('')}
 </div>
 <div class="language-film-frame">
  <p id="language-film-title">Choose a film</p>
  <div id="group-film-picker" hidden><label for="group-film-file">Open your group’s finished video</label><input id="group-film-file" type="file" accept="video/*,.mp4,.webm,.mov"><p>The file plays from this device and is never uploaded.</p></div>
  <video id="language-theatre-video" class="language-theatre-video" controls playsinline preload="none" hidden></video>
  <p id="language-film-status" role="status"></p>
 </div>
 <p>The French interview and German comic film are separate from the student speaking assignment.</p>
 <p><a href="/project/french-interview.pdf" target="_blank" rel="noreferrer">French script</a> · <a href="/project/german-interview.pdf" target="_blank" rel="noreferrer">German comic &amp; script</a> · <a href="/project/group-recording-pack.pdf" target="_blank" rel="noreferrer">Group recording guide</a></p>`;
}

export function bindProjectCinema(root:HTMLElement,showOnScreen:(video:HTMLVideoElement|null)=>void){
 const video=root.querySelector<HTMLVideoElement>('video')!;
 const title=root.querySelector<HTMLElement>('#language-film-title')!;
 const status=root.querySelector<HTMLElement>('#language-film-status')!;
 const picker=root.querySelector<HTMLElement>('#group-film-picker')!;
 const input=root.querySelector<HTMLInputElement>('#group-film-file')!;
 const choices=[...root.querySelectorAll<HTMLButtonElement>('[data-language-film]')];
 let selection:Film|undefined,localURL:string|undefined,revision=0;
 function clearPlayer(){
  revision++;
  video.pause();
  showOnScreen(null);
  video.removeAttribute('src');video.removeAttribute('poster');video.replaceChildren();video.load();video.hidden=true;
  if(localURL)URL.revokeObjectURL(localURL);
  localURL=undefined;
 }
 function startPlayer(){
  const token=revision;
  video.hidden=false;video.setAttribute('aria-label',title.textContent??'Project film');
  showOnScreen(video);
  status.textContent='Loading film…';
  video.load();
  void video.play().catch(()=>{
   if(token===revision&&!video.error)status.textContent='Press Play to start the film.';
  });
 }
 function choose(id:Film){
  if(selection===id)return;
  clearPlayer();selection=id;
  choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.languageFilm===id)));
  title.textContent=films[id].title;picker.hidden=id!=='group';status.textContent='';
  input.value='';
  if(id==='group'){input.focus();return;}
  video.poster=id==='de'?germanComicFilmPoster:frenchInterviewPoster;
  video.innerHTML=id==='de'?germanComicFilmSources():classroomInterviewSources(id);
  startPlayer();
 }
 choices.forEach(button=>button.onclick=()=>choose(button.dataset.languageFilm as Film));
 input.onchange=()=>{
  const file=input.files?.[0];if(!file||selection!=='group')return;
  clearPlayer();
  if(!file.type.startsWith('video/')&&!(!file.type&&/\.(mp4|webm|mov)$/i.test(file.name))){
   status.textContent='Choose a video file such as MP4 or WebM.';return;
  }
  localURL=URL.createObjectURL(file);video.src=localURL;startPlayer();
 };
 video.onplay=()=>{status.textContent='Playing on the cinema screen.';};
 video.onended=()=>{status.textContent='Film finished. Replay it or choose another.';};
 video.onerror=()=>{if(!video.hidden)status.textContent=selection==='group'?'This browser could not open that file. Try an MP4 with H.264 video and AAC audio.':'The interview could not play. Open its script using the link below.';};
 return ()=>{selection=undefined;clearPlayer();input.value='';};
}
