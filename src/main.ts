import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './style.css';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ScrollToPlugin} from 'gsap/ScrollToPlugin';
import {Observer} from 'gsap/Observer';
import {offerings,regions,activities} from './content';
import {readMemory,saveMemory,clearMemory} from './memories.mjs';
import {chapterAt,journeyPose,stops,adjacentStop} from './world/journey.mjs';
import {createRouteMeasure,advanceTravel,advanceManualTravel,scrollIntent,TRAVEL} from './world/travel.mjs';
import {checkpoints} from './world/checkpoints';
import {hostStories} from './guide-stories';
import {renderReadingGuide,initializeReadingGuide} from './reading-guide';
import {createGuideTour} from './guide-tour.mjs';
import narrationManifest from './narration-manifest.json';
import {createCityAudio} from './city-audio';
import {createMusicLibrary} from './music-library';
import {concertEmbedUrl,concertSongs,musicTracks} from './music-scores.mjs';
import {nightPlaces} from './world/night-locations.mjs';
import {createHostStoryUI} from './host-story-ui';
import {documentedEventsHTML} from './documented-events';
import {createTourPlayback} from './tour-playback.mjs';
import {touchMotion} from './explore-input.mjs';
import {createVisitControls} from './visit-controls';
import {exhibitById} from './world-learning-data.mjs';
import {trailTasks} from './learning-trail.mjs';
import {createWorldStudyUI,learningCollectionHTML} from './world-study-ui';
import {createProjectController} from './project-adventure';
import {createReadingMotion} from './reading-motion';
import {presentationTopics,presentationTopicFor} from './presentation-notes';
import './immersive-controls.css';
import './reading-editorial.css';
import type {World} from './world/runtime';
gsap.registerPlugin(ScrollTrigger,ScrollToPlugin,Observer);
const icon=(name:string)=>{
  const paths:Record<string,string>={arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',book:'<path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',flower:'<path d="M12 9c-5-8-11-1-5 3-9 3-3 11 2 5 1 9 10 6 7 0 8 1 9-8 1-8 3-8-5-11-5 0Z"/><circle cx="12" cy="13" r="2"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'};
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??paths.flower}</svg>`;
};
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<a class="skip-link" href="#reading-title">Skip to the reading view</a>
<div id="world" class="world" aria-hidden="true"></div><div class="world-shade" aria-hidden="true"></div>
<div id="journey-rail" aria-hidden="true"></div>
<div id="experience" data-chapter="threshold" aria-busy="true">
 <header class="world-header"><a class="wordmark" href="#threshold" aria-label="Día de Muertos, return to the entrance">${icon('flower')}<span>Día de<br>Muertos</span></a><nav aria-label="Experience controls"><button id="guide-button" class="quiet-button" aria-label="Toggle the arrival guide" aria-pressed="false">${icon('compass')}<span>Guide</span></button><button id="read-button" class="quiet-button">${icon('book')}<span>Read</span></button><button id="menu-button" class="quiet-button">${icon('menu')}<span>Journey</span></button></nav></header>
 <aside id="presenter-panel" hidden aria-label="Live presentation notes"></aside>
 <div id="escort-tracker" hidden role="status" aria-live="polite"><span id="escort-status-text">🏮 Lantern entering the World of the Dead</span><div class="escort-actions"><button id="escort-follow" type="button">Follow Lantern</button><button id="escort-overlook" type="button">Look Down Below</button><button id="escort-replay" type="button">Replay Walk</button></div></div>
 <aside id="afterlife-nav" hidden aria-label="World of the Dead minimap and quick-jump districts">
  <div class="afterlife-map-head"><span>Ciudad de los Muertos</span><span id="afterlife-district-label">Arrival</span></div>
  <svg id="afterlife-map" viewBox="0 0 120 88" role="img" aria-label="Afterlife city district map">
   <rect x="2" y="2" width="116" height="84" rx="8" fill="#181024" stroke="rgba(244,179,83,.35)"/>
   <line x1="60" y1="80" x2="60" y2="14" stroke="rgba(244,179,83,.45)" stroke-width="4" stroke-linecap="round"/>
   <line x1="20" y1="22" x2="100" y2="22" stroke="rgba(121,183,170,.45)" stroke-width="3.5" stroke-linecap="round"/>
   <rect x="44" y="32" width="32" height="16" rx="4" fill="rgba(244,179,83,.16)" stroke="rgba(244,179,83,.55)" stroke-width="1"/>
   <circle cx="60" cy="22" r="7" fill="rgba(255,140,170,.24)" stroke="#ff8caa" stroke-width="1.2"/>
   <circle cx="20" cy="22" r="5" fill="rgba(244,179,83,.22)" stroke="#f4b353"/>
   <circle cx="100" cy="22" r="5" fill="rgba(121,183,170,.22)" stroke="#79b7aa"/>
   <circle cx="60" cy="64" r="5" fill="rgba(255,212,120,.2)" stroke="#ffd478"/>
   <circle id="afterlife-dot" cx="60" cy="64" r="3.4" fill="#ffe9a6" stroke="#181024" stroke-width="1"/>
  </svg>
  <div class="afterlife-chips" role="group" aria-label="Quick-jump districts">
   <button type="button" data-uw-jump="overlook">Mirador</button>
   <button type="button" data-uw-jump="customs">Customs</button>
   <button type="button" data-uw-jump="shops">Shops</button>
   <button type="button" data-uw-jump="concert">Concert</button>
   <button type="button" data-uw-jump="portraits">Portraits</button>
   <button type="button" data-uw-jump="falls-terrace">Alebrijes</button>
   <button type="button" data-uw-jump="waterfalls">Falls</button>
  </div>
 </aside>
 <button id="interact-chip" hidden type="button"></button>
 <section class="chapter-caption" aria-live="polite" aria-atomic="true"><h1 id="chapter-title">Follow the light.</h1><p id="chapter-description"></p><button id="chapter-action" class="text-link" hidden></button><button id="hear-host" class="text-link" hidden aria-controls="host-story">Hear the host ${icon('book')}</button></section>
 <p class="sr-only" lang="en">Welcome to the Day of the Dead. <span lang="es">Bienvenidos al Día de Muertos.</span></p>
 <div id="hotspots" class="hotspots"></div>
 <div class="journey-footer"><button id="previous" class="round-button" aria-label="Previous place">${icon('back')}</button><div class="tour-controls"><button id="tour-play" aria-pressed="false" disabled>Tour</button><label>Speed <select id="tour-speed"><option value="1">1×</option><option value="1.8" selected>1.8×</option><option value="2.5">2.5×</option><option value="3">3×</option></select></label></div><div class="journey-position"><span id="place-name">The threshold</span><div class="journey-stops" aria-label="Places in the journey">${stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id==='threshold'?' aria-current="step"':''}><span></span></button>`).join('')}</div></div><button id="next" class="round-button" aria-label="Enter the neighborhood">${icon('arrow')}</button></div>
 <div class="movement-tools"><button id="explore" class="quiet-button" hidden>${icon('compass')}<span>Explore</span></button><button id="music-button" class="quiet-button" aria-pressed="false"><span aria-hidden="true">♪</span><span>Music</span></button><select id="dock-track" aria-label="Original soundtrack"><option value="auto">Auto (by place)</option>${musicTracks.map(t=>`<option value="${t.id}">${t.title}</option>`).join('')}</select><button id="sound-library" class="quiet-button">Listening room</button><button id="present-button" class="quiet-button" aria-label="Toggle presentation notes" aria-pressed="false" aria-controls="presenter-panel">Notes</button><button id="dock-motion" class="quiet-button" aria-pressed="true">Motion: On</button><select id="dock-quality" aria-label="3D quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select><button id="film-music" class="quiet-button">♫ Godfather</button><button id="concert-music" class="quiet-button" aria-pressed="false">♪ YouTube</button><button id="other-world-button" class="quiet-button">✨ Other World</button><span id="movement-hint">Scroll to follow the light</span></div>
 <div id="touch-controls" hidden aria-label="Walking controls"><button data-walk="left" aria-label="Turn left">${icon('back')}</button><div><button data-walk="forward" aria-label="Walk forward">${icon('arrow')}</button><button data-walk="back" aria-label="Walk backward">${icon('back')}</button></div><button data-walk="right" aria-label="Turn right">${icon('arrow')}</button></div>
 <div class="intro-actions"><button id="enter-guided" class="primary-button" disabled>Explore the world guide ${icon('arrow')}</button><button id="enter-world-game" class="quiet-button" disabled>Explore the world and game ${icon('flower')}</button><button id="skip-intro" class="text-link" disabled>Explore the world freely ${icon('compass')}</button><button id="intro-other-world" class="text-link" disabled>World of the Dead ✨</button></div>
 <button id="finish-journey" class="primary-button" hidden>Cross into the Other World ✨ ${icon('arrow')}</button>
 <button id="skip-finale" class="quiet-button" hidden>Enter World of the Dead now →</button>
 <button id="exit-underworld" class="quiet-button" hidden>← Living World</button>
 <div id="checkpoint-hud" hidden role="navigation" aria-label="World checkpoints"><button id="cp-prev" type="button" aria-label="Previous checkpoint">‹</button><button id="cp-label" type="button" title="View all checkpoints">1/${stops.length}</button><button id="cp-next" type="button" aria-label="Next checkpoint">›</button></div>
 <section id="farewell" hidden aria-labelledby="farewell-title" tabindex="-1"><h2 id="farewell-title">Welcome to the World of the Dead.</h2><p class="sr-only" lang="es">Gracias por acompañarnos.</p><p>Your lantern crossed the Marigold Sky-Bridge—welcomed by the one you remember and guided all the way to the Grand Concert.</p><div><button id="farewell-underworld" class="primary-button">Explore World of the Dead ${icon('compass')}</button><button id="farewell-replay" class="quiet-button">Begin again ${icon('arrow')}</button><button id="farewell-garden" class="text-link">Return to the memorial</button></div></section>
