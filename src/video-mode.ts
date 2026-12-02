/**
 * Video production mode: a dedicated, restartable filming view for clean 16:9 footage.
 * The audience chrome is hidden; a compact director's panel offers selectable locations,
 * smooth cinematic camera moves, a replayable shot sequence, adjustable music volume,
 * 16:9 framing guides and honest canvas recording (video only — no invented features).
 */
import type {World} from './world/runtime';
import {journeyPose,stops} from './world/journey.mjs';
import {nightPlaces} from './world/night-locations.mjs';
import {afterlifePlaces} from './world/afterlife-places.mjs';
import {beginRecording} from './project-recording';
import './video-mode.css';

export type VideoModeHost={
 world:()=>World|undefined;
 ready:()=>Promise<boolean>;
 announce:(text:string)=>void;
 visitStop:(id:string)=>Promise<boolean>;
 visitAfterlife:(id:string)=>Promise<boolean>;
 visitNightPlace:(id:string)=>Promise<boolean>;
 openMathCourse:()=>void;
 concert:(realm:'living'|'dead')=>void;
 replayCrossing:()=>void;
 skipCrossing:()=>void;
 escortReplay:()=>void;
 skyFlight:()=>void;
 townTour:()=>void;
 afterlifeTour:()=>void;
 setInput:(enabled:boolean)=>void;
 pauseTour:()=>void;
 setVolume:(value:number)=>void;
 volume:()=>number;
 toggleSound:()=>void;
 soundOn:()=>boolean;
 dismiss:()=>boolean;
};

type Pose={position:readonly number[];target:readonly number[]};
type Shot={label:string;enter:()=>Promise<boolean>|boolean;pose:()=>Pose|null;moveMs:number;holdMs:number};

const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const stopPose=(id:string):Pose|null=>{const s=stops.find(x=>x.id===id);if(!s)return null;const p=journeyPose(s.progress);return {position:p.position,target:p.target};};
const nightPose=(id:string):Pose|null=>{const p=nightPlaces.find(x=>x.id===id);return p?{position:p.position,target:p.look}:null;};
const underPose=(id:string):Pose|null=>{const p=afterlifePlaces.find(x=>x.id===id);return p?{position:p.position,target:p.look}:null;};

/** Shots stay inside one realm switch at a time; restart replays the whole list. */
function buildShots(host:VideoModeHost):Shot[]{
 return [
  {label:'Threshold — town at night',enter:()=>host.visitStop('threshold'),pose:()=>stopPose('threshold'),moveMs:3200,holdMs:4200},
  {label:'Street of candles',enter:()=>host.visitStop('street'),pose:()=>stopPose('street'),moveMs:3000,holdMs:4000},
  {label:'Ofrenda in the family home',enter:()=>host.visitStop('home'),pose:()=>stopPose('home'),moveMs:3000,holdMs:4600},
  {label:'Plaza — the six-function maths rally',enter:()=>host.visitStop('plaza'),pose:()=>stopPose('plaza'),moveMs:3200,holdMs:4600},
  {label:'Memorial garden — the portal',enter:()=>host.visitStop('garden'),pose:()=>stopPose('garden'),moveMs:3200,holdMs:4200},
  {label:'Arrival Terrace — World of the Dead',enter:()=>host.visitAfterlife('terrace'),pose:()=>underPose('terrace'),moveMs:3400,holdMs:4600},
  {label:'Grand Opera — the concert',enter:()=>host.visitAfterlife('concert'),pose:()=>underPose('concert'),moveMs:3400,holdMs:5000},
 ];
}

