import {classEncounters,encounterBeat} from './class-encounters.mjs';

type Options={
 shot:(position:[number,number,number],zoom:number)=>void;
 anchor?:(point:[number,number,number])=>{x:number;y:number}|null;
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
 const bubble=root.querySelector<HTMLElement>('[data-cast-bubble]')!;
 const bubbleText=root.querySelector<HTMLElement>('[data-cast-bubble-text]')!;
 const brochure=root.querySelector<HTMLButtonElement>('[data-cast-brochure]')!;
 const full=root.querySelector<HTMLButtonElement>('[data-cast-full]')!;
 const view=root.ownerDocument.defaultView!;
 let captionTimer:number|undefined;
 let head:[number,number,number]|null=null;

 function stopReveal(){
  if(captionTimer!==undefined)view.clearTimeout(captionTimer);
  captionTimer=undefined;
 }
 function positionBubble(){
  if(!head)return;
  const pin=options.anchor?.(head),width=view.innerWidth,height=view.innerHeight;
  const bubbleWidth=Math.min(330,width-24);
  const x=pin?.x??width/2, y=pin?.y??height*.4;
  const left=Math.min(width-12-bubbleWidth/2,Math.max(12+bubbleWidth/2,x));
  const bottom=Math.max(bubble.offsetHeight+12,Math.min(y-14,height*.65));
  bubble.style.setProperty('--cast-x',left+'px');
  bubble.style.setProperty('--cast-bottom',bottom+'px');
  bubble.style.setProperty('--cast-tail',Math.max(18,Math.min(bubbleWidth-18,x-left+bubbleWidth/2))+'px');
 }
 function revealLine(text:string){
  const chunks:string[][]=[];let sentence:string[]=[];
  const addSentence=()=>{
   while(sentence.length){
    const next=Math.ceil(sentence.length/Math.ceil(sentence.length/7));
    chunks.push(sentence.splice(0,next));
   }
  };
  for(const word of text.match(/\S+/gu)??[]){
   sentence.push(word);
   if(/[.!?…]$/u.test(word))addSentence();
  }
  addSentence();
  const token=serial,reduced=view.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  let part=0,count=0;
  const tick=()=>{
   if(serial!==token||!current||!head)return;
   const line=chunks[part];
   if(!line)return;
   count=reduced?line.length:count+1;
   bubbleText.textContent=line.slice(0,count).join(' ');
   positionBubble();
   if(count<line.length)captionTimer=view.setTimeout(tick,145);
   else if(part<chunks.length-1){part++;count=0;captionTimer=view.setTimeout(tick,reduced?1850:1150);}
  };
  tick();
 }
 const seen=new Set<string>();
 let current:typeof classEncounters[keyof typeof classEncounters]|null=null;
 let done:((openBrochure?:boolean)=>void)|null=null,index=0,serial=0;

 function stopAudio(){
  audio.pause();
  if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load();}
 }
 function finish(proceed:boolean,openBrochure=false){
  if(!current)return;
  serial++;
  const callback=done;
  current=null;done=null;stopReveal();head=null;stopAudio();root.close();
  bubble.hidden=true;full.hidden=true;delete root.dataset.castLayout;
  options.restore();options.changed();
  if(proceed)callback?.(openBrochure);
 }
 function play(){
  if(!current||!audio.hasAttribute('src')||!options.canPlayVoice())return;
  const token=serial;
  audio.currentTime=0;
  void Promise.resolve(audio.play()).catch(()=>{if(current&&serial===token)voice.hidden=false;});
 }
 function paint(){
  if(!current)return;
  serial++;stopAudio();stopReveal();
  const beat=encounterBeat(current.beats[index]);
  if(!beat?.speaker){finish(true);return;}
  const {speaker:person}=beat;
  brochure.hidden=beat.id!=='mokhles-brochure';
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
  const floats=beat.post==='class-guide:gate'&&!beat.player&&!!options.anchor;
  head=floats?[beat.position[0],beat.position[1]-beat.focus+1.91,beat.position[2]]:null;
  root.dataset.castLayout=floats?'bubble':'panel';
  bubble.hidden=!floats;full.hidden=!floats;
  full.textContent='Read full line';full.setAttribute('aria-pressed','false');
  options.shot(beat.position as [number,number,number],beat.zoom);
  if(floats)revealLine(beat.caption);
  if(typeof beat.audio==='string'){
   audio.src=beat.audio;
   voice.hidden=!options.canPlayVoice();
   play();
  }
 }
 next.onclick=()=>{if(!current)return;if(index+1>=current.beats.length)finish(true);else{index++;paint();}};
 skip.onclick=()=>finish(true);
 brochure.onclick=()=>finish(true,true);
 full.onclick=()=>{
  if(!current||!head)return;
  if(full.getAttribute('aria-pressed')==='true'){
   full.textContent='Read full line';full.setAttribute('aria-pressed','false');
   revealLine(caption.textContent??'');
  }else{
   stopReveal();
   full.textContent='Show short captions';full.setAttribute('aria-pressed','true');
   bubbleText.textContent=caption.textContent;
   positionBubble();
  }
 };
 view.addEventListener('resize',()=>view.requestAnimationFrame(()=>{
  if(!current||!head)return;
  const beat=encounterBeat(current.beats[index]);
  if(!beat)return;
  options.shot(beat.position as [number,number,number],beat.zoom);
  positionBubble();
 }));
 voice.onclick=play;
 root.oncancel=event=>{event.preventDefault();finish(true);};
 return {
  get active(){return current!==null;},
  show(id:string,after:(openBrochure?:boolean)=>void){
   const encounter=(classEncounters as Record<string,typeof classEncounters[keyof typeof classEncounters]>)[id];
   if(!encounter||seen.has(id)||current)return false;
   seen.add(id);current=encounter;done=after;index=0;paint();
   root.showModal();positionBubble();next.focus({preventScroll:true});options.changed();return true;
  },
  cancel(){finish(false);},
  reset(){finish(false);seen.clear();},
 };
}