</div>
<div id="film-player" class="background-soundtrack" hidden aria-hidden="true"><div id="film-frame"></div></div>
<div id="concert-player" class="concert-dock-player minimized" hidden role="region" aria-label="YouTube music player"><div class="concert-player-bar"><span id="concert-player-title">♫ Track 1</span><div><button id="concert-next" type="button" title="Switch Track 1 / Track 2" aria-label="Next track">⏭</button><a id="concert-youtube-link" href="https://youtu.be/OnFEO6_OrYc" target="_blank" rel="noopener" aria-label="Open on YouTube">↗</a><button id="concert-player-toggle" type="button" aria-expanded="false" aria-label="Expand player">▴</button><button id="concert-player-close" type="button" aria-label="Stop YouTube">×</button></div></div><div id="concert-frame"></div></div>
<div id="loading" role="status"><span></span>Preparing a place for you…</div>
<div id="world-error" hidden role="status"><p></p><button id="error-read">Continue in the reading view</button><button id="reload">Reload 3D</button></div>
<main id="reading" class="culture-guide" hidden>${renderReadingGuide({documentedEventsHTML:documentedEventsHTML(),learningHTML:learningCollectionHTML()})}</main>
<dialog id="drawer" aria-labelledby="drawer-title"><button class="drawer-close round-button" aria-label="Close details">${icon('close')}</button><div id="drawer-content"></div></dialog>
<dialog id="checkpoint" aria-labelledby="checkpoint-title"><button id="checkpoint-close" class="round-button" aria-label="Close this story">${icon('close')}</button><div id="checkpoint-content"></div></dialog>
<div id="lantern-message" hidden role="status"></div><p id="announcement" class="sr-only" role="status"></p>`;
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const dialog=$<HTMLDialogElement>('#drawer'),content=$('#drawer-content'),experience=$('#experience'),rail=$('#journey-rail'),reading=$('#reading');
// Touring must remain reachable even while the entrance hides its destination strip.
const visitControls=createVisitControls(experience,()=>{hotspotLayoutAt=0;clearTouch();heldTravel.clear();manualUntil=0;stopTravel();world?.clearInput();});
const readingMotion=createReadingMotion(reading);
const touchPointers=new Map<number,string>();
function clearTouch(){touchPointers.clear();world?.setTouch(0,0);}
initializeReadingGuide(reading,{visit:(id:string)=>{void enterWorld(id);}});
const checkpoint=$<HTMLDialogElement>('#checkpoint'),seenCheckpoints=new Set<string>();let checkpointDelay:gsap.core.Tween|undefined,wordMotion:gsap.core.Timeline|undefined;
let world:World|undefined,progress=0,readingReturnProgress=0,currentChapter='threshold',exploring=false,readingMode=false,ambient=true,quality=(matchMedia('(pointer: coarse)').matches||(navigator.hardwareConcurrency||8)<=4)?'auto':'balanced',returnFocus:HTMLElement|null=null;
let ending=false,tourPlaying=false,tourSpeed=1.8,manualUntil=0,programmaticScrollUntil=0;
let directVisitTimer:number|undefined;
let hotspotLayoutAt=0,hotspotPanels:DOMRect[]=[];
const audioPosition=[0,1.75,0];
function refreshHotspotLayout(){const now=performance.now();if(now-hotspotLayoutAt<250)return;hotspotLayoutAt=now;hotspotPanels=['.world-header','.chapter-caption','#host-story','#presenter-panel','#escort-tracker','#afterlife-nav','#interact-chip','#farewell','#visit-dock','#dock-more','#visit-tools','#touch-controls','#concert-player','#project-hud','#world-study'].flatMap(selector=>{const element=document.querySelector<HTMLElement>(selector);if(!element)return[];const rect=element.getBoundingClientRect();return rect.width&&rect.height&&getComputedStyle(element).visibility!=='hidden'?[rect]:[];});}
function hotspotSpaceAvailable(x:number,y:number,width:number){return !hotspotPanels.some(r=>x+width/2>r.left-8&&x-width/2<r.right+8&&y+20>r.top-8&&y-20<r.bottom+8);}
let worldReady:Promise<boolean>|undefined,worldAvailable=false,worldFailed=false,worldEntryRequest=0;
const threeDisabled=new URLSearchParams(location.search).has('no3d');
const returnWorldLabel=$('#return-world').innerHTML;
function disableWorldEntries(message:string){const button=$<HTMLButtonElement>('#return-world');button.disabled=true;button.removeAttribute('aria-busy');button.textContent=message;reading.querySelectorAll<HTMLButtonElement>('[data-culture-visit],[data-study-visit]').forEach(b=>{b.disabled=true;b.title=message+'. The complete reading view is available.';});}
function cancelDirectVisit(){if(directVisitTimer!==undefined){clearTimeout(directVisitTimer);directVisitTimer=undefined;}$('#world').style.opacity='1';}
const heldTravel=new Set<string>();
const route=createRouteMeasure(journeyPose);
const stopDwellMs:Record<string,number>={
  threshold:3000,crossing:3200,plazuela:3600,'everyday-street':3600,
  street:4200,'music-salon':4600,'hearth-parlor':4800,
  playroom:4600,overlook:4800,market:4600,
  'artisan-courtyard':4500,'pottery-studio':4400,'alebrije-workshop':4600,'luthier-home':4600,
  workshop:4400,kitchen:4600,preparation:4600,avenue:4200,cemetery:4800,graves:4600,
  home:5600,family:5800,celebration:5800,plaza:6000,tomb:5800,tombs:5600,garden:6000,
};
const autoTour=createTourPlayback(stops.map(s=>({distance:route.distanceAt(s.progress),dwellMs:stopDwellMs[s.id]??4500})));
let cursorHoldUntil=0,pointerIsDown=false,lastPointerX=-1,lastPointerY=-1;
function pauseTour(){autoTour.pause();tourPlaying=false;cursorHoldUntil=0;pointerIsDown=false;experience.dataset.touring='false';experience.dataset.cursorHold='false';$('#tour-play').setAttribute('aria-pressed','false');$('#tour-play').textContent='Tour';$('#tour-play').setAttribute('aria-label','Start automatic tour');}
$('#tour-play').onclick=()=>{if(!world)return;if(exploring)setExplore(false);if(world.exploringUnderworld)exitUnderworldExplore();if(tourPlaying){pauseTour();stopTravel();}else{autoStartEntryYouTube();heldTravel.clear();manualUntil=0;cursorHoldUntil=0;pointerIsDown=false;stopTravel();checkpointDelay?.kill();autoTour.start();tourPlaying=true;experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';$('#tour-play').setAttribute('aria-label','Pause automatic tour');}};
$('#tour-speed').onchange=e=>{tourSpeed=Number((e.target as HTMLSelectElement).value);};
let travel={distance:0,velocity:0},desiredDistance=0,inputObserver:Observer|undefined,arrival:(()=>void)|undefined;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storage:Storage|null=null;try{storage=localStorage;}catch{}
let memory=readMemory(storage),sound=false,narratorSpeaking=false,readingMusicConsent=false,studyGameMode=false;
const studyUI=createWorldStudyUI({mount:experience,world:()=>world,open:openStudy,close:closeStudy,show:showDrawer,announce});
const project=createProjectController({storage,world:()=>world,visit:visitStudy,show:showDrawer,announce,finish:()=>{dialog.close();closeStudy();finishJourney();},onStart:()=>setStudyGameMode(true)});
function setStudyGameMode(value:boolean){
 studyGameMode=value;
 document.body.classList.toggle('study-game-mode',value);
 world?.setStudyMode(value);
 if(!value){studyUI.hide();if(world?.studying)closeStudy();}
 project.sync();
 hotspotLayoutAt=0;
}
function closeStudy(){if(!world?.studying)return;world.closeStudy();experience.dataset.study='none';studyUI.sync();project.sync();$('#menu-button').focus({preventScroll:true});if(!readingMode&&!dialog.open&&!exploring)inputObserver?.enable();}
function openStudy(id:string){if(!world||readingMode)return;if(!studyGameMode)setStudyGameMode(true);if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();inputObserver?.disable();world.setPaused(false);if(world.openStudy(id)){experience.dataset.study=id;studyUI.sync();project.enter(id);studyUI.sync();$(world.studyState()?.challenge?'#study-game':'#study-next').focus({preventScroll:true});announce(`Inspecting ${exhibitById(id)?.name}. Use the page arrows, tap the model, or choose Aa for text and sources.`);}}
async function visitStudy(id:string){const ex=exhibitById(id);if(!ex)return;if(!studyGameMode)setStudyGameMode(true);if(!worldAvailable||readingMode)await enterWorld();if(!world||readingMode)return;jumpTo(ex.stop,false,()=>openStudy(id),true);}
reading.addEventListener('click',event=>{const b=event.target instanceof Element?event.target.closest<HTMLElement>('[data-study-visit]'):null;if(b?.dataset.studyVisit)void visitStudy(b.dataset.studyVisit);});
function stopFilmMusic(){$('#film-frame').replaceChildren();$('#film-player').hidden=true;const button=$('#film-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play The Godfather in the background');button.textContent='♫ Godfather';}
let concertIndex:number|null=null,youtubeAutoStarted=false,userStoppedYouTube=false;
type UnderworldDest='terrace'|'overlook'|'customs'|'shops'|'concert'|'portraits'|'falls-terrace'|'waterfalls';
const underworldOrder:UnderworldDest[]=['overlook','terrace','customs','shops','concert','portraits','falls-terrace','waterfalls'];
const underworldLabels:Record<UnderworldDest,string>={
 overlook:'El Mirador · Look Down at Living World',
 terrace:'Arrival Terrace · Welcome Home',
 customs:'Ofrenda Customs Gateway',
 shops:'Calle de los Espíritus · Shops & City',
 concert:'Plaza de los Ancestros · Guitarist & Gala',
 portraits:'Salón de los Retratos · West Wing',
 'falls-terrace':'Jardín de Alebrijes · East Wing',
 waterfalls:'Marigold Falls & Skyline Overlook',
};
let underworldDest:UnderworldDest='terrace';
let presenterOpen=false,presenterTopicId='';
function renderPresenterPanel(){
 const panel=$('#presenter-panel'),btn=$('#present-button');
 btn.setAttribute('aria-pressed',String(presenterOpen));
 document.body.classList.toggle('presenter-open',presenterOpen);
 hotspotLayoutAt=0;
 if(!presenterOpen){panel.hidden=true;return;}
 const topic=presenterTopicId?presentationTopics.find(t=>t.id===presenterTopicId)??presentationTopicFor(currentChapter,!!world?.exploringUnderworld):presentationTopicFor(currentChapter,!!world?.exploringUnderworld);
 panel.hidden=false;
 panel.innerHTML=`<div class="presenter-head"><span>10E Group Presentation · 7 Members</span><button id="presenter-close" type="button" aria-label="Close presentation notes">×</button></div><div class="presenter-tabs" role="tablist" aria-label="Presentation speakers">${presentationTopics.map(t=>`<button type="button" data-ptopic="${t.id}" aria-selected="${t.id===topic.id}">${t.topic}</button>`).join('')}</div><div class="presenter-speaker-meta"><strong>${topic.speaker}</strong> · <span>${topic.role}</span> · <time>${topic.timing}</time></div><h3 class="presenter-title">${topic.heading}</h3><p class="presenter-lead"><strong>Focus:</strong> ${topic.leadQuestion}</p><blockquote class="presenter-script">${topic.spokenScript}</blockquote><ul class="presenter-points">${topic.talkingPoints.map(pt=>`<li>${pt}</li>`).join('')}</ul><div class="presenter-qa"><span class="presenter-qa-label">Q&amp;A Check:</span>${topic.qaPrompt.map((q,i)=>`<details${i===0?' open':''}><summary>${q.question}</summary><p>${q.answer}</p></details>`).join('')}</div><div class="presenter-actions"><button type="button" id="presenter-overlook" class="quiet-button">Look Down from Afterworld 👁</button></div>`;
}
$('#present-button').onclick=()=>{presenterOpen=!presenterOpen;if(presenterOpen)presenterTopicId='';renderPresenterPanel();};
$('#presenter-panel').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.id==='presenter-close'){presenterOpen=false;renderPresenterPanel();}
 else if(b.dataset.ptopic){presenterTopicId=b.dataset.ptopic;renderPresenterPanel();}
 else if(b.id==='presenter-overlook'){if(!world)return;enterOtherWorld('overlook');}
});
$('#escort-follow').onclick=()=>{world?.followEscort();announce('Following your remembered loved one and lantern toward the concert.');};
$('#afterlife-nav').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-uw-jump]');if(b?.dataset.uwJump)enterOtherWorld(b.dataset.uwJump as UnderworldDest);});
$('#interact-chip').onclick=()=>{
 const act=contextAction();if(!act||!world)return;
 world.triggerInteraction(act.kind);
 cityAudio.playInteractionChime(act.kind);
 const toast=$('#lantern-message');toast.textContent=act.message;toast.hidden=false;
 window.setTimeout(()=>{toast.hidden=true;},2400);
 announce(act.message);
};
$('#escort-overlook').onclick=()=>enterOtherWorld('overlook');
$('#escort-replay').onclick=()=>{world?.replayEscort();world?.followEscort();announce('Replaying the lantern walk through Ofrenda Customs to the Grand Concert.');};
let lastEscortDead:boolean|null=null,lastEscortMsg='',lastEscortCx='',lastEscortCy='',lastDistrictLabel='',lastUwDest='',lastInteractHidden:boolean|null=null,lastInteractText='';
function syncEscortTracker(){
 const bar=$('#escort-tracker'),nav=$('#afterlife-nav');
 const inDead=!!world?.exploringUnderworld&&!ending;
 if(lastEscortDead!==inDead){lastEscortDead=inDead;bar.hidden=!inDead;nav.hidden=!inDead;}
 if(!inDead||!world)return;
 const st=world.escortStatus();
 const name=(memory?.dedication?.trim()||'Your loved one');
 const stageMsg=st.arrived?`🎸 ${name}’s lantern arrived at the Grand Concert`:st.stage==='promenade'?`🏮 Walking Calle de los Espíritus → Concert`:st.stage==='customs'?`🏮 Passing Ofrenda Customs`:`🏮 Welcomed at Arrival Terrace`;
 if(lastEscortMsg!==stageMsg){lastEscortMsg=stageMsg;$('#escort-status-text').textContent=stageMsg;}
 const cam=world.camera.position;
 const dot=$('#afterlife-dot');
 if(dot){
  const cx=Math.max(8,Math.min(112,60+(cam.x-58)*1.55)).toFixed(1);
  const cy=Math.max(8,Math.min(82,22+(cam.z+172)*1.28)).toFixed(1);
  if(lastEscortCx!==cx){lastEscortCx=cx;dot.setAttribute('cx',cx);}
  if(lastEscortCy!==cy){lastEscortCy=cy;dot.setAttribute('cy',cy);}
 }
 const labelText=underworldLabels[underworldDest].split('·')[0].trim();
 if(lastDistrictLabel!==labelText){lastDistrictLabel=labelText;$('#afterlife-district-label').textContent=labelText;}
 if(lastUwDest!==underworldDest){lastUwDest=underworldDest;document.querySelectorAll<HTMLButtonElement>('[data-uw-jump]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.uwJump===underworldDest)));}
}
type RoomAction={label:string;kind:'candle'|'hearth'|'wheel'|'music'|'shop';message:string};
function contextAction():RoomAction|null{
 if(readingMode||ending||dialog.open||checkpoint.open||world?.studying)return null;
 if(world?.exploringUnderworld){
  if(underworldDest==='shops')return {label:'🛍️ Browse Spirit Shop',kind:'shop',message:'Warm glow & fiesta chimes greet visitors along Calle de los Espíritus.'};
  if(underworldDest==='concert')return {label:'🎸 Ring Concert Bell',kind:'music',message:'Marigold concert glow shimmers across Plaza de los Ancestros.'};
  return {label:'🕯️ Light Spirit Lamp',kind:'candle',message:'Your remembrance lamp brightens across the City of the Dead.'};
 }
 if(['home','preparation','kitchen','cemetery','tomb','tombs','garden'].includes(currentChapter))return {label:'🕯️ Light Altar Candle',kind:'candle',message:'The warm altar candlelight flares gently in response to your presence.'};
 if(['hearth-parlor','family','overlook'].includes(currentChapter))return {label:'🔥 Warm Hearth Glow',kind:'hearth',message:'Embers brighten across the family hearth.'};
 if(['pottery-studio','workshop','alebrije-workshop'].includes(currentChapter))return {label:'🏺 Spin Potter’s Wheel',kind:'wheel',message:'Beeswax & kiln light gleam warmly inside the craft studio.'};
 if(['music-salon','luthier-home','celebration','plaza','artisan-courtyard'].includes(currentChapter))return {label:'🎸 Strum Serenata',kind:'music',message:'Warm courtyard strings echo across the doorway.'};
 return null;
}
function syncContextAction(){
 const chip=$<HTMLButtonElement>('#interact-chip'),act=contextAction();
 const hide=!act||!worldAvailable;
 if(lastInteractHidden!==hide){lastInteractHidden=hide;chip.hidden=hide;}
 if(!hide&&act&&lastInteractText!==act.label){lastInteractText=act.label;chip.textContent=act.label;}
}
function syncCheckpointHud(){
 const hud=$('#checkpoint-hud'),label=$('#cp-label'),prev=$<HTMLButtonElement>('#cp-prev'),next=$<HTMLButtonElement>('#cp-next');
 if(!worldAvailable||ending||readingMode){hud.hidden=true;return;}
 if(world?.exploringUnderworld){
  hud.hidden=false;
  const idx=Math.max(0,underworldOrder.indexOf(underworldDest));
  label.textContent=`${idx+1}/${underworldOrder.length} · ${underworldLabels[underworldDest]}`;
  prev.disabled=false;prev.setAttribute('aria-label',idx===0?'Return to Living World':'Previous Other World checkpoint');
  next.disabled=idx>=underworldOrder.length-1;next.setAttribute('aria-label','Next Other World checkpoint');
  return;
 }
 if(currentChapter==='threshold'&&!tourPlaying&&!exploring){hud.hidden=true;return;}
 hud.hidden=false;
 const idx=Math.max(0,stops.findIndex(s=>s.id===currentChapter));
 const stop=stops[idx]??stops[0];
 label.textContent=`${idx+1}/${stops.length} · ${stop.name}`;
 prev.disabled=idx<=0;prev.setAttribute('aria-label','Previous checkpoint');
 next.disabled=false;next.setAttribute('aria-label',stop.id==='garden'?'Cross into the World of the Dead':'Next checkpoint');
}
function syncOtherWorldButton(){const inDead=!!world?.exploringUnderworld&&!ending;const btn=$('#other-world-button');btn.setAttribute('aria-pressed',String(inDead));btn.textContent=inDead?'← Living':'✨ Afterlife';btn.setAttribute('aria-label',inDead?'Return to the Living World':'Cross to the World of the Dead');}
function enterOtherWorld(focus:UnderworldDest='terrace'){
 if(!world)return;
 autoStartEntryYouTube();
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(exploring)setExplore(false);
 pauseTour();cancelHostStory();
 if(ending){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;}
 if(progress<.215)placeAt(.91);
 world.setLanternName(memory?.dedication||'Nuestra Familia');
 underworldDest=focus;
 world.visitUnderworldPlace(focus);
 document.body.classList.add('underworld-exploring');
 hotspotLayoutAt=0;
 $('#farewell').hidden=true;
 $('#explore').hidden=true;
 $('#exit-underworld').textContent='← Living World';
 $('#exit-underworld').hidden=false;$('#touch-controls').hidden=false;
 syncOtherWorldButton();syncConcertUI();syncCheckpointHud();syncEscortTracker();
 if(presenterOpen){presenterTopicId='';renderPresenterPanel();}
 announce(`World of the Dead: ${underworldLabels[focus]}. Walk with WASD or arrows and drag to look.`);
}
function syncConcertUI(){
 document.body.classList.toggle('concert-bar-open',concertIndex!==null);
}
function enterLivingTownConcert(playSong1=true){
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(world?.exploringUnderworld){world.cancelFinale();world.exploreUnderworld(false);document.body.classList.remove('underworld-exploring');$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncCheckpointHud();}
 if(ending)exitEnding();
 if(world)jumpTo('plaza',false,undefined,true);
 if(playSong1)playConcertMusic(0);else syncConcertUI();
}
function enterWorldOfDeadConcert(playSong2=true){
 enterOtherWorld('concert');
 if(playSong2)playConcertMusic(1);else syncConcertUI();
}
function autoStartEntryYouTube(){
 if(youtubeAutoStarted||userStoppedYouTube||sound||!$('#film-player').hidden||concertIndex!==null)return;
 youtubeAutoStarted=true;
 playConcertMusic(0,true);
}
function nudgeConcertPlayback(){
 const frame=$('#concert-frame iframe') as HTMLIFrameElement|null;
 if(!frame?.contentWindow||concertIndex===null||userStoppedYouTube)return;
 try{
  frame.contentWindow.postMessage(JSON.stringify({event:'listening',id:1}),'*');
  frame.contentWindow.postMessage(JSON.stringify({event:'command',func:'unMute',args:[]}),'*');
  frame.contentWindow.postMessage(JSON.stringify({event:'command',func:'playVideo',args:[]}),'*');
 }catch{}
}
let concertGestureBound=false;
function armConcertGestureUnlock(){
 if(concertGestureBound)return;
 concertGestureBound=true;
 const unlock=()=>{
  window.removeEventListener('pointerdown',unlock,true);
  window.removeEventListener('keydown',unlock,true);
  concertGestureBound=false;
  nudgeConcertPlayback();
 };
 window.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 window.addEventListener('keydown',unlock,{capture:true,passive:true});
}
$('#concert-next').onclick=()=>{playConcertMusic(concertIndex===0?1:0);};
$('#concert-player-close').onclick=()=>{userStoppedYouTube=true;stopConcertMusic();};
$('#concert-player-toggle').onclick=()=>{const player=$('#concert-player'),min=player.classList.toggle('minimized'),btn=$('#concert-player-toggle');btn.textContent=min?'▴':'▾';btn.setAttribute('aria-expanded',String(!min));btn.setAttribute('aria-label',min?'Expand player':'Minimize player');hotspotLayoutAt=0;};
function stopConcertMusic(){$('#concert-frame').replaceChildren();const player=$('#concert-player');player.hidden=true;player.classList.add('minimized');const btn=$('#concert-player-toggle');btn.textContent='▴';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','Expand player');concertIndex=null;const button=$('#concert-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play YouTube soundtrack (Track 1 → Track 2)');button.textContent='♪ YouTube';const status=content.querySelector('#concert-status');if(status)status.textContent='YouTube paused. Choose Track 1 or Track 2 anytime.';syncConcertUI();musicLibrary.sync();hotspotLayoutAt=0;}
function playConcertMusic(startIndex=0,minimized?:boolean){
 userStoppedYouTube=false;
 if(sound)toggleSound();
 stopFilmMusic();
 musicLibrary.stopExternal();
 const player=$('#concert-player');
 const keepMinimized=minimized??(concertIndex===null?true:player.classList.contains('minimized'));
 concertIndex=startIndex;
 const song=concertSongs[startIndex]??concertSongs[0];
 const frame=document.createElement('iframe');
 frame.title=`${song.title}`;
 frame.src=concertEmbedUrl(startIndex,location.origin);
 frame.allow='autoplay; encrypted-media; picture-in-picture';
 frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.addEventListener('load',()=>{nudgeConcertPlayback();});
 $('#concert-frame').replaceChildren(frame);
 $('#concert-player-title').textContent=startIndex===0?'♫ Track 1 · Living':'♫ Track 2 · Afterlife';
 $<HTMLAnchorElement>('#concert-youtube-link').href=song.url;
 player.classList.toggle('minimized',keepMinimized);
 const toggleBtn=$('#concert-player-toggle');
 toggleBtn.textContent=keepMinimized?'▴':'▾';
 toggleBtn.setAttribute('aria-expanded',String(!keepMinimized));
 toggleBtn.setAttribute('aria-label',keepMinimized?'Expand player':'Minimize player');
 player.hidden=false;
 armConcertGestureUnlock();
 const button=$('#concert-music');
 button.setAttribute('aria-pressed','true');
 button.setAttribute('aria-label','Stop YouTube soundtrack');
 button.textContent=startIndex===0?'♫ Stop Track 1':'♫ Stop Track 2';
 const status=content.querySelector('#concert-status');
 if(status)status.textContent=startIndex===0?`Playing Track 1 (${concertSongs[0].id}) — chains into Track 2 automatically.`:`Playing Track 2 (${concertSongs[1].id}).`;
 visitControls.close();
 syncConcertUI();
 musicLibrary.sync();
 hotspotLayoutAt=0;
}
window.addEventListener('message',event=>{
 if(concertIndex!==0||!event.origin.includes('youtube'))return;
 try{const data=typeof event.data==='string'?JSON.parse(event.data):event.data;if(data?.event==='infoDelivery'&&data?.info?.playerState===0)playConcertMusic(1);}catch{}
});
$('#concert-music').setAttribute('aria-pressed','false');$('#concert-music').setAttribute('aria-label','Play YouTube Track 1 and chain Track 2');
$('#concert-music').onclick=()=>{if(concertIndex!==null){userStoppedYouTube=true;stopConcertMusic();return;}playConcertMusic(0);};
$('#film-music').setAttribute('aria-pressed','false');$('#film-music').setAttribute('aria-label','Play The Godfather in the background');
$('#film-music').onclick=()=>{if(!$('#film-player').hidden){stopFilmMusic();return;}stopConcertMusic();if(sound)toggleSound();musicLibrary.stopExternal();const frame=document.createElement('iframe');frame.title='The Godfather background soundtrack';frame.src='https://www.youtube.com/embed/AJgE_dLWsuQ?autoplay=1&loop=1&playlist=AJgE_dLWsuQ&rel=0&playsinline=1&origin='+encodeURIComponent(location.origin);frame.allow='autoplay; encrypted-media';frame.tabIndex=-1;frame.referrerPolicy='strict-origin-when-cross-origin';$('#film-frame').replaceChildren(frame);$('#film-player').hidden=false;$('#film-music').setAttribute('aria-pressed','true');$('#film-music').setAttribute('aria-label','Stop The Godfather background music');$('#film-music').textContent='♫ Stop Godfather';visitControls.close();};
const cityAudio=createCityAudio({onState:(state:string)=>{$('#world').dataset.music=state;if(state==='unavailable'){sound=false;updateSoundButtons();musicLibrary.sync();announce('The music could not load. You can continue the full journey.');}}});
let manualTrackSelected=false;
function recommendedTrackForWorld(){
 if(world?.exploringUnderworld)return 'lantern-overture';
 if(currentChapter==='market'||currentChapter==='crossing'||currentChapter==='plaza')return 'marigold';
 if(currentChapter==='celebration'||currentChapter==='plazuela')return 'courtyard';
 if(['home','family','playroom','overlook','cemetery','tomb','tombs','graves','garden'].includes(currentChapter))return 'candlelight';
 return 'courtyard';
}
const musicLibrary=createMusicLibrary({content,show:showDrawer,play:id=>{manualTrackSelected=true;readingMusicConsent=readingMode;stopFilmMusic();stopConcertMusic();cityAudio.selectTrack(id);if(!sound)toggleSound();else refreshCityAudio();},stop:()=>{manualTrackSelected=false;stopFilmMusic();stopConcertMusic();if(sound)toggleSound();},selected:()=>cityAudio.selected,playing:()=>sound,volume:()=>cityAudio.volume,setVolume:value=>cityAudio.setVolume(value),playConcert:idx=>{if(idx===0&&world?.exploringUnderworld)enterLivingTownConcert(true);else playConcertMusic(idx);},stopConcert:stopConcertMusic,concertActive:()=>concertIndex!==null,concertIndex:()=>concertIndex,visitConcert:place=>{if(place==='afterlife')enterWorldOfDeadConcert(false);else if(place==='plaza')enterLivingTownConcert(false);else{dialog.close();if(readingMode)toggleRead(false,false);jumpTo(place,true,undefined,true);}}});
$('#sound-library').onclick=()=>musicLibrary.open();
$('#reading-music').onclick=()=>musicLibrary.open();
function updateSoundButtons(){for(const id of ['music-button','sound-toggle']){const button=document.querySelector<HTMLButtonElement>('#'+id);if(button){button.setAttribute('aria-pressed',String(sound));if(id==='sound-toggle')button.lastElementChild!.textContent=sound?'On':'Off';}}}
function refreshCityAudio(){const listening=(dialog.open&&!!content.querySelector('#music-library'))||(readingMode&&readingMusicConsent);if(listening){audioPosition[0]=-19.5;audioPosition[1]=1.75;audioPosition[2]=-31.2;}else if(world){const p=world.camera.position;audioPosition[0]=p.x;audioPosition[1]=p.y;audioPosition[2]=p.z;}else{const p=journeyPose(progress).position;audioPosition[0]=p[0];audioPosition[1]=p[1];audioPosition[2]=p[2];}if(sound&&!manualTrackSelected&&concertIndex===null&&!listening)cityAudio.selectTrack(recommendedTrackForWorld());cityAudio.update({position:audioPosition,paused:(readingMode&&!readingMusicConsent)||(dialog.open&&!content.querySelector('#music-library'))||checkpoint.open||document.hidden,ducked:narratorSpeaking,quiet:!listening&&!world?.exploringUnderworld&&(ending||['cemetery','tomb','tombs','graves','garden'].includes(currentChapter))});}
const hostUI=createHostStoryUI({mount:experience,prepare:()=>{stopTravel();checkpointDelay?.kill();seenCheckpoints.add(currentChapter);},speaking:(id,active)=>{world?.setHostSpeech(id,active);narratorSpeaking=active;refreshCityAudio();},closed:()=>{document.body.classList.remove('host-story-open');($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}});
function cancelHostStory(){hostUI.cancel();document.body.classList.remove('host-story-open');hotspotLayoutAt=0;}
function showHostStory(id:string){if(checkpoint.open)checkpoint.close();hostUI.show(id);document.body.classList.add('host-story-open');hotspotLayoutAt=0;}
const guideTour=createGuideTour({show:(id:string)=>showHostStory(id)});
function setGuide(value:boolean){guideTour.setEnabled(value);world?.setGuide(value);checkpointDelay?.kill();$('#guide-button').setAttribute('aria-pressed',String(value));announce(value?'Guide enabled. Stories begin when you arrive at a place.':'Guide turned off.');if(!value)cancelHostStory();}
$('#guide-button').onclick=()=>setGuide(!guideTour.enabled);
$('#enter-guided').onclick=()=>{setStudyGameMode(false);autoStartEntryYouTube();setGuide(true);presenterOpen=true;presenterTopicId='';renderPresenterPanel();jumpTo('street');};
$('#enter-world-game').onclick=()=>{setStudyGameMode(true);setGuide(false);if(presenterOpen){presenterOpen=false;renderPresenterPanel();}autoStartEntryYouTube();void project.start();};
$('#intro-other-world').onclick=()=>{setStudyGameMode(false);enterOtherWorld('terrace');};
$('#other-world-button').onclick=()=>{if(!world)return;if(world.exploringUnderworld&&!ending)exitUnderworldExplore();else enterOtherWorld('terrace');};
$<HTMLSelectElement>('#dock-track').onchange=e=>{const val=(e.target as HTMLSelectElement).value;if(val==='auto'){manualTrackSelected=false;if(sound){cityAudio.selectTrack(recommendedTrackForWorld());refreshCityAudio();}}else{manualTrackSelected=true;stopFilmMusic();stopConcertMusic();cityAudio.selectTrack(val);if(!sound)toggleSound();else refreshCityAudio();}};
$<HTMLSelectElement>('#dock-quality').value=quality;
$<HTMLSelectElement>('#dock-quality').onchange=e=>{quality=(e.target as HTMLSelectElement).value;world?.setQuality(quality);};
$('#dock-motion').onclick=()=>{ambient=!ambient;world?.setMotion(ambient);$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';};
$('#dock-chapters').onclick=()=>openMenu();
const captions:Record<string,{title:string;description:string;action?:string}>={
 threshold:{title:'Follow the light.',description:''},
 street:{title:'Every memory\nfinds its way home.',description:'In Mexico, Día de Muertos welcomes the memory of loved ones with flowers, food, and candlelight. November 1 and 2 are days to remember, together.',action:'Step into the home'},
 home:{title:'A place at\nthe table, always.',description:'Families arrange ofrendas: offerings for those they remember. A favorite food, a portrait, water, and flowers make that welcome personal.',action:'Discover the offerings'},
 'music-salon':{title:'Songs in\nthe parlor.',description:'Beside the entryway, a family music and reading salon opens onto Calle de las Flores with an upright piano, guitar, bookshelves, and painted portraits.',action:'Explore the salon'},
 'hearth-parlor':{title:'Warmth by\nthe hearth.',description:'Through the colonial stone arch past the ofrenda, equipale armchairs and a woven rug gather around an adobe fireplace.',action:'Explore the parlor'},
 family:{title:'There is room\nfor everyone.',description:'A meal, a story, a familiar laugh. In this imagined home, remembrance brings the family together around the table.',action:'Look around the family home'},
 playroom:{title:'Small joys,\nshared.',description:'Upstairs, two children share a game while the family gathers below. This imagined home makes room for everyday life alongside remembrance.',action:'Look around the playroom'},
 overlook:{title:'A home full\nof life.',description:'A private bedroom and a shared study sit beside the children’s playroom. Explore the upstairs rooms, then return along the same staircase.',action:'Explore the bedroom & lounge'},
 celebration:{title:'Stay a little.\nCelebrate together.',description:'Follow the warm lights into a courtyard filled with food, dancing, and company. A gathering imagined for our neighborhood.',action:'Explore the courtyard'},
 plazuela:{title:'The life\nof the square.',description:'Under the covered shops, bread is shared and flowers are gathered. Neighbors meet by the fountain while a family prepares its courtyard for the evening.',action:'Explore the square'},
 'everyday-street':{title:'A place\ncalled home.',description:'Neighbors prepare flowers beside a bicycle repair porch. Everyday work and family homes share this street with the celebration. Stop beside the bench and look into the porch.',action:'Walk along the street'},
 crossing:{title:'Follow the marigolds.',description:'Across the water, another part of the neighborhood glows with lanterns. This imagined crossing follows the flower-lined paths of our journey.',action:'Explore the crossing'},
 market:{title:'An evening of color.',description:'Flowers, bread, handmade objects, and conversation fill this imagined market. Look up: warm windows and roof terraces carry the neighborhood into the night.',action:'Explore the market'},
 'artisan-courtyard':{title:'Barrio de los Artesanos.',description:'East of Lantern Market opens an artisans’ courtyard with a Talavera fountain, playing children, a serenata trio, and three open craft workshops.',action:'Explore the courtyard'},
 'pottery-studio':{title:'Shaped from\nclay and wax.',description:'Inside Taller de Alfarería y Velas, a potter shapes terracotta vessels beside shelves of hand-dipped golden beeswax veladoras.',action:'Explore the studio'},
 'alebrije-workshop':{title:'Dreamed in\nvibrant color.',description:'In Casa de Alebrijes y Papel Picado, artisans carve bright guardian creatures alongside stacks of hand-cut paper banners.',action:'Explore the workshop'},
 'luthier-home':{title:'Strings carved\nby hand.',description:'At Casa del Laudero, handcrafted guitars rest on cedar benches beside a family altar lit by candles and portraits.',action:'Explore the home'},
 workshop:{title:'Made with care.',description:'Step inside a home where paper flowers and decorations are taking shape. This imagined workshop shows neighbors preparing the welcome together.',action:'Look around the workshop'},
 kitchen:{title:'A taste of home.',description:'Bread, cookware, and a shared table fill this family kitchen. Food can carry memories of people we love; this home is an original imagined scene.',action:'Explore the kitchen'},
 preparation:{title:'Room for our memories.',description:'A family arranges a portrait, flowers, and a garland. Every home has its own way of making space for remembrance.',action:'Look around this home'},
 avenue:{title:'A neighborhood, alive.',description:'Neighbors greet each other along the sidewalks, check lantern stalls, and stroll beneath glowing arches toward the cemetery.',action:'Walk with the neighbors'},
 cemetery:{title:'A light for every memory.',description:'Families decorate graves with marigolds, candles, and family altars—and ahead down the central walk stands the open doorway of the guitarist’s tomb.',action:'Walk among the graves'},
 tomb:{title:'Inside the guitarist’s tomb\n& altar.',description:'Candlelight fills Panteón del Cantor around the carved coffin, inlaid ivory guitar, sombreros, and towering tiered ofrenda inside.',action:'Inspect the guitarist’s tomb'},
 tombs:{title:'Tombs & Tomb 4\nside altars.',description:'Marigold arches and matching side altars flank Tomb 4 along the quiet cemetery lane, lit by veladoras and surrounded by family offerings.',action:'Inspect Tomb 4 side altars'},
 graves:{title:'Love stays with us.',description:'Flowers, food, and candlelight can make remembrance personal. Walk beside the graves or cross straight into the World of the Dead beyond the bridge.',action:'Explore the cemetery'},
 plaza:{title:'Life fills\nthe streets.',description:'A singer, mariachis, and the Living Town Parade celebrate around the bandstand. Listen to Song 1 or cross anytime to Concert 2 in the World of the Dead.',action:'Concert 1 & Living Parade'},
 garden:{title:'One last light\n— or cross the bridge.',description:'Light a remembrance candle, take a quiet look, or cross the glowing Marigold Sky-Bridge directly into the World of the Dead.',action:'Cross to the World of the Dead ✨'},
};
function announce(text:string){$('#announcement').textContent=text;}
function checkpointStory(id:string){
 cancelHostStory();
 const story=checkpoints[id];if(!story||ending||readingMode||exploring||dialog.open||checkpoint.open||world?.isReleasing)return;
 seenCheckpoints.add(id);stopTravel();world?.setPaused(true);
 $('#checkpoint-content').innerHTML=`<h2 id="checkpoint-title" aria-live="polite"></h2><p class="checkpoint-translation">${story.english}</p><p class="checkpoint-story">${story.text}</p><a class="checkpoint-source" href="${story.source}" target="_blank" rel="noreferrer">Explore the cultural source ${icon('arrow')}</a><div class="checkpoint-actions">${id==='garden'?`<button id="checkpoint-other-world" class="primary-button">Enter World of the Dead ✨</button><button id="checkpoint-candle" class="quiet-button">Light a remembrance candle ${icon('flower')}</button>`:`<button id="checkpoint-look" class="primary-button">Look around here ${icon('compass')}</button>`}<button id="checkpoint-continue" class="text-link">${id==='garden'?'Cross the Sky-Bridge ✨':'Continue the journey'} ${icon('arrow')}</button></div>`;
 document.body.classList.add('checkpoint-open');checkpoint.showModal();refreshCityAudio();
 const title=$('#checkpoint-title');
 const words=(text:string)=>{title.replaceChildren(...text.split(' ').map(word=>{const span=document.createElement('span');span.className='morph-word';span.textContent=word+' ';return span;}));};
 words(story.english);title.lang='en';
 if(!reduced.matches){wordMotion=gsap.timeline().to(title.children,{opacity:0,y:-5,rotationX:20,filter:'blur(3px)',duration:.65,stagger:.04,ease:'power2.in',delay:12,onComplete:()=>{words(story.spanish);title.lang='es';gsap.fromTo(title.children,{opacity:0,y:6,rotationX:-20,filter:'blur(3px)'},{opacity:1,y:0,rotationX:0,filter:'blur(0px)',duration:.9,stagger:.04,ease:'power3.out'});}});}
}
function scheduleCheckpoint(){
 checkpointDelay?.kill();if(hostUI.open||guideTour.enabled||tourPlaying)return;const stop=stops.find(s=>s.id===currentChapter);
 if(!stop||stop.id==='threshold'||seenCheckpoints.has(stop.id)||Math.abs(route.distanceAt(stop.progress)-travel.distance)>1.2)return;
 const delay=Math.max(.9,(stop.id==='street'?10:7)-(world?.textAge??0));
 checkpointDelay=gsap.delayedCall(delay,()=>{if(Math.abs(route.distanceAt(stop.progress)-travel.distance)<1.2)checkpointStory(stop.id);});
}
function syncChapter(force=false){
 const chapter=chapterAt(progress);if(chapter.id===currentChapter&&!force){syncCheckpointHud();return;}currentChapter=chapter.id;
 cancelHostStory();$('#hear-host').hidden=!hostStories[chapter.id];$('#hear-host').innerHTML=(narrationManifest[chapter.id as keyof typeof narrationManifest]?'Hear the guide ':'Read the guide ')+icon('book');
 const copy=captions[chapter.id]??captions.cemetery;hotspotLayoutAt=0;experience.dataset.chapter=chapter.id;$('#chapter-title').textContent=copy.title;$('#chapter-description').textContent=copy.description;$('#chapter-action').textContent=copy.action??'';$('#chapter-action').hidden=!copy.action;$('#place-name').textContent=chapter.name;
 $('.world-header .wordmark').tabIndex=chapter.id==='threshold'?-1:0;
 $('#previous').toggleAttribute('disabled',chapter.id==='threshold');$('#next').setAttribute('aria-label',chapter.id==='garden'?'Cross to the World of the Dead':'Next place');$('#explore').hidden=chapter.id==='threshold'||!!world?.exploringUnderworld;$('#finish-journey').hidden=chapter.id!=='garden'||ending;
 document.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{if(b.dataset.stop===chapter.id){b.setAttribute('aria-current','step');const strip=b.parentElement;if(strip&&strip.scrollWidth>strip.clientWidth){strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;}}else b.removeAttribute('aria-current');});
 syncConcertUI();syncOtherWorldButton();syncCheckpointHud();syncEscortTracker();syncContextAction();
 if(presenterOpen&&!presenterTopicId)renderPresenterPanel();
 if(ambient&&!reduced.matches)gsap.fromTo('.chapter-caption',{opacity:.25,y:12},{opacity:1,y:0,duration:.55,ease:'power3.out',overwrite:true});
}
async function visitNightPlace(id:string){
 const place=nightPlaces.find(p=>p.id===id);if(!place)return;
 if(threeDisabled||worldFailed){announce('Evening interiors need 3D. The complete reading view is available.');return;}
 if(!world&&!await prepareWorld())return;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();
 if(readingMode)toggleRead(false,false);
 pauseTour();cancelHostStory();
 if(id==='tomb'&&currentChapter!=='tomb')jumpTo('tomb',false);
 else if(progress<.215)jumpTo('street',false);
 setExplore(true);
 world?.visitPlace(id);experience.dataset.nightPlace=id;$('#place-name').textContent=place.title;
 $('#chapter-title').textContent=place.title;$('#chapter-description').textContent=place.description;
 $('#chapter-action').hidden=true;$('#hear-host').hidden=true;announce(place.title+'. '+place.description);
}
function setExplore(value:boolean){
 if(!value&&experience.dataset.nightPlace){delete experience.dataset.nightPlace;syncChapter(true);}
 hotspotLayoutAt=0;clearTouch();pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(value&&progress<.215)jumpTo('street',false);stopTravel();exploring=value;experience.dataset.mode=value?'explore':'guided';world?.setMode(value?'explore':'guided');if(value)inputObserver?.disable();else if(!readingMode)inputObserver?.enable();
 $('#explore').innerHTML=`${icon(value?'arrow':'compass')}<span>${value?'Done':'Explore'}</span>`;$('#movement-hint').textContent=value?'WASD to walk · drag to look · Esc to return':'Scroll to keep walking';$('#touch-controls').hidden=!value;document.body.classList.toggle('exploring',value);if(value)announce('Walking mode. Use WASD or arrow keys to walk, drag to look, and Escape to return. Touch walking buttons are available on small screens.');
}
function scrollWindowTo(y:number){programmaticScrollUntil=performance.now()+180;window.scrollTo(0,y);}
function scrollForDistance(distance:number){return distance/route.length*Math.max(0,rail.offsetHeight-innerHeight);}
function stopTravel(){
 cancelDirectVisit();gsap.killTweensOf(window);arrival=undefined;desiredDistance=travel.distance;travel.velocity=0;
 if(!readingMode){scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;ScrollTrigger.update();}
}
function placeAt(value:number){
 progress=value;travel={distance:route.distanceAt(value),velocity:0};desiredDistance=narrative.distance=travel.distance;scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);world?.setProgress(value);syncChapter(true);ScrollTrigger.update();scheduleCheckpoint();
 const td=travel.distance.toFixed(2);if(lastTravelDist!==td){lastTravelDist=td;$('#world').dataset.travelDistance=td;}if(lastTravelSpd!=='0.00'){lastTravelSpd='0.00';$('#world').dataset.travelSpeed='0.00';}
}
let lastCursorHold='',lastTravelDist='',lastTravelSpd='';
function advanceJourney(_time:number,deltaMS:number){
 if(!world)return;
 const now=performance.now();
 const stop=stops.find(s=>s.id===currentChapter);
 guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:!!world.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||document.hidden,now});
 if(world.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||document.hidden){if(lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}return;}
 if(tourPlaying){
   const cursorActive=pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen;
   const holdStr=cursorActive?'true':'false';
   if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}
   const step=autoTour.update({distance:travel.distance,now,storyOpen:hostUI.open,cursorActive});
   if(step.closeStory)cancelHostStory();
   if(step.done){pauseTour();enterOtherWorld('terrace');return;}
   if(step.hold){if(step.snap!==undefined)placeAt(route.progressAt(step.snap));else if(travel.velocity)stopTravel();return;}
   desiredDistance=step.target!;
 }else if(heldTravel.size){desiredDistance=Math.max(0,Math.min(route.length,travel.distance+(heldTravel.has('ArrowUp')||heldTravel.has('PageUp')?-6:6)));}
 else if(manualUntil&&now>manualUntil){manualUntil=0;stopTravel();return;}
 const previous=travel.distance;travel=(heldTravel.size||manualUntil?advanceManualTravel(travel,desiredDistance,deltaMS/1000,tourSpeed,true):advanceTravel(travel,desiredDistance,deltaMS/1000,tourSpeed));
 if(Math.abs(travel.distance-previous)>.000001){if(hostUI.open)cancelHostStory();progress=route.progressAt(travel.distance);if(progress>.04)autoStartEntryYouTube();if(tourPlaying||heldTravel.size){scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;}world.setProgress(progress);syncChapter();scheduleCheckpoint();const td=travel.distance.toFixed(2),ts=Math.abs(travel.velocity).toFixed(2);if(lastTravelDist!==td){lastTravelDist=td;$('#world').dataset.travelDistance=td;}if(lastTravelSpd!==ts){lastTravelSpd=ts;$('#world').dataset.travelSpeed=ts;}}
 if(arrival&&Math.abs(travel.distance-desiredDistance)<.002&&Math.abs(travel.velocity)<.02){const complete=arrival;arrival=undefined;complete();}
}
function jumpTo(id:string,animate=true,onComplete?:()=>void,direct=false){
 if(!world||experience.getAttribute('aria-busy')==='true'){announce('The town is still preparing. You can open the reading view while you wait.');return;}
 pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore();
 const stop=stops.find(s=>s.id===id)??stops[1];if(exploring)setExplore(false);stopTravel();
 if(direct&&!reduced.matches){$('#world').style.opacity='0';directVisitTimer=window.setTimeout(()=>{directVisitTimer=undefined;placeAt(stop.progress);$('#world').style.opacity='1';onComplete?.();},180);return;}
 if(animate&&!reduced.matches){arrival=onComplete;desiredDistance=route.distanceAt(stop.progress);narrative.distance=desiredDistance;scrollWindowTo(scrollForDistance(desiredDistance));timeline?.progress(desiredDistance/route.length,true);ScrollTrigger.update();}
 else{placeAt(stop.progress);onComplete?.();}
}
function toggleRead(value:boolean,focus=true){
 readingMusicConsent=false;musicLibrary.stopExternal();
 visitControls.close();if(!value)readingMotion.leave();
 if(value)worldEntryRequest++;
 stopFilmMusic();
 stopConcertMusic();
 pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore();
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);gsap.killTweensOf(window);clearTouch();world?.setPaused(value);$('#world-error').hidden=true;
 if(value){stopTravel();readingReturnProgress=progress;readingMode=true;inputObserver?.disable();timeline?.scrollTrigger?.disable(false);reading.hidden=false;experience.hidden=true;rail.hidden=true;document.body.classList.add('reading-mode');history.replaceState(null,'','#read');scrollWindowTo(0);readingMotion.enter();if(focus)$('#reading-title').focus();}
 else{reading.hidden=true;rail.hidden=false;experience.hidden=false;document.body.classList.remove('reading-mode');history.replaceState(null,'',location.pathname);readingMode=false;timeline?.scrollTrigger?.enable(false,false);timeline?.scrollTrigger?.refresh();placeAt(readingReturnProgress);inputObserver?.enable();if(focus)$('#menu-button').focus();}
 refreshCityAudio();
}
function showDrawer(html:string){
 visitControls.close();
 if(readingMode)worldEntryRequest++;
 heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();
 if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();clearTouch();if(!dialog.open)returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;stopTravel();content.innerHTML=html;world?.setPaused(true);if(!dialog.open)dialog.showModal();document.body.classList.add('details-open');refreshCityAudio();
 if(ambient&&!reduced.matches)gsap.fromTo(dialog,{x:32,opacity:.4},{x:0,opacity:1,duration:.3,ease:'power3.out',clearProps:'transform,opacity'});
}
const heading=(title:string,body:string)=>`<h2 id="drawer-title">${title}</h2>${body}`;
function openDetail(id:string){
 if(id==='enter-other-world'){enterOtherWorld('terrace');return;}
 if(id.startsWith('night-')){void visitNightPlace(id.slice(6));return;}
 if(id.startsWith('host-')){showHostStory(id.slice(5));return;}
 if(id==='tomb-4-altars'){showDrawer(heading('Tomb 4 & matching side altars',`<p class="detail-lead">Cemetery lane shrines</p><p>Flanking Tomb 4 sit two matching masonry side altars draped in golden marigolds, brass candle holders, pan de muerto, sugar skulls, copal smoke, and framed portraits. Families gather here beside the graves through the night.</p><p class="source-note">Walk along either side of Tomb 4 or step straight north into Panteón del Cantor.</p>`));return;}
 if(id==='about'){showDrawer(heading('What is Día de Muertos?',`<p class="detail-lead">A welcome for the people we carry with us.</p><p>Día de Muertos, the Day of the Dead, is a living Mexican celebration of remembrance. In many communities, loved ones who have died are welcomed home through offerings, family gatherings, and visits to graves.</p><p>November 1 and 2 are especially important, though local calendars and customs differ. The celebration brings together Indigenous traditions and Catholic feast days; it continues to change through community and family life.</p><h3>Why all the color?</h3><p>Marigolds can mark a fragrant path home. Candlelight offers guidance. Favorite foods and portraits make remembrance personal. Calaveras, or skulls, bring craft, humor, and affection into a subject that also holds real grief.</p><h3>And the parade?</h3><p>Music, dance, and large contemporary parades are public expressions of the season. The heart of the tradition also lives in quiet homes, family stories, and local observances. This imagined neighborhood makes space for both.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read UNESCO's cultural account ${icon('arrow')}</a>`));return;}
 if(id==='concert'){showDrawer(heading('Concert 1 · Living Town Plaza & Parade',`<p class="detail-lead">Plaza de Santa Cecilia</p><p>At the heart of the neighborhood square, a female singer performs center stage while the <strong>Living Town Parade</strong>—featuring a marigold floral float, giant <em>mojiganga</em> Catrina puppets, drummers, and folkloric dancers—celebrates around the bandstand.</p><p><strong>Two-Concert Journey:</strong> Listen to <strong>Concert 1</strong> (<span lang="es">${concertSongs[0].id}</span>) here in the Living Town Plaza, or cross into the <strong>World of the Dead</strong> where the Afterlife Diva and the <strong>Calavera Parade</strong> perform <strong>Concert 2</strong> (<span lang="es">${concertSongs[1].id}</span>).</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-concert-play="0">Play Concert 1 (Song 1)</button><button class="quiet-button" data-complete-checkpoint="true">Cross to Concert 2 · World of the Dead →</button><button class="quiet-button" data-concert-play="1">Play Song 2</button><button class="text-link" data-concert-stop="true">Stop Concert</button></div><p id="concert-status" role="status">${concertIndex===0?`Playing Concert 1 (${concertSongs[0].id}) at Living Town Plaza — cross anytime to Concert 2 in the World of the Dead.`:'Press Play Concert 1 to enjoy the Living Town singer and parade, or cross to Concert 2 in the World of the Dead.'}</p><p class="source-note"><a href="${concertSongs[0].url}" target="_blank" rel="noreferrer">Open Song 1 on YouTube ↗</a> · <a href="${concertSongs[1].url}" target="_blank" rel="noreferrer">Open Song 2 on YouTube ↗</a></p><button class="text-link" data-open-detail="events">Open the community board ${icon('arrow')}</button>`));return;}
 if(id==='concert-market'){showDrawer(heading('Serenata del Farol · Live Market Concert',`<p class="detail-lead">Lantern Market Court</p><p>Under the criss-crossing paper banners of Lantern Market, a folkloric vocalist sings alongside mariachi guitar and trumpet while market neighbors dance around the glowing stage.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-local-track="marigold">Play Marigold Path (108 BPM)</button><button class="quiet-button" data-local-track="courtyard">Play Courtyard Waltz</button><button class="text-link" data-open-music="true">Open Listening Room</button></div><p class="source-note">Original festive arrangement for guitar and violin; pair with exploring the lantern-lit stalls and canals.</p>`));return;}
 if(id==='concert-plazuela'){showDrawer(heading('Serenata en la Plazuela · Courtyard Concert',`<p class="detail-lead">Plazuela de las Flores</p><p>Beside the arched colonnade and neighborhood bakery, an acoustic violin, classical guitar, and ballad vocalist share an intimate evening serenata while a courtyard couple waltzes nearby.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-local-track="courtyard">Play Courtyard Waltz (92 BPM)</button><button class="quiet-button" data-local-track="candlelight">Play After the Candlelight</button><button class="text-link" data-open-music="true">Open Listening Room</button></div><p class="source-note">Original acoustic chamber piece; walk closer to see the violinist’s bow and dancers’ steps up close.</p>`));return;}
 if(id==='concert-afterlife'){showDrawer(heading('Concert 2 · World of the Dead & Calavera Parade',`<p class="detail-lead">Plaza de los Ancestros</p><p>Across the glowing Marigold Bridge in the World of the Dead, a second featured vocalist—the <strong>Afterlife Calavera Diva Singer</strong>—performs alongside skeleton mariachis while the <strong>Grand Afterlife Calavera Parade</strong> (luminous marigold float, <em>mojiganga</em> skeleton puppets, banner marchers, and dancing calaveras) circles the plaza beneath soaring alebrijes and fireworks.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-concert-play="1">Play Concert 2 (Song 2)</button><button class="quiet-button" data-visit-living-concert="true">← Switch to Concert 1 (Living Parade)</button><button class="quiet-button" data-local-track="lantern-overture">Play Lanterns over the City</button><button class="text-link" data-open-music="true">Open Listening Room</button></div><p class="source-note">Pair Song 2 (${concertSongs[1].id}) with the World of the Dead Parade, or switch back anytime to compare both parades.</p>`));return;}
 if(id==='ofrenda-customs'){showDrawer(heading('Ofrenda Customs · Crossing the Marigold Bridge',`<p class="detail-lead">Grand Promenade Archway</p><p>In Día de Muertos storytelling, the marigold petal bridge connects the Living Town to the realm of memory. Only when someone in the living world places a photograph, candle, and remembrance on an ofrenda does a loved one's spirit cross the glowing archway into the Plaza de los Ancestros.</p><p class="source-note">Walk along the promenade toward the glowing stage, or step south to look back across the soaring Marigold Bridge.</p>`));return;}
 if(id==='marigold-waterfalls'){showDrawer(heading('Cascadas de Cempasúchil · Marigold Falls',`<p class="detail-lead">World of the Dead Skyline</p><p>Golden streams of marigold petals pour down the stepped obsidian and terracotta terraces surrounding Plaza de los Ancestros—echoing the floral petal paths laid at home doorways and cemetery graves in the living town below.</p><p class="source-note">Look west and east past the colonnade pillars to watch six luminous petal waterfalls cascade through the night.</p>`));return;}
 if(id==='afterlife-alebrije'){showDrawer(heading('Gran Alebrije Guardián & Sky Gondolas',`<p class="detail-lead">Soaring Spirit Guide</p><p>High above the World of the Dead concert canopy, a giant winged alebrije spirit guide sweeps in wide figure-eights alongside luminous floating gondolas, keeping watch over the celebrating calaveras below.</p><p class="source-note">Crafted in the bold chromatic palette of Oaxacan woodcarving and Pedro Linares' folk-art vision.</p>`));return;}
 if(id==='elder-memory'){showDrawer(heading('Abuela’s Keepsake Portrait',`<p class="detail-lead">Patio gallery elder</p><p>Seated warmly beneath the courtyard colonnade in her fringed terracotta shawl, the grandmother holds a treasured family portrait in her lap. Elders pass down songs, recipes, and memories across generations—keeping every loved one known and cherished.</p><p class="source-note">Inspired by the enduring bond between elders and children at the heart of Día de Muertos family gatherings.</p>`));return;}
 if(id==='music-salon'){showDrawer(heading('Salón de Música · Parlor & Bookshelves',`<p class="detail-lead">Courtyard Villa East Wing</p><p>Step through the foyer doorway beside the front courtyard into a quiet reading and music room: an upright lacquered piano, classical guitar, walnut bookshelves, and warm family portraits facing Calle de las Flores.</p>`));return;}
 if(id==='hearth-parlor'){showDrawer(heading('Sala de la Chimenea · West Hearth Parlor',`<p class="detail-lead">Courtyard Villa West Wing</p><p>Through the colonnade stone arch beside the main ofrenda, equipale leather armchairs and a handwoven rug gather before a glowing adobe hearth.</p>`));return;}
 if(id==='artisan-courtyard'){showDrawer(heading('Barrio de los Artesanos · Courtyard & Serenata',`<p class="detail-lead">East of Lantern Market</p><p>Past the eastern market archway, a warm Talavera fountain anchors an artisans’ square ringed by three craft workshops, playing children, and a serenata trio.</p>`));return;}
 if(id==='pottery-studio'){showDrawer(heading('Taller de Alfarería y Velas · Pottery & Beeswax Studio',`<p class="detail-lead">Barrio de los Artesanos North</p><p>On a spinning foot-wheel, a potter turns fresh terracotta bowls and candle holders beside glowing racks of golden beeswax veladoras.</p>`));return;}
 if(id==='alebrije-workshop'){showDrawer(heading('Casa de Alebrijes y Papel Picado',`<p class="detail-lead">Barrio de los Artesanos East</p><p>Hand-carved winged guardians and cobalt copal figures cure beside bright stacks of freshly chiselled papel picado banners.</p>`));return;}
 if(id==='luthier-home'){showDrawer(heading('Casa del Laudero · Guitar Luthier & Family Altar',`<p class="detail-lead">Barrio de los Artesanos South</p><p>Spruce and cedar acoustic guitars rest on workbench stands while a warm family altar glows beside hand-painted family portraits.</p>`));return;}
 if(id==='underworld-overlook'){showDrawer(heading('El Mirador del Recuerdo · Living World Below',`<p class="detail-lead">South Overlook Balcony</p><p>From eighty meters above, peer straight down past the golden balustrade to the Living World cemetery and memorial altar: family members with raised candles and golden marigold embers remain gathered below, honoring the people they remember.</p><div style="margin:12px 0"><button class="primary-button" data-underworld-place="overlook">Stand at the Overlook Railing</button></div><p class="source-note">Every candle lit in the Living World shines upward across the marigold path.</p>`));return;}
 if(id==='underworld-concert'){showDrawer(heading('Grand Concert & Afterlife Guitarist',`<p class="detail-lead">Plaza de los Ancestros Stage</p><p>Your lantern crosses the Marigold Sky-Bridge and travels straight here beside the featured <strong>Afterlife Acoustic Guitarist</strong> and Calavera Diva Singer, uniting everyone remembered beneath fireworks and papel picado banners.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button class="primary-button" data-concert-play="1">Play Concert 2</button><button class="quiet-button" data-follow-escort="true">Track Lantern Here</button></div>`));return;}
 if(id==='underworld-portraits'){showDrawer(heading('Salón de los Retratos · Hall of Portraits',`<p class="detail-lead">West Wing · Why Stories Matter</p><p>Golden-framed family portraits, candle shrines, and a resting guitar honor the tradition that as long as living loved ones share memories and stories, no one fades into <em>El Olvido</em> (being forgotten).</p><div style="margin:12px 0"><button class="primary-button" data-underworld-place="portraits">Explore the Portrait Gallery</button></div>`));return;}
 if(id==='underworld-alebrijes'){showDrawer(heading('Jardín de Alebrijes · Waterfall Sanctuary',`<p class="detail-lead">East Wing · Spirit Guides</p><p>Brightly painted alebrije guardians watch over a glowing marigold lotus fountain right beside the cascading petal waterfalls and drifting sky-gondolas.</p><div style="margin:12px 0"><button class="primary-button" data-underworld-place="falls-terrace">Explore Alebrije Terrace</button></div>`));return;}
 if(id==='burial-vigil'){showDrawer(heading('Traditional Graveside Burial Vigil',`<p class="detail-lead">Fresh Tumba de Tierra</p><p>Before permanent masonry headstones are built, a freshly mounded earthen grave (<span lang="es">tumba de tierra</span>) is swept clean, adorned with a cross of fresh marigold blossoms, wooden <span lang="es">coronas</span> wreaths on easels, glowing veladoras, a smoking copal censer, and a woven <span lang="es">petate</span> mat where grieving loved ones kneel side by side through the night.</p><p class="source-note">Rooted in living cemetery customs across Oaxaca, Michoacán, and central Mexico.</p>`));return;}
 if(id==='tomb-shrine'){showDrawer(heading('The guitarist’s tomb & altar',`<p class="detail-lead">Inside Panteón del Cantor</p><p>Inspired by cinema’s candlelit musician shrines—including the iconic grave altar scene in <em>Coco</em>—this fictional mausoleum places the carved wooden coffin, an inlaid ivory-and-gold guitar, a framed portrait, a charro sombrero, pan de muerto, and glowing tiers of marigolds at the heart of one quiet room.</p><p>Walk all the way around the sarcophagus bier or look up into the vaulted dome and hanging paper banners. Music carries memory across generations: a song remembered keeps someone’s story present in the family.</p><p class="source-note">Original imagined architecture for this site; real family mausoleums and cemetery vigils belong to the families who care for them.</p>`));return;}
 if(id==='mother-portrait'){showDrawer(heading('In quiet remembrance of Mama',`<p class="detail-lead">Upstairs family bedroom</p><p>Even amid a neighborhood alive with marigolds, music, and street arches, grief stays deeply personal behind closed doors. Upstairs in the quiet bedroom, a daughter sits by candlelight before the framed portrait of her late mother—silver braids, embroidered blouse, and orange shawl—holding a single marigold over her heart as tears fall.</p><p>Día de Muertos makes room for sorrow as honestly as celebration: weeping for someone we miss is part of loving and remembering them.</p>`));return;}
 if(id==='cemetery-altar'){showDrawer(heading('Community cemetery altars',`<p class="detail-lead">Light, marigolds, and shared vigils</p><p>Alongside decorated family graves, outdoor cemetery ofrendas bring together marigold arches, copal incense, sugar skulls, pan de muerto, water, and framed portraits. In places such as Lake Pátzcuaro and Mixquic, families gather beside candlelight and music through the night.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read about cemetery vigil traditions ${icon('arrow')}</a>`));return;}
 if(id==='alebrije'){showDrawer(heading('Spirit guides & alebrijes',`<p class="detail-lead">Guardians along the marigold path</p><p>Beside the cemetery gate sits a friendly Xoloitzcuintli—an ancient Mexican hairless dog associated in Mesoamerican tradition with guiding souls safely on their journey. Above the mausoleum arch perches a bright winged alebrije, a colorful chimeric folk-art creature first dreamed up by Mexico City artisan Pedro Linares and celebrated in Oaxacan woodcarving and animated storytelling.</p><p class="source-note">Inspired by Mexican folk art traditions and animated storytelling; this sculpture is an original 3D creation.</p>`));return;}
 const offering=offerings.find(o=>o.id===id);
 if(offering){showDrawer(heading(offering.name,`<p class="detail-lead">${offering.subtitle}</p><p>${offering.text}</p><p class="source-note">Objects and their meanings vary among families and communities.</p><div class="offering-switches">${offerings.map(o=>`<button data-offering="${o.id}" aria-pressed="${o.id===id}">${o.name}</button>`).join('')}</div>`));return;}
 if(id==='remember'){showMemory();return;}
 if(id==='events'){showDrawer(heading('Real places. Living traditions.',`${documentedEventsHTML()}<h3>Try it in the semester project</h3><p>These classroom activities are illustrative, with suggested project days.</p>${activities.map(a=>`<article class="board-activity"><h3>${a.name}</h3><span>${a.date} · ${a.duration}</span><p>${a.text}</p></article>`).join('')}`));return;}
 if(id==='regions'){showDrawer(heading('Many ways to remember.',`<p>One celebration, many local expressions. This imagined neighborhood brings you into the subject; it does not stand for every community.</p>${regions.map(r=>`<article class="regional-story"><h3>${r.name}</h3><p class="place">${r.place}</p><p>${r.text}</p><a href="${r.source}" target="_blank" rel="noreferrer">Cultural source ${icon('arrow')}</a></article>`).join('')}`));return;}
 if(id==='sources')showDrawer(heading('Made with remembrance.',`<p>An original, imagined neighborhood for The Day of the Dead semester project. The 3D models and environment are authored for the website.</p><h3>Cultural sources</h3><ul class="source-list"><li><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">UNESCO · Indigenous festivity dedicated to the dead</a></li><li><a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH · The origin of Día de Muertos</a></li><li><a href="https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos" target="_blank" rel="noreferrer">Secretaría de Cultura</a></li><li><a href="https://www.inali.gob.mx/detalle/2018-10-31-18-10-36" target="_blank" rel="noreferrer">INALI · Community traditions</a></li></ul><h3>Art & sound</h3><p>The framed Catrina illustration comes from the supplied project reference archive. It is illustrative artwork, not a documentary family portrait. The reading triptych is original AI-generated project artwork. Architecture, people and paper patterns were created for this site. Plaster and paving maps use CC0 materials from <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a>.</p><p>The listening room contains six original compositions: guitar and violin, quiet strings, eerie bells, a choral pad and synthesized brass. Its violin samples come from <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 Community Edition</a>, released under CC0. These original pieces do not use film melodies. The optional user-selected film track streams through its external provider. Nine English guide recordings use original narration generated with HeyGen; every stop also has written English and Spanish guidance.</p>`));
}
function showMemory(){
 showDrawer(heading('Create & release a memory lantern.',`<p class="detail-lead">At the cemetery candle altar</p><p>Write a loved one’s name to launch a glowing lantern across the Marigold Sky-Bridge—welcomed into the World of the Dead and carried straight to the Grand Concert beside the guitarist.</p><form id="memory-form"><label for="dedication">Who are you remembering? <span>(optional)</span></label><input id="dedication" name="dedication" maxlength="120" placeholder="A name, a memory, a little love" autocomplete="off"><button class="primary-button" type="submit">${memory?'Release named lantern across bridge':'Light & release lantern'} ${icon('arrow')}</button></form><div id="memory-saved"${memory?'':' hidden'}><p class="saved-label">A candle &amp; lantern is glowing for</p><p class="saved-dedication"></p><button id="clear-memory" class="text-link">Clear this dedication</button></div><p id="memory-status" role="status"></p>`));
 if(memory){$('.saved-dedication').textContent=memory.dedication;$<HTMLInputElement>('#dedication').value=memory.dedication;}
}
function openMenu(){
 showDrawer(heading('Checkpoints & places',`<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px"><button id="menu-other-world" class="primary-button">Enter World of the Dead ✨</button><button id="menu-afterlife-overlook" class="quiet-button">Look Down at Living World</button><button id="menu-afterlife-concert" class="quiet-button">Concert 2 &amp; Guitarist</button></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px"><button id="menu-project" class="quiet-button">${studyGameMode&&project.active?`Continue World &amp; Game (${project.count}/9)`:'Explore World &amp; 9 Project Games 🎮'}</button><a class="study-file" href="/game.html" target="_blank" rel="noreferrer" style="padding:8px 12px;border:1px solid #aa91734d;border-radius:10px">Math Bridge 2D Challenge &amp; Deliverables ↗</a></div><button id="menu-about" class="text-link">What is Día de Muertos? ${icon('arrow')}</button><p class="source-note">Living World (1–${stops.length}): choose any stop or walk the full route to cross into the Other World.</p><nav class="chapter-menu" aria-label="Living World checkpoints">${stops.map((s,i)=>`<button data-jump="${s.id}"${s.id===currentChapter&&!world?.exploringUnderworld?' aria-current="step"':''}>${i+1}. ${s.name} ${icon('arrow')}</button>`).join('')}</nav><h3>World of the Dead · Expanded Districts (1–8)</h3><p class="source-note">Look down on the people honoring you below, walk through Ofrenda Customs, browse Calle de los Espíritus shops, explore the Portrait &amp; Alebrije wings, or track your lantern to the Guitarist Concert.</p><nav class="study-map" aria-label="World of the Dead checkpoints">${underworldOrder.map((id,i)=>`<button class="study-index-link" data-underworld-place="${id}"${world?.exploringUnderworld&&underworldDest===id?' aria-current="step"':''}>${i+1}. ${underworldLabels[id]}<span>Visit in Other World</span></button>`).join('')}</nav><h3>After dark · open doors</h3><p class="source-note">Mysterious evening scenes in an imagined town, including walking right inside Panteón del Cantor.</p><nav class="study-map" aria-label="Evening interiors">${nightPlaces.map(p=>`<button class="study-index-link" data-night-place="${p.id}">${p.title}<span>Enter &amp; explore</span></button>`).join('')}</nav><div class="settings"><h3>Your visit</h3><button id="menu-tour" class="setting-row" ${worldAvailable?'':'disabled'}><span>Automatic town tour</span><span>${tourPlaying?'Pause':'Start'}</span></button><button id="menu-music" class="setting-row"><span>The listening room</span><span>6 originals ↗</span></button><button id="motion-toggle" class="setting-row" aria-pressed="${ambient}"><span>Ambient motion</span><span>${ambient?'On':'Off'}</span></button><button id="sound-toggle" class="setting-row" aria-pressed="${sound}"><span>Original music</span><span>${sound?'On':'Off'}</span></button><label class="setting-row" for="quality"><span>3D quality</span><select id="quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select></label><p class="source-note">Explore: WASD to walk, arrows to move or turn, drag to look. On touch screens, use the walking buttons. Escape returns to the guided journey.</p><button id="menu-reading" class="text-link">Open the complete reading view ${icon('book')}</button><button id="menu-coverage" class="text-link">PDF requirements &amp; remaining evidence ${icon('arrow')}</button><button id="menu-sources" class="text-link">Sources & artwork ${icon('arrow')}</button></div>`));
 $<HTMLSelectElement>('#quality').value=quality;
 const qualityStatus=document.createElement('p');qualityStatus.id='quality-status';qualityStatus.className='source-note';qualityStatus.setAttribute('role','status');qualityStatus.hidden=true;$('#quality').closest('label')!.after(qualityStatus);
}
function toggleSound(){stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();sound=!sound;if(sound&&!manualTrackSelected)cityAudio.selectTrack(recommendedTrackForWorld());updateSoundButtons();refreshCityAudio();if(sound)void cityAudio.enable();else{manualTrackSelected=false;void cityAudio.setEnabled(false);}musicLibrary.sync();}
$('#music-button').onclick=toggleSound;
$('#read-button').onclick=()=>toggleRead(true);$('#return-world').onclick=()=>{void enterWorld();};$('.skip-link').onclick=e=>{e.preventDefault();toggleRead(true);};
$('#hear-host').onclick=()=>showHostStory(currentChapter);
$('#menu-button').onclick=openMenu;$('#reading-sources').onclick=()=>openDetail('sources');$('#reading-candle').onclick=()=>openDetail('remember');$('#skip-intro').onclick=()=>{setStudyGameMode(false);setGuide(false);if(presenterOpen){presenterOpen=false;renderPresenterPanel();}autoStartEntryYouTube();jumpTo('street',true,()=>setExplore(true));};$('#explore').onclick=()=>setExplore(!exploring);
$('.world-header .wordmark').onclick=e=>{e.preventDefault();jumpTo('threshold',true,undefined,true);};
$('#next').onclick=()=>{autoStartEntryYouTube();if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx<underworldOrder.length-1)enterOtherWorld(underworldOrder[idx+1]);}else if(currentChapter==='garden')finishJourney();else jumpTo(adjacentStop(progress,1).id);};
$('#previous').onclick=()=>{if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx>0)enterOtherWorld(underworldOrder[idx-1]);else exitUnderworldExplore();}else jumpTo(adjacentStop(progress,-1).id);};
$('#cp-prev').onclick=()=>$('#previous').click();
$('#cp-next').onclick=()=>$('#next').click();
$('#cp-label').onclick=openMenu;
$('#chapter-action').onclick=()=>{if(currentChapter==='street')jumpTo('home');else if(currentChapter==='garden')enterOtherWorld('terrace');else if(currentChapter==='tomb')openDetail('tomb-shrine');else if(currentChapter==='tombs')openDetail('tomb-4-altars');else if(['music-salon','hearth-parlor','family','playroom','overlook','celebration','plazuela','everyday-street','crossing','market','artisan-courtyard','pottery-studio','alebrije-workshop','luthier-home','workshop','kitchen','preparation','avenue','cemetery','graves'].includes(currentChapter))setExplore(true);else openDetail(currentChapter==='home'?'flowers':currentChapter==='plaza'?'concert':'remember');};
document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach(b=>b.onclick=()=>jumpTo(b.dataset.stop!,false,undefined,true));
$('.drawer-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});
dialog.addEventListener('close',()=>{if(dialog.open)return;musicLibrary.stopExternal();document.body.classList.remove('details-open');world?.setPaused(readingMode||checkpoint.open);refreshCityAudio();if(checkpoint.open||hostUI.open)return;if(world?.studying){const target=$(world.studyState()?.challenge?'#study-game':'#study-next');target?.focus({preventScroll:true});return;}if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}if(returnFocus?.getClientRects().length)returnFocus.focus({preventScroll:true});else $('#menu-button').focus({preventScroll:true});});
$('#checkpoint-close').onclick=()=>checkpoint.close();
checkpoint.addEventListener('close',()=>{if(checkpoint.open)return;wordMotion?.kill();document.body.classList.remove('checkpoint-open');world?.setPaused(readingMode||dialog.open);refreshCityAudio();if(dialog.open||hostUI.open)return;if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}$('#menu-button').focus({preventScroll:true});});
$('#checkpoint-content').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;checkpoint.close();if(b.id==='checkpoint-other-world')enterOtherWorld('terrace');else if(b.id==='checkpoint-candle')showMemory();else if(b.id==='checkpoint-look')setExplore(true);else if(b.id==='checkpoint-continue'){if(currentChapter==='garden')finishJourney();else{const i=stops.findIndex(s=>s.id===currentChapter);jumpTo(stops[i+1].id);}}});
function exitUnderworldExplore(){world?.cancelFinale();world?.exploreUnderworld(false);document.body.classList.remove('underworld-exploring');hotspotLayoutAt=0;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;syncEscortTracker();if(!readingMode&&!exploring)inputObserver?.enable();syncChapter(true);if(ending){$('#farewell').hidden=false;$('#farewell').focus({preventScroll:true});}}
function exitEnding(){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;document.body.classList.remove('underworld-exploring');hotspotLayoutAt=0;syncEscortTracker();world?.cancelFinale();if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncChapter(true);}
function finishJourney(){
 visitControls.close();
 cancelHostStory();
 if(ending||!world)return;pauseTour();if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);stopTravel();seenCheckpoints.add('garden');placeAt(1);world.setPaused(false);ending=true;inputObserver?.disable();document.body.classList.add('ending-mode');experience.classList.add('ending');$('#finish-journey').hidden=true;$('#skip-finale').hidden=!ambient||reduced.matches;syncCheckpointHud();syncEscortTracker();
 world.startFinale(memory?.dedication??'',()=>{enterOtherWorld('terrace');});
}
$('#finish-journey').onclick=finishJourney;$('#skip-finale').onclick=()=>world?.skipFinale();$('#farewell-underworld').onclick=()=>{enterOtherWorld('terrace');};$('#exit-underworld').onclick=exitUnderworldExplore;$('#farewell-replay').onclick=()=>{guideTour.reset();jumpTo('threshold',true,()=>$('#enter-guided').focus({preventScroll:true}),true);};$('#farewell-garden').onclick=()=>jumpTo('garden',true,undefined,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open){if(world?.studying)closeStudy();else if(world?.exploringUnderworld)exitUnderworldExplore();else if(exploring)setExplore(false);else if(hostUI.open){cancelHostStory();($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}}});
content.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.dataset.jump){dialog.close();if(readingMode)toggleRead(false,false);jumpTo(b.dataset.jump,true,undefined,true);}
 else if(b.dataset.openDetail){openDetail(b.dataset.openDetail);}
 else if(!b.closest('#music-library')&&b.dataset.concertPlay!==undefined){const idx=Number(b.dataset.concertPlay);if(idx===0&&world?.exploringUnderworld)enterLivingTownConcert(true);else playConcertMusic(idx);}
 else if(!b.closest('#music-library')&&b.dataset.concertStop){stopConcertMusic();}
 else if(b.dataset.completeCheckpoint){enterWorldOfDeadConcert(true);}
 else if(b.dataset.visitLivingConcert){enterLivingTownConcert(true);}
 else if(b.dataset.localTrack){manualTrackSelected=true;stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();cityAudio.selectTrack(b.dataset.localTrack);if(!sound)toggleSound();else refreshCityAudio();announce(`Now playing ${b.dataset.localTrack}.`);}
 else if(b.dataset.openMusic){musicLibrary.open();}
 else if(b.dataset.offering){openDetail(b.dataset.offering);content.querySelector<HTMLButtonElement>(`[data-offering="${b.dataset.offering}"]`)?.focus();}
 else if(b.id==='menu-tour'){dialog.close();$('#tour-play').click();}
 else if(b.id==='menu-project'){setStudyGameMode(true);project.overview();}
 else if(b.id==='menu-coverage'){project.coverage();}
 else if(b.id==='menu-other-world'){enterOtherWorld('terrace');}
 else if(b.id==='menu-afterlife-overlook'){enterOtherWorld('overlook');}
 else if(b.id==='menu-afterlife-concert'){enterOtherWorld('concert');}
 else if(b.dataset.followEscort){dialog.close();enterOtherWorld('terrace');world?.followEscort();}
 else if(b.id==='menu-reading')toggleRead(true);
 else if(b.id==='menu-music')musicLibrary.open();
 else if(b.dataset.nightPlace){void visitNightPlace(b.dataset.nightPlace);}
 else if(b.dataset.studyVisit){dialog.close();void visitStudy(b.dataset.studyVisit);}
 else if(b.dataset.underworldPlace){enterOtherWorld(b.dataset.underworldPlace as UnderworldDest);}
 else if(b.id==='menu-sources'){openDetail('sources');}
 else if(b.id==='menu-about'){openDetail('about');}
 else if(b.id==='motion-toggle'){ambient=!ambient;world?.setMotion(ambient);b.setAttribute('aria-pressed',String(ambient));b.lastElementChild!.textContent=ambient?'On':'Off';$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';}
 else if(b.id==='sound-toggle')toggleSound();
 else if(b.id==='clear-memory'){const cleared=clearMemory(storage);memory=null;world?.setMemory(false);$('#memory-saved').hidden=true;$<HTMLInputElement>('#dedication').value='';$('#memory-status').textContent=cleared?'The dedication has been cleared.':'The light is cleared for this visit. Browser storage could not be changed.';$<HTMLButtonElement>('#memory-form button').firstChild!.textContent='Light the candle ';announce('The candle has been cleared.');}
});
content.addEventListener('change',e=>{const el=e.target as HTMLSelectElement;if(el.id==='quality'){quality=el.value;$('#quality-status').hidden=true;world?.setQuality(quality);$<HTMLSelectElement>('#dock-quality').value=quality;}});
content.addEventListener('submit',e=>{
 if((e.target as HTMLElement).id!=='memory-form')return;e.preventDefault();const result=saveMemory(storage,$<HTMLInputElement>('#dedication').value);memory=result.memory;world?.setMemory(true);world?.setLanternName(memory.dedication);$('#memory-saved').hidden=false;$('.saved-dedication').textContent=memory.dedication;$('#memory-status').textContent=result.saved?'Your candle is glowing and ready to cross the Marigold Sky-Bridge.':'Your candle is glowing for this visit. This browser could not save it.';announce('Your remembrance candle and lantern are glowing.');
 if(!readingMode){dialog.close();if(world?.exploringUnderworld){world.replayEscort();world.followEscort();syncEscortTracker();}else if(currentChapter==='garden')finishJourney();else jumpTo('garden',true,finishJourney,true);}
 else if(!reduced.matches)gsap.fromTo('#memory-saved',{opacity:.2,y:8},{opacity:1,y:0,duration:.6,ease:'power3.out'});
});
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));document.querySelectorAll<HTMLElement>('.activity').forEach(el=>el.hidden=b.dataset.filter!=='All'&&el.dataset.category!==b.dataset.filter);});
document.querySelectorAll<HTMLButtonElement>('[data-walk]').forEach(b=>{
 const sync=()=>{const input=touchMotion(touchPointers.values());world?.setTouch(input.forward,input.turn);};
 const stop=(e:PointerEvent)=>{touchPointers.delete(e.pointerId);sync();};
 b.onpointerdown=e=>{if(!exploring&&!world?.exploringUnderworld)return;e.preventDefault();b.setPointerCapture(e.pointerId);touchPointers.set(e.pointerId,b.dataset.walk!);sync();};
 b.onpointerup=stop;b.onpointercancel=stop;b.onlostpointercapture=stop;
});
window.addEventListener('blur',clearTouch);

