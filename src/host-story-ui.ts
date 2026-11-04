import {hostStories} from './guide-stories';
import {createRecordedNarration} from './recorded-narration.mjs';
import manifest from './narration-manifest.json';
import './host-story.css';

/** Non-modal bilingual transcript with an authored, recorded English narration. */
export function createHostStoryUI(options:{mount:HTMLElement;prepare:()=>void;speaking:(id:string,active:boolean)=>void;closed:()=>void}){
 const panel=document.createElement('section');panel.id='host-story';panel.hidden=true;panel.setAttribute('aria-labelledby','host-story-title');
 panel.innerHTML='<button id="host-close" class="round-button" aria-label="Close the host story"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button><h2 id="host-story-title"></h2><p id="host-transcript"></p><div class="host-story-controls"><button id="host-play" class="text-link">Play English narration</button><label for="host-language" class="sr-only">Transcript language</label><select id="host-language"><option value="en">English</option><option value="es">Español</option></select><a id="host-source" target="_blank" rel="noreferrer">Cultural source</a></div><p id="host-status" role="status"></p>';
 options.mount.append(panel);
 const q=<T extends HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
 const play=q<HTMLButtonElement>('#host-play'),language=q<HTMLSelectElement>('#host-language'),transcript=q('#host-transcript'),status=q('#host-status');let id='',playing=false;
 const speech=createRecordedNarration({createAudio:(src:string)=>new Audio(src),onState:(state:string)=>{
  playing=state==='speaking'||state==='loading';panel.dataset.state=state;play.textContent=playing?'Stop narration':'Play English narration';play.setAttribute('aria-pressed',String(playing));
  status.textContent=state==='unavailable'?'The recording could not play. You can read the complete story above.':state==='loading'?'Loading the narration…':state==='speaking'?'Recorded English narration · bilingual transcript':'English narration · English / Español transcript';
  options.speaking(id,state==='speaking');
 }});
 function render(){const story=hostStories[id];if(!story)return;const spanish=language.value==='es';q('#host-story-title').textContent=spanish?story.spanishTitle:story.title;transcript.textContent=spanish?story.es:story.en;transcript.lang=spanish?'es':'en';q<HTMLAnchorElement>('#host-source').href=story.source;play.hidden=!manifest[id as keyof typeof manifest];if(play.hidden)status.textContent='Written guidance · English / Español';}
 function cancel(){speech.stop();panel.hidden=true;}
 function listen(){options.prepare();speech.play(manifest[id as keyof typeof manifest]?.src??'');}
 play.onclick=()=>playing?speech.stop():listen();
 language.onchange=()=>{speech.stop();render();};
 q('#host-close').onclick=()=>{cancel();options.closed();};
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cancel();options.closed();}});
 return {get open(){return !panel.hidden;},cancel,show(chapter:string){if(!hostStories[chapter])return;options.prepare();cancel();id=chapter;language.value='en';render();panel.hidden=false;if(!play.hidden){listen();play.focus({preventScroll:true});}else{q<HTMLButtonElement>('#host-close').focus({preventScroll:true});}}};
}