export function createVideoMode(host:VideoModeHost){
 let panel:HTMLElement|null=null,active=false,sequenceRunning=false,sequenceToken=0;
 let nudgeFrame=0,nudgeDir:null|'fwd'|'back'|'left'|'right'|'up'|'down'=null;
 let recording:{stop:()=>void;active:boolean}|null=null;
 let guidesOn=false;

 const world=()=>host.world();
 function cameraBasis(){
  const w=world();if(!w)return null;
  const e=w.camera.matrixWorld.elements;
  const pos:[number,number,number]=[e[12],e[13],e[14]];
  const right:[number,number,number]=[e[0],e[1],e[2]];
  const up:[number,number,number]=[e[4],e[5],e[6]];
  const back:[number,number,number]=[e[8],e[9],e[10]];
  const fwd:[number,number,number]=[-back[0],-back[1],-back[2]];
  return {pos,right,up,fwd};
 }
 const add=(a:readonly number[],b:readonly number[],s=1):[number,number,number]=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
 const viewFrom=(basis:NonNullable<ReturnType<typeof cameraBasis>>)=>add(basis.pos,basis.fwd,8);

 function animateTo(target:{position:readonly number[];target:readonly number[]},ms:number,token:number){
  return new Promise<void>(resolve=>{
   const w=world();const basis=cameraBasis();
   if(!w||!basis){resolve();return;}
   const fromPos=[...basis.pos] as [number,number,number],fromLook=viewFrom(basis);
   const start=performance.now();
   const step=(now:number)=>{
    if(!active||token!==sequenceToken||!world()){resolve();return;}
    const t=Math.min(1,(now-start)/ms),u=ease(t);
    const pos:[number,number,number]=[fromPos[0]+(target.position[0]-fromPos[0])*u,fromPos[1]+(target.position[1]-fromPos[1])*u,fromPos[2]+(target.position[2]-fromPos[2])*u];
    const look:[number,number,number]=[fromLook[0]+(target.target[0]-fromLook[0])*u,fromLook[1]+(target.target[1]-fromLook[1])*u,fromLook[2]+(target.target[2]-fromLook[2])*u];
    world()!.qaView(pos,look);
    if(t<1)requestAnimationFrame(step);else resolve();
   };
   requestAnimationFrame(step);
  });
 }
 const wait=(ms:number,token:number)=>new Promise<void>(resolve=>{const start=performance.now();const step=(now:number)=>{if(!active||token!==sequenceToken){resolve();return;}if(now-start>=ms)resolve();else requestAnimationFrame(step);};requestAnimationFrame(step);});

 async function playSequence(restart=false){
  if(sequenceRunning)return;
  const w=world();if(!w)return;
  sequenceRunning=true;const token=++sequenceToken;
  host.setInput(false);host.pauseTour();
  const shots=buildShots(host);
  const startAt=restart?0:0;
  try{
   for(let i=startAt;i<shots.length&&active&&token===sequenceToken;i++){
    const shot=shots[i];
    setStatus(`Shot ${i+1}/${shots.length} · ${shot.label}`);
    const ok=await shot.enter();
    if(!ok||!active||token!==sequenceToken)break;
    await wait(500,token);
    const pose=shot.pose();
    if(pose&&active&&token===sequenceToken)await animateTo(pose,shot.moveMs,token);
    await wait(shot.holdMs,token);
   }
   if(active&&token===sequenceToken)setStatus('Sequence finished. Restart to film it again.');
  }finally{
   if(token===sequenceToken){sequenceRunning=false;if(active)setStatus('');}
  }
 }
 function stopSequence(){sequenceToken++;sequenceRunning=false;setStatus('');}

 function startNudge(dir:NonNullable<typeof nudgeDir>){
  nudgeDir=dir;
  const step=()=>{
   if(!nudgeDir||!active){nudgeFrame=0;return;}
   const basis=cameraBasis();const w=world();
   if(basis&&w){
    const speed=.45;
    const delta=nudgeDir==='fwd'?basis.fwd:nudgeDir==='back'?basis.fwd.map(v=>-v):nudgeDir==='left'?basis.right.map(v=>-v):nudgeDir==='right'?basis.right:nudgeDir==='up'?basis.up:basis.up.map(v=>-v);
    const pos=add(basis.pos,delta,speed);
    w.qaView(pos,add(pos,basis.fwd,8));
   }
   nudgeFrame=requestAnimationFrame(step);
  };
  if(!nudgeFrame)nudgeFrame=requestAnimationFrame(step);
 }
 const stopNudge=()=>{nudgeDir=null;if(nudgeFrame)cancelAnimationFrame(nudgeFrame);nudgeFrame=0;};

 function setStatus(text:string){const el=panel?.querySelector<HTMLElement>('[data-vm-status]');if(el)el.textContent=text;}

 function toggleRecording(){
  const w=world();
  const canvas=document.querySelector<HTMLCanvasElement>('#world canvas');
  if(recording?.active){recording.stop();return;}
  if(!canvas?.captureStream||typeof MediaRecorder==='undefined'||!w){
   host.announce('This browser cannot record the canvas. Use your device screen recorder for footage.');
   setStatus('Canvas recording unavailable here — use your device screen recorder.');
   return;
  }
  try{
   const stream=canvas.captureStream(30);
   recording=beginRecording(stream,'paths-of-remembrance-clip',saved=>{
    recording=null;syncRecordButton();
    setStatus(saved?'Clip saved to your downloads (video only — add music while editing).':'No usable video was captured.');
    host.announce(saved?'Your clip has downloaded. Review it before sharing.':'No usable video was captured.');
   });
   syncRecordButton();
   setStatus('Recording the real 3D view (video only, no audio). Stop & save when done.');
   host.announce('Recording the actual rendered view. Stop and save at any time.');
  }catch{
   recording=null;syncRecordButton();
   setStatus('This browser could not record the canvas. Use its screen recorder instead.');
  }
 }
 function syncRecordButton(){
  const b=panel?.querySelector<HTMLButtonElement>('[data-vm-record]');
  if(b){const on=!!recording?.active;b.textContent=on?'■ Stop & save':'● Record clip';b.classList.toggle('is-recording',on);}
 }

 function toggleGuides(){
  guidesOn=!guidesOn;
  document.body.classList.toggle('video-guides',guidesOn);
  const b=panel?.querySelector<HTMLButtonElement>('[data-vm-guides]');
  if(b)b.setAttribute('aria-pressed',String(guidesOn));
 }

 function jump(label:string,go:()=>Promise<boolean>|boolean,pose?:()=>Pose|null){
  stopSequence();
  const token=sequenceToken;
  void Promise.resolve(go()).then(async ok=>{
   if(!ok){host.announce(`${label} is unavailable right now.`);return;}
   setStatus(`At ${label}.`);
   const target=pose?.();
   if(target&&active&&token===sequenceToken)await animateTo(target,1800,token);
  });
 }

 function render(){
  if(panel)return;
  panel=document.createElement('section');
  panel.id='video-panel';
  panel.setAttribute('aria-label','Video production controls');
  panel.innerHTML=`
   <header class="vm-head"><b>🎬 Video mode</b><div><button type="button" class="vm-btn" data-vm-hide title="Hide controls (V)">Hide</button><button type="button" class="vm-btn vm-exit" data-vm-exit>Exit</button></div></header>
   <div class="vm-body">
    <p class="vm-row vm-locations" role="group" aria-label="Locations">
     <button type="button" class="vm-btn" data-go="threshold">Living World</button>
     <button type="button" class="vm-btn" data-go="home">Ofrenda</button>
     <button type="button" class="vm-btn" data-go="math">Maths rally</button>
     <button type="button" class="vm-btn" data-go="garden">Portal</button>
     <button type="button" class="vm-btn" data-go="afterlife">Afterlife</button>
     <button type="button" class="vm-btn" data-go="interior">Interiors</button>
     <button type="button" class="vm-btn" data-go="concert-living">Concert</button>
    </p>
    <details class="vm-more"><summary>More places</summary>
     <p class="vm-row" role="group" aria-label="More locations">
      <button type="button" class="vm-btn" data-go="street">Street</button>
      <button type="button" class="vm-btn" data-go="market-night">Night market</button>
      <button type="button" class="vm-btn" data-go="cathedral">Cathedral</button>
      <button type="button" class="vm-btn" data-go="tomb">Mausoleum</button>
      <button type="button" class="vm-btn" data-go="afterlife-concert">Opera stage</button>
      <button type="button" class="vm-btn" data-go="spirit-street">Spirit street</button>
     </p>
    </details>
    <p class="vm-row" role="group" aria-label="Camera">
     <button type="button" class="vm-btn" data-vm-seq>▶ Play sequence</button>
     <button type="button" class="vm-btn" data-vm-restart>↺ Restart</button>
     <button type="button" class="vm-btn" data-vm-stopseq>■ Stop</button>
     <button type="button" class="vm-btn" data-vm-guides aria-pressed="false" title="16:9 framing guides">16:9</button>
     <button type="button" class="vm-btn" data-vm-full title="Fullscreen">⛶</button>
    </p>
    <p class="vm-row vm-nudge" role="group" aria-label="Camera movement (hold)">
     <button type="button" class="vm-btn" data-nudge="left" aria-label="Pan left">◀</button>
     <button type="button" class="vm-btn" data-nudge="fwd" aria-label="Dolly in">▲</button>
     <button type="button" class="vm-btn" data-nudge="back" aria-label="Dolly out">▼</button>
     <button type="button" class="vm-btn" data-nudge="right" aria-label="Pan right">▶</button>
     <button type="button" class="vm-btn" data-nudge="up" aria-label="Rise">⤒</button>
     <button type="button" class="vm-btn" data-nudge="down" aria-label="Lower">⤓</button>
     <label class="vm-audio">Music <input type="range" min="0" max="1" step="0.05" value="${host.volume()}" data-vm-volume aria-label="Music volume"></label>
     <button type="button" class="vm-btn" data-vm-mute aria-pressed="${String(!host.soundOn())}">${host.soundOn()?'Mute':'Unmute'}</button>
    </p>
    <p class="vm-row" role="group" aria-label="Animation and recording">
     <button type="button" class="vm-btn" data-vm-cross>↻ Replay crossing</button>
     <button type="button" class="vm-btn" data-vm-escort>Replay lantern walk</button>
     <button type="button" class="vm-btn" data-vm-sky>Sky flight</button>
     <button type="button" class="vm-btn" data-vm-record>● Record clip</button>
    </p>
    <p class="vm-status" data-vm-status role="status"></p>
    <p class="vm-hint">Hold the arrow buttons for smooth camera moves. V hides this panel for clean footage; V brings it back.</p>
   </div>`;

  panel.onclick=ev=>{
   const t=ev.target instanceof Element?ev.target.closest<HTMLElement>('button'):null;if(!t)return;
   const go=t.dataset.go;
   if(go==='threshold'||go==='street')jump(go==='threshold'?'Living World':'Street',()=>host.visitStop(go),()=>stopPose(go));
   else if(go==='home')jump('Ofrenda',()=>host.visitStop('home'),()=>stopPose('home'));
   else if(go==='garden')jump('Portal garden',()=>host.visitStop('garden'),()=>stopPose('garden'));
   else if(go==='math'){stopSequence();host.openMathCourse();setStatus('At the maths rally course.');}
   else if(go==='afterlife')jump('Arrival Terrace',()=>host.visitAfterlife('terrace'));
   else if(go==='afterlife-concert')jump('Grand Opera stage',()=>host.visitAfterlife('concert'));
   else if(go==='spirit-street')jump('Calle de los Espíritus',()=>host.visitAfterlife('spirit-street'));
   else if(go==='concert-living')jump('Plaza concert',()=>{host.concert('living');return true;},()=>stopPose('plaza'));
   else if(go==='market-night')jump('Night market interior',()=>host.visitNightPlace('memorial-market'));
   else if(go==='cathedral')jump('Cathedral interior',()=>host.visitNightPlace('cathedral'));
   else if(go==='tomb')jump('Mausoleum interior',()=>host.visitNightPlace('tomb'));
   else if(go==='interior')jump('Offering room interior',()=>host.visitNightPlace('offerings'));
   else if(t.dataset.vmSeq!==undefined)void playSequence(true);
   else if(t.dataset.vmRestart!==undefined){stopSequence();void playSequence(true);}
   else if(t.dataset.vmStopseq!==undefined){stopSequence();host.announce('Sequence stopped.');}
   else if(t.dataset.vmGuides!==undefined)toggleGuides();
   else if(t.dataset.vmFull!==undefined){const d=document;if(d.fullscreenElement)void d.exitFullscreen();else void d.documentElement.requestFullscreen?.().catch(()=>host.announce('Fullscreen is not available in this browser.'));}
   else if(t.dataset.vmRecord!==undefined)toggleRecording();
   else if(t.dataset.vmCross!==undefined){stopSequence();host.replayCrossing();setStatus('Replaying the crossing…');}
   else if(t.dataset.vmEscort!==undefined){stopSequence();host.escortReplay();setStatus('Replaying the lantern escort walk…');}
   else if(t.dataset.vmSky!==undefined){stopSequence();host.skyFlight();setStatus('Sky flight started or ended — announcements give the detail.');}
   else if(t.dataset.vmMute!==undefined){host.toggleSound();t.textContent=host.soundOn()?'Mute':'Unmute';t.setAttribute('aria-pressed',String(!host.soundOn()));}
   else if(t.dataset.vmHide!==undefined)hidePanel();
   else if(t.dataset.vmExit!==undefined)exit();
  };
  panel.oninput=ev=>{
   const t=ev.target;
   if(t instanceof HTMLInputElement&&t.dataset.vmVolume!==undefined)host.setVolume(Number(t.value));
  };
  const bindNudge=(el:HTMLElement)=>{
   const dir=el.dataset.nudge as NonNullable<typeof nudgeDir>|undefined;
   if(!dir)return;
   el.addEventListener('pointerdown',e=>{e.preventDefault();startNudge(dir);});
   el.addEventListener('pointerup',stopNudge);
   el.addEventListener('pointerleave',stopNudge);
   el.addEventListener('pointercancel',stopNudge);
  };
  panel.querySelectorAll<HTMLElement>('[data-nudge]').forEach(bindNudge);
  document.body.append(panel);
  // Wheel/touch over the panel must never move the journey behind it.
  panel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  panel.addEventListener('touchmove',e=>e.stopPropagation(),{passive:true});
 }

 function hidePanel(){panel?.setAttribute('hidden','');}
 function showPanel(){panel?.removeAttribute('hidden');}

 const onKey=(ev:KeyboardEvent)=>{
  if(!active)return;
  if(ev.key==='Escape'){
   // A native dialog gets Escape first; then close the innermost open layer.
   if(document.querySelector('dialog[open]'))return;
   ev.preventDefault();ev.stopPropagation();
   if(host.dismiss())return;
   if(panel&&!panel.hasAttribute('hidden'))hidePanel();else exit();
   return;
  }
  if(ev.key==='v'||ev.key==='V'){
   if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
   const tag=(ev.target as HTMLElement|null)?.tagName;
   if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
   ev.preventDefault();
   if(panel?.hasAttribute('hidden'))showPanel();else hidePanel();
  }
 };

 async function enter(){
  if(active)return;
  const ok=await host.ready();
  if(!ok){host.announce('The 3D world is unavailable, so video mode cannot start.');return;}
  active=true;
  document.body.classList.add('video-mode');
  render();showPanel();syncRecordButton();
  host.setInput(false);host.pauseTour();
  // Capture phase so Escape closes video mode instead of the underworld/site chains.
  document.addEventListener('keydown',onKey,true);
  host.announce('Video mode. Choose a location, play the sequence, or hold the camera buttons. V hides these controls.');
  setStatus('Ready. Pick a location or play the sequence.');
 }
 function exit(){
  if(!active)return;
  stopSequence();stopNudge();
  if(recording?.active)recording.stop();
  active=false;
  document.body.classList.remove('video-mode','video-guides');guidesOn=false;
  document.removeEventListener('keydown',onKey,true);
  host.setInput(true);
  panel?.setAttribute('hidden','');
  host.announce('Video mode closed. The journey controls are back.');
 }
 return {enter,exit,toggle:()=>active?exit():void enter(),get active(){return active;}};
}