$('#error-read').onclick=()=>toggleRead(true);$('#reload').onclick=()=>location.reload();
function worldError(message:string){worldFailed=true;worldAvailable=false;disableWorldEntries('3D unavailable on this device');$('#loading').hidden=true;$('#world-error p').textContent=message;$('#world-error').hidden=false;}
syncChapter(true);
document.addEventListener('keydown',e=>{
 if(!world||e.ctrlKey||e.metaKey||e.altKey||world.studying||world.exploringUnderworld||readingMode||ending||exploring||dialog.open||checkpoint.open||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||(e.target instanceof Element&&!!e.target.closest('#visit-tools')))return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();jumpTo(e.key==='Home'?'threshold':'garden',false,undefined,true);return;}
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)&&!(e.target instanceof HTMLAnchorElement)){e.preventDefault();if(!e.repeat)$('#tour-play').click();return;}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();pauseTour();cancelHostStory();gsap.killTweensOf(window);arrival=undefined;heldTravel.add(e.key);manualUntil=0;}
});
document.addEventListener('keyup',e=>{if(heldTravel.delete(e.key)){e.preventDefault();if(!heldTravel.size)stopTravel();}});
window.addEventListener('pointermove',e=>{
 if(!tourPlaying)return;
 if(lastPointerX<0||Math.hypot(e.clientX-lastPointerX,e.clientY-lastPointerY)>=1.5){lastPointerX=e.clientX;lastPointerY=e.clientY;cursorHoldUntil=performance.now()+1200;}
},{passive:true});
window.addEventListener('pointerdown',e=>{
 lastPointerX=e.clientX;lastPointerY=e.clientY;
 if(e.target instanceof Element&&e.target.closest('#tour-play'))return;
 pointerIsDown=true;if(tourPlaying)cursorHoldUntil=performance.now()+1200;
},{passive:true});
const clearPointerHold=()=>{pointerIsDown=false;};
window.addEventListener('pointerup',clearPointerHold,{passive:true});
window.addEventListener('pointercancel',clearPointerHold,{passive:true});
window.addEventListener('blur',()=>{clearPointerHold();pauseTour();heldTravel.clear();manualUntil=0;stopTravel();});
const narrative={distance:0};let timeline:gsap.core.Timeline|undefined;
function prepareWorld(){
 if(!worldReady){experience.setAttribute('aria-busy','true');$('#loading').hidden=false;worldReady=startWorld();}
 return worldReady;
}
async function enterWorld(destination?:string){
 if(threeDisabled||worldFailed){announce('The complete reading view is available. 3D is unavailable for this visit.');return;}
 const request=++worldEntryRequest,button=$<HTMLButtonElement>('#return-world');
 button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Preparing the town…';
 const ready=worldAvailable||await prepareWorld();
 button.removeAttribute('aria-busy');
 if(!worldFailed){button.disabled=false;button.innerHTML=returnWorldLabel;}
 if(ready&&request===worldEntryRequest&&!dialog.open){toggleRead(false);if(destination)jumpTo(destination,false,undefined,true);}
}
async function startWorld(){
 try{
  await document.fonts.ready;const {createWorld}=await import('./world/runtime');world=createWorld($('#world'),worldError,message=>{quality='balanced';const select=document.querySelector<HTMLSelectElement>('#quality');if(select)select.value='balanced';const status=document.querySelector<HTMLElement>('#quality-status');if(status){status.textContent=message;status.hidden=false;}announce(message);});world.setQuality(quality);world.setMemory(!!memory);world.setMotion(!reduced.matches);world.setGuide(guideTour.enabled);world.setStudyMode(studyGameMode);ambient=!reduced.matches;await world.ready;world.onStudy(openStudy,piece=>project.piece(piece),(id,choice)=>{const t=trailTasks.find(x=>x.id===id);return t&&t.correct===choice?'correct':'wrong';});world.onActivityAnswer(choice=>project.choose(choice));project.sync();experience.setAttribute('aria-busy','false');document.querySelectorAll<HTMLButtonElement>('.intro-actions button,#tour-play').forEach(b=>b.disabled=false);$('#loading').hidden=true;
  const hotspotButtons=world.hotspots.map(h=>{const button=document.createElement('button');button.className='world-hotspot';button.dataset.object=h.id;button.innerHTML=`<span class="hotspot-dot"></span><span>${h.label}</span>`;button.onclick=()=>openDetail(h.id);button.hidden=true;$('#hotspots').append(button);return {h,button,width:Math.min(240,36+h.label.length*7)};});
  world.onExploreInput(()=>{if(hostUI.open)cancelHostStory();});
  let lastLanternPlaying:boolean|null=null;
  world.onFrame(()=>{refreshCityAudio();syncEscortTracker();syncContextAction();if(studyGameMode){project.sync();studyUI.sync();studyUI.nearby(world!.studyNearby(),readingMode||dialog.open||checkpoint.open||ending||world!.studying);}else studyUI.hide();const stop=stops.find(s=>s.id===currentChapter);guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:!!world!.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||document.hidden,now:performance.now()});const releasing=world!.isReleasing;if(lastLanternPlaying!==releasing){lastLanternPlaying=releasing;experience.classList.toggle('lantern-playing',releasing);}const showHotspots=!world!.studying&&!readingMode&&!dialog.open&&!releasing&&(progress>.23||world!.exploringUnderworld);if(showHotspots){refreshHotspotLayout();for(const {h,button,width} of hotspotButtons){const pt=world!.project(h.position);const range=world!.exploringUnderworld?28:11;const chapterMatch=h.chapter==='underworld'?world!.exploringUnderworld:(h.chapter==='any'||currentChapter===h.chapter||exploring||world!.exploringUnderworld);const shown=pt.visible&&pt.distance<range&&hotspotSpaceAvailable(pt.x,pt.y,width)&&chapterMatch;if(button.hidden===shown)button.hidden=!shown;if(shown){const x=`${pt.x}px`,y=`${pt.y}px`;if(button.style.left!==x)button.style.left=x;if(button.style.top!==y)button.style.top=y;}}}else{for(const {button} of hotspotButtons)if(!button.hidden)button.hidden=true;}});
  const sizeRail=()=>{rail.style.height=`${Math.max(32000,route.length*TRAVEL.pixelsPerMeter)+innerHeight}px`;};sizeRail();
  timeline=gsap.timeline({scrollTrigger:{trigger:rail,start:'top top',end:'bottom bottom',scrub:true},onUpdate:()=>{if(world?.studying||tourPlaying||heldTravel.size||manualUntil||ending||exploring||readingMode||dialog.open||checkpoint.open||performance.now()<programmaticScrollUntil)return;desiredDistance=Math.max(0,Math.min(route.length,Math.max(travel.distance-1,Math.min(travel.distance+1,narrative.distance))));manualUntil=performance.now()+110;}});
  timeline.fromTo(narrative,{distance:0},{distance:route.length,duration:1,ease:'none',immediateRender:true},0);stops.forEach(s=>timeline!.addLabel(s.id,route.distanceAt(s.progress)/route.length));
  inputObserver=Observer.create({target:window,type:'wheel,touch',preventDefault:true,allowClicks:true,lockAxis:true,ignore:'dialog,#reading,#world-study,#inspect-discovery,#project-hud,#host-story,#visit-dock,#dock-more,#visit-tools,#presenter-panel,#escort-tracker,#checkpoint-hud,#concert-player,#touch-controls,input,textarea,select,.journey-stops',onStopDelay:.09,onStop:()=>{if(manualUntil&&!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onRelease:()=>{if(!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onChangeY:self=>{
    if(world?.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||world?.exploringUnderworld)return;if(hostUI.open)cancelHostStory();const delta=self.event.type==='wheel'?self.deltaY:-self.deltaY;if(Math.abs(delta)<2)return;if(progress>.9995&&delta>0){finishJourney();return;}pauseTour();heldTravel.clear();manualUntil=performance.now()+110;gsap.killTweensOf(window);arrival=undefined;
    desiredDistance=Math.max(0,Math.min(route.length,scrollIntent(travel.distance,desiredDistance,delta*tourSpeed)));scrollWindowTo(scrollForDistance(desiredDistance));ScrollTrigger.update();
  }});
  gsap.ticker.add(advanceJourney);
  window.addEventListener('resize',()=>{hotspotLayoutAt=0;if(readingMode)return;const desired=desiredDistance;sizeRail();ScrollTrigger.refresh();scrollWindowTo(scrollForDistance(desired));ScrollTrigger.update();});
  if(readingMode){world.setPaused(true);inputObserver.disable();timeline.scrollTrigger?.disable(false);}else{scrollWindowTo(0);ScrollTrigger.refresh();}
  worldAvailable=true;syncChapter(true);return true;
 }catch(error){worldFailed=true;worldAvailable=false;experience.setAttribute('aria-busy','false');console.error('3D initialization failed',error);toggleRead(true,false);worldError('The 3D neighborhood could not open on this device. The complete reading view is ready.');$<HTMLButtonElement>('#return-world').disabled=true;$('#return-world').textContent='3D unavailable on this device';$('#loading').hidden=true;return false;}
}
if(threeDisabled||reduced.matches||location.hash==='#read'){
 experience.setAttribute('aria-busy','false');toggleRead(true,false);$('#loading').hidden=true;
 if(threeDisabled)disableWorldEntries('3D is disabled for this visit');
}else{autoStartEntryYouTube();void prepareWorld();}
reduced.addEventListener('change',e=>{ambient=!e.matches;world?.setMotion(ambient);if(e.matches)toggleRead(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTouch();musicLibrary.stopExternal();stopFilmMusic();stopConcertMusic();pauseTour();heldTravel.clear();manualUntil=0;stopTravel();cancelHostStory();}refreshCityAudio();});
window.addEventListener('pagehide',e=>{musicLibrary.stopExternal();readingMotion.leave();stopFilmMusic();stopConcertMusic();cancelHostStory();if(e.persisted)return;inputObserver?.kill();gsap.ticker.remove(advanceJourney);timeline?.scrollTrigger?.kill();timeline?.kill();world?.dispose();cityAudio.dispose();});
