import {hostStories} from './guide-stories';
import {createRecordedNarration} from './recorded-narration.mjs';
import manifest from './narration-manifest.json';
import './host-story.css';
type Recording={src:string;text?:string;es?:{src:string;text?:string}};
const recordings:Record<string,Recording>=manifest;
/** Recorded tracks take priority; missing languages use an explicitly labelled device voice. */
export function createHostStoryUI(options:{mount:HTMLElement;prepare:()=>void;speaking:(id:string,active:boolean)=>void;closed:()=>void}){
 const panel=document.createElement('section');panel.id='host-story';panel.hidden=true;panel.setAttribute('aria-labelledby','host-story-title');
 panel.innerHTML='<button id="host-close" class="round-button" aria-label="Close the host story">×</button><h2 id="host-story-title"></h2><p id="host-transcript"></p><div class="host-story-controls"><button id="host-play" class="text-link">Play narration</button><label for="host-language" class="sr-only">Narration language</label><select id="host-language"><option value="en">English</option><option value="es">Español</option></select><a id="host-source" target="_blank" rel="noreferrer">Cultural source</a></div><p id="host-status" role="status"></p>';
 options.mount.append(panel);
 const q=<E extends HTMLElement>(selector:string)=>panel.querySelector<E>(selector)!;
 const play=q<HTMLButtonElement>('#host-play'),language=q<HTMLSelectElement>('#host-language'),transcript=q('#host-transcript'),status=q('#host-status');let id='',playing=false,voiceToken=0;
 const selectedRecording=()=>language.value==='es'?recordings[id]?.es:recordings[id];
 function state(active:boolean,message:string){playing=active;play.textContent=active?'Stop narration':'Play '+(language.value==='es'?'Spanish':'English')+' narration';play.setAttribute('aria-pressed',String(active));status.textContent=message;options.speaking(id,active);}
 const speech=createRecordedNarration({createAudio:(src:string)=>new Audio(src),onState:(value:string)=>{state(value==='speaking'||value==='loading',value==='speaking'?'Recorded narration':value==='loading'?'Loading recording…':value==='unavailable'?'Recording unavailable. Read the complete transcript above.':'Choose a language and listen.');}});
 function stop(){voiceToken++;speech.stop();if('speechSynthesis' in window)window.speechSynthesis.cancel();state(false,'Narration stopped.');}
 function render(){const story=hostStories[id];if(!story)return;const spanish=language.value==='es';q('#host-story-title').textContent=spanish?story.spanishTitle:story.title;transcript.textContent=selectedRecording()?.text||(spanish?story.es:story.en);transcript.lang=spanish?'es':'en';q<HTMLAnchorElement>('#host-source').href=story.source;play.hidden=!selectedRecording()&&!('speechSynthesis' in window);state(false,selectedRecording()?'Recorded narration available.':play.hidden?'Read the bilingual guide.':'Device voice · availability depends on installed voices.');}
 function listen(){options.prepare();const recording=selectedRecording();if(recording){speech.play(recording.src);return;}if(!('speechSynthesis' in window)){state(false,'Read the complete transcript above.');return;}const token=++voiceToken,utterance=new SpeechSynthesisUtterance(transcript.textContent||'');utterance.lang=language.value==='es'?'es-MX':'en-US';const voices=window.speechSynthesis.getVoices(),voice=voices.find(v=>v.lang.toLowerCase()===utterance.lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().startsWith(language.value));if(voice)utterance.voice=voice;utterance.rate=.94;utterance.onstart=()=>{if(token===voiceToken)state(true,'Device voice · '+utterance.lang);};utterance.onend=()=>{if(token===voiceToken)state(false,'Device narration finished.');};utterance.onerror=()=>{if(token===voiceToken)state(false,'Device voice unavailable. Read the complete transcript above.');};state(true,'Starting device voice…');window.speechSynthesis.speak(utterance);}
 function cancel(){stop();panel.hidden=true;}
 play.onclick=()=>playing?stop():listen();language.onchange=()=>{stop();render();};q('#host-close').onclick=()=>{cancel();options.closed();};panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cancel();options.closed();}});
 return {get open(){return !panel.hidden;},cancel,show(chapter:string){if(!hostStories[chapter])return;options.prepare();cancel();id=chapter;language.value='en';render();panel.hidden=false;if(!play.hidden){listen();play.focus({preventScroll:true});}else q('#host-close').focus({preventScroll:true});}};
}
