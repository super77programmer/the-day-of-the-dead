import {classEncounters,encounterBeat} from './class-encounters.mjs';

type Options={
 shot:(position:[number,number,number],zoom:number)=>void;
 restore:()=>void;
 canPlayVoice:()=>boolean;
 changed:()=>void;
};

/** One encounter per stop per tour. Voice never owns navigation. */
export function createClassEncounter(root:HTMLDialogElement,options:Options){
 const title=root.querySelector<HTMLElement>('[data-cast-title]')!;
 const speaker=root.querySelector<HTMLElement>('[data-cast-speaker]')!;
 const caption=root.querySelector<HTMLElement>('[data-cast-caption]')!;
 const translation=root.querySelector<HTMLElement>('[data-cast-translation]')!;
 const step=root.querySelector<HTMLElement>('[data-cast-step]')!;
 const next=root.querySelector<HTMLButtonElement>('[data-cast-next]')!;
 const skip=root.querySelector<HTMLButtonElement>('[data-cast-skip]')!;
 const voice=root.querySelector<HTMLButtonElement>('[data-cast-voice]')!;
 const audio=root.querySelector<HTMLAudioElement>('audio')!;
 const seen=new Set<string>();
 let current:typeof classEncounters[keyof typeof classEncounters]|null=null;
 let done:(()=>void)|null=null,index=0,serial=0;

 function stopAudio(){
  audio.pause();
  if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load();}
 }
 function finish(proceed:boolean){
  if(!current)return;
  serial++;
  const callback=done;
  current=null;done=null;stopAudio();root.close();
  options.restore();options.changed();
  if(proceed)callback?.();
 }
 function play(){
  if(!current||!audio.hasAttribute('src')||!options.canPlayVoice())return;
  const token=serial;
  audio.currentTime=0;
  void Promise.resolve(audio.play()).catch(()=>{if(current&&serial===token)voice.hidden=false;});
 }
 function paint(){
  if(!current)return;
  serial++;stopAudio();
  const beat=encounterBeat(current.beats[index]);
  if(!beat?.speaker){finish(true);return;}
  const {speaker:person}=beat;
  title.textContent=current.title;
  speaker.textContent=(beat.player?'You · ':'')+person.name+' · '+person.role;
  caption.lang='lang' in beat?String(beat.lang):'en';
  caption.textContent=beat.caption;
  translation.textContent='translation' in beat?String(beat.translation):'';
  translation.hidden=!translation.textContent;
  step.textContent=(index+1)+' / '+current.beats.length;
  const final=index===current.beats.length-1;
  next.textContent=final?'Continue tour':'Next line';
  skip.hidden=final;
  voice.hidden=true;
  options.shot(beat.position as [number,number,number],beat.zoom);
  if(typeof beat.audio==='string'){
   audio.src=beat.audio;
   voice.hidden=!options.canPlayVoice();
   play();
  }
 }
 next.onclick=()=>{if(!current)return;if(index+1>=current.beats.length)finish(true);else{index++;paint();}};
 skip.onclick=()=>finish(true);
 voice.onclick=play;
 root.oncancel=event=>{event.preventDefault();finish(true);};
 return {
  get active(){return current!==null;},
  show(id:string,after:()=>void){
   const encounter=(classEncounters as Record<string,typeof classEncounters[keyof typeof classEncounters]>)[id];
   if(!encounter||seen.has(id)||current)return false;
   seen.add(id);current=encounter;done=after;index=0;paint();
   root.showModal();next.focus({preventScroll:true});options.changed();return true;
  },
  cancel(){finish(false);},
  reset(){finish(false);seen.clear();},
 };
}
