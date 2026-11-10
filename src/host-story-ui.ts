import {hostStories} from './guide-stories';
import './host-story.css';
/** Written reference cards only. The group provides all spoken narration. */
export function createHostStoryUI(options:{mount:HTMLElement;prepare:()=>void;closed:()=>void}){
 const panel=document.createElement('section');panel.id='host-story';panel.hidden=true;panel.setAttribute('aria-labelledby','host-story-title');
 panel.innerHTML='<button id="host-close" class="round-button" aria-label="Close information card">×</button><h2 id="host-story-title"></h2><p id="host-transcript"></p><div class="host-story-controls"><label for="host-language" class="sr-only">Text language</label><select id="host-language"><option value="en">English</option><option value="es">Español</option></select><a id="host-source" target="_blank" rel="noreferrer">Cultural source</a></div>';
 options.mount.append(panel);let id='';const language=panel.querySelector<HTMLSelectElement>('#host-language')!;
 function render(){const s=hostStories[id];if(!s)return;const es=language.value==='es';panel.querySelector('#host-story-title')!.textContent=es?s.spanishTitle:s.title;const text=panel.querySelector<HTMLElement>('#host-transcript')!;text.textContent=es?s.es:s.en;text.lang=es?'es':'en';panel.querySelector<HTMLAnchorElement>('#host-source')!.href=s.source;}
 function cancel(){panel.hidden=true;}language.onchange=render;panel.querySelector<HTMLButtonElement>('#host-close')!.onclick=()=>{cancel();options.closed();};panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cancel();options.closed();}});
 return{get open(){return!panel.hidden;},cancel,show(chapter:string){if(!hostStories[chapter])return;options.prepare();id=chapter;language.value='en';render();panel.hidden=false;panel.querySelector<HTMLButtonElement>('#host-close')!.focus({preventScroll:true});}};
}
