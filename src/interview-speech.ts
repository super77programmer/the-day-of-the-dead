type Turn={role:string;text:string};
type Options={language:string;turns:Turn[];voices:Record<string,SpeechSynthesisVoice|undefined>;onState:(state:{playing:boolean;paused:boolean;index:number;error?:string})=>void};
/** Device speech is visitor-controlled listening, separate from exported film audio. */
export function createInterviewSpeech(options:Options,synthesis:SpeechSynthesis|undefined=window.speechSynthesis,utterance:(text:string)=>SpeechSynthesisUtterance=text=>new SpeechSynthesisUtterance(text)){
 let playing=false,paused=false,index=0,revision=0;
 const report=(error?:string)=>options.onState({playing,paused,index,error});
 function stop(){revision++;if(playing)synthesis?.cancel();playing=paused=false;report();}
 function speak(token:number){
  if(!synthesis||token!==revision||!playing)return;
  const turn=options.turns[index];if(!turn){playing=paused=false;report();return;}
  const voice=options.voices[turn.role];if(!voice||!voice.lang.toLowerCase().startsWith(options.language.slice(0,2).toLowerCase())){stop();report('Choose an installed voice for this language.');return;}
  const line=utterance(turn.text);line.voice=voice;line.lang=options.language;line.rate=1;
  line.onend=()=>{if(token!==revision||!playing)return;index++;report();speak(token);};
  line.onerror=()=>{if(token!==revision)return;stop();report('Device speech could not continue. The full script and captioned film are still available.');};
  report();synthesis.speak(line);
 }
 return {start(){stop();if(!synthesis){report('Device speech is unavailable in this browser.');return;}playing=true;index=0;speak(revision);},stop,pause(){if(playing&&!paused){synthesis?.pause();paused=true;report();}},resume(){if(playing&&paused){synthesis?.resume();paused=false;report();}}};
}

export const interviewListeningHTML=()=>`<section class="interview-listening" aria-label="Listen to the interview"><h3>Listen on this device</h3><p>Choose installed French or German voices to hear the dialogue. Device listening is separate from the captioned film download.</p><div class="interview-voices"><label>Journalist voice<select data-interview-voice="reporter"></select></label><label>Tourist voice<select data-interview-voice="tourist"></select></label></div><button data-interview-listen class="primary-button" disabled>Listen to the dialogue</button><button data-interview-pause hidden>Pause listening</button><button data-interview-stop hidden>Stop listening</button><p data-interview-speech-status role="status"></p></section>`;

export function mountInterviewListening(root:HTMLElement,language:string,turns:Turn[],beforePlay:()=>void){
 const synthesis=window.speechSynthesis,status=root.querySelector<HTMLElement>('[data-interview-speech-status]')!,listen=root.querySelector<HTMLButtonElement>('[data-interview-listen]')!,pause=root.querySelector<HTMLButtonElement>('[data-interview-pause]')!,stop=root.querySelector<HTMLButtonElement>('[data-interview-stop]')!;
 const chosen:Record<string,SpeechSynthesisVoice|undefined>={};let voices:SpeechSynthesisVoice[]=[],paused=false;
 const controller=createInterviewSpeech({language,turns,voices:chosen,onState(state){
  if(!root.isConnected)return;paused=state.paused;pause.hidden=stop.hidden=!state.playing;pause.textContent=paused?'Resume listening':'Pause listening';
  status.textContent=state.error??(state.playing?`${paused?'Paused':'Listening'} · ${state.index+1} of ${turns.length} turns`:state.index===turns.length?'Dialogue finished.':'Choose voices and listen when ready.');
  document.querySelectorAll<HTMLElement>('[data-dialogue-turn]').forEach(item=>{const active=state.playing&&Number(item.dataset.dialogueTurn)===state.index;item.classList.toggle('dialogue-speaking',active);if(active)item.setAttribute('aria-current','true');else item.removeAttribute('aria-current');});
 }},synthesis);
 function updateVoices(){
  voices=synthesis?.getVoices().filter(voice=>voice.lang.toLowerCase().startsWith(language.slice(0,2).toLowerCase()))??[];
  for(const role of ['reporter','tourist']){const select=root.querySelector<HTMLSelectElement>(`[data-interview-voice="${role}"]`)!,old=chosen[role]?.voiceURI;select.replaceChildren();
   if(!voices.length){const option=document.createElement('option');option.textContent='No matching voice installed';select.append(option);select.disabled=true;chosen[role]=undefined;}
   else{select.disabled=false;voices.forEach((voice,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=`${voice.name} · ${voice.lang}`;select.append(option);});const index=Math.max(0,voices.findIndex(voice=>voice.voiceURI===old));select.value=String(index);chosen[role]=voices[index];}
   select.onchange=()=>{controller.stop();chosen[role]=voices[Number(select.value)];};
  }
  listen.disabled=!voices.length;status.textContent=voices.length?'Ready. Listening uses the voices installed on this device.':'No voice for this language is installed on this device. The captioned film, full script and your own voice recording remain available.';
 }
 listen.onclick=()=>{if(!voices.length)return;beforePlay();const transcript=document.querySelector<HTMLDetailsElement>('.language-transcript');if(transcript)transcript.open=true;controller.start();};
 pause.onclick=()=>paused?controller.resume():controller.pause();stop.onclick=controller.stop;
 synthesis?.addEventListener('voiceschanged',updateVoices);updateVoices();
 return {stop:controller.stop,dispose(){controller.stop();synthesis?.removeEventListener('voiceschanged',updateVoices);}};
}
