import {createScenicSoundtrack} from './scenic-soundtrack.mjs';
import {recordVisitPhase} from './visit-metrics.mjs';
import {afterlifeFraming,afterlifeStoryArc,afterlifeStoryFunction} from './afterlife-framing.mjs';
import {atlasHTML,bindAtlas} from './world-atlas';
import {classroomArrival} from './academics/arrival.mjs';
import {advanceAfterlifeTour,rejoinAfterlifeTour} from './world/afterlife-layout.mjs';
import {disableWorldDestinations,restoreDrawerFocus,createWorldRetryButton} from './world-entry-ui.mjs';
declare const __APP_BUILD__:string;
import {placeHotspots,hotspotInViewingArea} from './hotspot-layout.mjs';
import {createCrossingAudioPause} from './crossing-audio-pause.mjs';
import {createAudioPreference} from './audio-preference.mjs';
import {createAfterlifeJourney,afterlifeStopOrder} from './afterlife-journey.mjs';
import {createSiteMenu,saveMode} from './academics/site-menu';
import {readVisit,writeVisit,normaliseVisit,checkpointForPosition,directPlaceForCheckpoint} from './visit-checkpoint.mjs';
import {createLocalMediaLibrary} from './local-media';
import {projectCinemaHTML,bindProjectCinema} from './project-cinema';
import {createLocalSoundtrackUI} from './local-soundtrack-ui';
import {createConcertPlayer} from './concert-player';
import {createMusicTour,playbackTime} from './music-tour.mjs';
import {afterlifeQuests,readAfterlifeProgress,keepAfterlifeAnswer} from './afterlife-quests.mjs';
import {createFieldQuestions} from './field-questions';
import {createJourneyBackupUI} from './journey-backup-ui';
import {createCourseRecorder,saveRecording} from './project-recording';
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './style.css';
import './language-theatre.css';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ScrollToPlugin} from 'gsap/ScrollToPlugin';
import {Observer} from 'gsap/Observer';
import {offerings,regions,activities} from './content';
import {createMemorySession} from './memories.mjs';
import {chapterAt,journeyPose,stops,adjacentStop} from './world/journey.mjs';
import {afterlifeStops,afterlifePose,afterlifeChapterAt,afterlifeSpiritStops,afterlifeSpiritPose,afterlifeSpiritChapterAt,scenicEscortReturn} from './world/afterlife-layout.mjs';
import {createRouteMeasure,advanceTravel,advanceManualTravel,scrollIntent,TRAVEL} from './world/travel.mjs';
import {checkpoints} from './world/checkpoints';
import {hostStories} from './guide-stories';
import {visitorName,visitCast,findVisitCast} from './visit-cast.mjs';
import {renderReadingGuide,initializeReadingGuide} from './reading-guide';
import {createGuideTour} from './guide-tour.mjs';
import {createCityAudio} from './city-audio';
import {createMusicLibrary} from './music-library';
import {concertEmbedUrl,concertSongs,musicTracks} from './music-scores.mjs';
import {nightPlaces} from './world/night-locations.mjs';
import {worldEdition,worldEditions} from './world/world-editions.mjs';
import {createEditionScenicWalk} from './world/edition-scenic.mjs';
import {townGate} from './world/town-gate.mjs';
import {scenicOperaAt,SCENIC_BEAT_SECONDS} from './world/scenic-opera.mjs';
import {createHostStoryUI} from './host-story-ui';
import {documentedEventsHTML} from './documented-events';
import {createTourPlayback,tourCanBePaused,soundtrackCanPause} from './tour-playback.mjs';
import {touchMotion} from './explore-input.mjs';
import {createVisitControls} from './visit-controls';
import {exhibitById} from './world-learning-data.mjs';
import {trailTasks} from './learning-trail.mjs';
import {createBridgeRun,measureBridge} from './ps5-race-math.mjs';
import {routeFunctions} from './academics/route-graph.mjs';
import {routeConsoleSVG as routeGraphSVG,bridgeConsolePoint} from './academics/playroom-console-graph.mjs';
import {createWorldStudyUI,learningCollectionHTML} from './world-study-ui';
import {createProjectController} from './project-adventure';
import type {Ps5RacingSession} from './ps5-racing-game';
import {classroomRoute,createClassroomProgress} from './academics/classroom-route.mjs';
import type {ClassroomStation} from './academics/classroom.lessons';
import './academics/classroom.css';
import {createReadingMotion} from './reading-motion';
import {presentationTopics,presentationTopicFor} from './presentation-notes';
import './immersive-controls.css';
import './reading-editorial.css';
import './minimal-visit.css';
import './entry-journey.css';
import './playroom-tv.css';
import './visit-interaction-polish.css';
import type {World} from './world/runtime';
gsap.registerPlugin(ScrollTrigger,ScrollToPlugin,Observer);
const edition=worldEdition(new URLSearchParams(location.search).get('world'));
const editionPicker=()=>`<nav class="world-editions" aria-label="Compare world layouts">${worldEditions.map((option)=>{
 const query=new URLSearchParams(location.search);
 if(option.id==='original')query.delete('world');else query.set('world',option.id);
 const url=query.size?'?'+query.toString():'/';
 return `<a href="${url}"${option.id===edition.id?' aria-current="page"':''}><strong>${option.name}</strong><small>${option.description}</small></a>`;
}).join('')}</nav>`;
const icon=(name:string)=>{
  const paths:Record<string,string>={arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',book:'<path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',flower:'<path d="M12 9c-5-8-11-1-5 3-9 3-3 11 2 5 1 9 10 6 7 0 8 1 9-8 1-8 3-8-5-11-5 0Z"/><circle cx="12" cy="13" r="2"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'};
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??paths.flower}</svg>`;
};
const entrySpeaker=(enabled:boolean)=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/>${enabled?'<path d="M15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>':'<path d="m16 10 5 5m0-5-5 5"/>'}</svg>`;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<a class="skip-link" href="#reading-title">Skip to the reading view</a>
<div id="world" class="world world-cover" aria-hidden="true"></div><div class="world-shade" aria-hidden="true"></div>
<div id="journey-rail" aria-hidden="true"></div>
<div id="experience" data-chapter="threshold" aria-busy="false">
 <header class="world-header"><a class="wordmark" href="#threshold" aria-label="Día de Muertos, return to the entrance">${icon('flower')}<span>Día de<br>Muertos</span></a><nav aria-label="Experience controls"><button id="guide-button" class="quiet-button" aria-label="Toggle the arrival guide" aria-pressed="false">${icon('compass')}<span>Guide</span></button><button id="read-button" class="quiet-button">${icon('book')}<span>Read</span></button><button id="menu-button" class="quiet-button">${icon('menu')}<span>Worlds</span></button></nav></header>
 <section id="entry-stage" aria-labelledby="entry-title">
  <button id="entry-music" type="button" class="quiet-button" aria-label="Play soundtrack" title="Play soundtrack" aria-pressed="false">${entrySpeaker(false)}</button>
  <div class="entry-content">
   <div class="entry-welcome">
    <p class="entry-kicker">Día de Muertos</p>
    <h1 id="entry-title">Paths of <em>Remembrance</em></h1>
    <p class="entry-brief">Walk with Ahmed through a town preparing for Día de Muertos, then carry a lantern to the Grand Opera.</p>
    <div class="v79-cast-credit"><strong>Made by Class 10E Group 2</strong><span>${[visitorName,...visitCast.map(person=>person.name)].map(name=>`<span class="entry-cast-name">${name}</span>`).join(' · ')}</span></div>
    ${edition.living?`<p class="entry-edition">${edition.name}</p>`:''}
   </div>
   <div class="intro-actions" aria-label="Choose your visit">
    <div class="intro-launch-group">
     <button id="enter-guided" type="button">Scenic tour</button>
     <div class="entry-quiet-links">
      <button id="skip-intro" type="button">Free roam</button>
      <button id="entry-reading" type="button">Read the cultural guide</button>
     </div>
    </div>
   <details id="intro-more-options" class="intro-more-options">
     <summary id="intro-more-summary">Classroom &amp; destinations</summary>
     <div class="intro-more-actions">
      <button id="enter-world-game" type="button"><strong>Academic Journey</strong><small>Guided school exhibits</small></button>
      <button id="enter-presentation" type="button"><strong>Presenter journey</strong><small>Classroom speaking notes</small></button>
      <button id="intro-other-world" type="button"><strong>World of the Dead</strong><small>Cross into the imagined city</small></button>
      <button id="intro-theatre" type="button"><strong>Grand Opera</strong><small>Follow the lantern to a seat</small></button>
     </div>
     ${edition.living&&edition.afterlife?`<div class="edition-destinations"><button id="entry-edition-living" type="button"><strong>${edition.living.name}</strong><small>Walk the new Living World district</small></button><button id="entry-edition-afterlife" type="button"><strong>${edition.afterlife.name}</strong><small>Walk the new Afterlife district</small></button></div>`:''}
     ${editionPicker()}
    </details>
   </div>
  </div>
 </section>
 <section id="town-gate" hidden aria-label="Town entrance"><div><p id="town-gate-status" role="status">Follow the marigold path</p><button id="town-gate-open" type="button" hidden>Enter through the gate</button><button id="town-gate-back" type="button">Back to start</button></div></section>
 <div id="town-title-card" aria-hidden="true"><p>Welcome to the Day of the Dead.</p></div>
 <aside id="presenter-panel" hidden aria-label="Live presentation notes"></aside>
 <div id="escort-tracker" hidden role="status" aria-live="polite"><span id="escort-status-text">🏮 Lantern entering the World of the Dead</span><details class="escort-options"><summary>Opera &amp; Tour</summary><div class="escort-actions"><button id="escort-auto-tour" type="button">▶ World of the Dead Tour</button><button id="escort-follow" type="button">Follow Loved One</button><button type="button" data-uw-jump="sky-overlook">El Mirador</button><button type="button" data-uw-jump="spirit-street">Calle de los Espíritus</button><button type="button" data-uw-jump="foyer">Grand Entrance</button><button type="button" data-uw-jump="concert">Opera Parterre</button><button type="button" data-uw-jump="upper-galleries">Highest Galleries</button><button type="button" data-uw-jump="sky-crown">Sky Crown Belvedere</button><button id="escort-replay" type="button">Replay Walk</button><button id="sky-flight-start" type="button">Fly above the Opera</button><p id="sky-flight-message" hidden></p></div></details></div>
 <section id="sky-flight-controls" hidden aria-label="Flying tour controls"><span id="sky-flight-status" role="status">Opera skyline</span><button id="sky-flight-pause" type="button" aria-pressed="false">Pause</button><button id="sky-flight-end" type="button">Return to walking</button></section>
 <button id="interact-chip" hidden type="button"></button>
 <button id="playroom-cd-chip" hidden type="button">Inspect game disc</button>
 <button id="altar-objects" hidden type="button">Explore ofrenda objects</button>
 <section class="chapter-caption" aria-live="polite" aria-atomic="true"><h1 id="chapter-title">Follow the light.</h1><p id="chapter-description"></p><button id="chapter-action" class="text-link" hidden></button><button id="hear-host" class="text-link" hidden aria-controls="host-story">Hear the host ${icon('book')}</button></section>
 <p class="sr-only" lang="en">Welcome to the Day of the Dead. <span lang="es">Bienvenidos al Día de Muertos.</span></p>
 <div id="hotspots" class="hotspots"></div>
 <aside id="v79-cast-bubble" hidden><strong></strong><span aria-hidden="true"></span><button type="button" aria-label="Skip this line and continue the tour">Skip</button></aside>
 <div class="journey-footer"><button id="previous" class="round-button" aria-label="Previous place">${icon('back')}</button><div class="tour-controls"><button id="tour-play" aria-keyshortcuts="P Space" aria-pressed="false" disabled>Tour</button><label>Speed <select id="tour-speed"><option value="1">1×</option><option value="1.8" selected>1.8×</option><option value="2.5">2.5×</option><option value="3">3×</option></select></label></div><div class="journey-position"><span id="place-name">The threshold</span><div class="journey-stops" aria-label="Places in the journey">${stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id==='threshold'?' aria-current="step"':''}><span></span></button>`).join('')}</div></div><button id="next" class="round-button" aria-label="Enter the neighborhood">${icon('arrow')}</button></div>
 <div class="movement-tools"><button id="explore" class="quiet-button" hidden>${icon('compass')}<span>Explore</span></button><button id="music-button" class="quiet-button" aria-pressed="false"><span aria-hidden="true">♪</span><span>Music</span></button><select id="dock-track" aria-label="Original soundtrack"><option value="auto">Auto (by place)</option>${musicTracks.map(t=>`<option value="${t.id}">${t.title}</option>`).join('')}</select><button id="sound-library" class="quiet-button">Listening room</button><button id="present-button" class="quiet-button" aria-label="Toggle presentation notes" aria-pressed="false" aria-controls="presenter-panel">Notes</button><button id="dock-motion" class="quiet-button" aria-pressed="true">Motion: On</button><select id="dock-quality" aria-label="3D quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select><button id="film-music" class="quiet-button">♪ Film track on YouTube</button><button id="concert-music" class="quiet-button" aria-pressed="false">♪ Soundtrack</button><button id="other-world-button" class="quiet-button">✨ Other World</button><span id="movement-hint">Scroll to follow the light</span></div>
 <div id="touch-controls" hidden aria-label="Walking controls"><button data-walk="left" aria-label="Turn left">${icon('back')}</button><div><button data-walk="forward" aria-label="Walk forward">${icon('arrow')}</button><button data-walk="back" aria-label="Walk backward">${icon('back')}</button></div><button data-walk="right" aria-label="Turn right">${icon('arrow')}</button></div>
 <section id="classroom-progress" hidden aria-label="Academic journey progress">
  <p id="classroom-progress-label" role="status"></p><button type="button" id="leave-classroom">Leave tour</button>
  <progress id="classroom-progress-meter" aria-label="Academic stations completed"></progress>
 </section>
 <button id="finish-journey" class="primary-button" hidden>Cross the Marigold Bridge ${icon('arrow')}</button>
 <button id="skip-finale" class="quiet-button" hidden>Skip crossing</button>
 <button id="scenic-crossing-pause" class="quiet-button" type="button" hidden>Pause</button>
 <section id="scenic-finale" hidden aria-label="Scenic finale">
  <p id="scenic-finale-cue" role="status"></p>
  <button id="scenic-finale-pause" type="button">Pause</button>
  <button id="scenic-finale-exit" type="button">Explore freely</button>
 </section>
 <button id="exit-underworld" class="quiet-button" hidden>← Living World</button>
 <div id="checkpoint-hud" hidden role="navigation" aria-label="World checkpoints"><button id="cp-prev" type="button" aria-label="Previous checkpoint">‹</button><button id="cp-label" type="button" title="View all checkpoints">1/${stops.length}</button><button id="cp-next" type="button" aria-label="Next checkpoint">›</button></div>
 <section id="farewell" hidden aria-labelledby="farewell-title" tabindex="-1"><h2 id="farewell-title">Welcome to the World of the Dead.</h2><p class="sr-only" lang="es">Gracias por acompañarnos.</p><p>Your lantern has reached the Arrival Terrace. Meet your remembered companion and walk together into the Grand Opera.</p><div><button id="farewell-underworld" class="primary-button">Enter Grand Opera &amp; World of the Dead ${icon('compass')}</button><button id="farewell-replay" class="quiet-button">Begin again ${icon('arrow')}</button><button id="farewell-garden" class="text-link">Return to the memorial</button></div></section>
 <section id="playroom-tv-game" hidden aria-labelledby="playroom-tv-title">
  <header class="playroom-tv-head"><div><p>ICT · In-world console</p><h2 id="playroom-tv-title">DDE 6 · Sunset Drive</h2></div><button type="button" id="playroom-tv-return">Return to walking</button></header>
  <div class="playroom-tv-body">
   <div class="playroom-tv-graph-wrap"><figure class="playroom-route-figure"><figcaption><strong>Bridge profile</strong><span>Six connected pieces</span></figcaption><div id="playroom-tv-graph"></div><ul class="playroom-route-key" aria-label="Graph legend"><li class="key-line">Line</li><li class="key-parabola">Parabola</li><li class="key-vertex">Vertex</li><li class="key-car">Car</li></ul></figure><p id="playroom-tv-boot-status" role="status" aria-live="polite">The console is starting…</p></div>
   <div class="playroom-tv-readout" aria-live="polite"><span id="playroom-tv-piece">Bridge ready</span><strong id="playroom-tv-equation">Start at (0, 0)</strong><span id="playroom-tv-coefficient">Three lines · three parabolas · finish (24, 2)</span><span id="playroom-tv-domain">Three lines · three parabolas · finish (24, 2)</span><p id="playroom-tv-checkpoints" role="status" aria-live="polite">Optional marigold memory lights: 0 of 3</p><button type="button" id="playroom-tv-collect" hidden>Collect marigold memory light</button></div>
   <div class="playroom-tv-drive"><label for="playroom-tv-distance">Inspect distance on the bridge <output id="playroom-tv-distance-value" for="playroom-tv-distance">0.0 m</output></label><input id="playroom-tv-distance" type="range" min="0" max="24" step="0.1" value="0"><div class="playroom-tv-actions"><button type="button" id="playroom-tv-back" aria-label="Drive backward 0.5 metres">−0.5 m</button><button type="button" id="playroom-tv-play" aria-pressed="false">Drive</button><button type="button" id="playroom-tv-forward" aria-label="Drive forward 0.5 metres">+0.5 m</button><button type="button" id="playroom-tv-restart">Restart</button></div></div>
  </div>
 </section>
</div>
<div id="film-player" class="background-soundtrack" hidden aria-hidden="true"><div id="film-frame"></div></div>
<div id="concert-player" class="concert-dock-player minimized" hidden role="region" aria-label="Local soundtrack player"><div class="concert-player-bar"><span id="concert-player-title">♫ Track 1</span><div><button id="concert-quick-play" type="button" aria-label="Pause soundtrack" aria-pressed="true">Pause</button><button id="concert-next" type="button" title="Switch Track 1 / Track 2" aria-label="Next track">⏭</button><a id="concert-youtube-link" href="https://youtu.be/S2eXKEOw1BU" target="_blank" rel="noopener" aria-label="Open the artist’s original page">↗</a><button id="concert-player-toggle" type="button" aria-expanded="false" aria-label="Expand player">▴</button><button id="concert-player-close" type="button" aria-label="Stop soundtrack">×</button></div></div><div id="concert-frame"></div></div>
<div id="loading" role="status" hidden><span aria-hidden="true"></span><b id="loading-stage">Opening the world…</b></div>
<div id="world-error" hidden role="status"><p></p><button id="error-read">Continue in the reading view</button><button id="reload">Reload 3D</button></div>
<main id="reading" class="culture-guide" hidden>${renderReadingGuide({documentedEventsHTML:documentedEventsHTML(),learningHTML:learningCollectionHTML()})}</main>
<dialog id="drawer" aria-labelledby="drawer-title"><button class="drawer-close round-button" aria-label="Close details">${icon('close')}</button><div id="drawer-content"></div></dialog>
<dialog id="checkpoint" aria-labelledby="checkpoint-title"><button id="checkpoint-close" class="round-button" aria-label="Close this story">${icon('close')}</button><div id="checkpoint-content"></div></dialog>
<dialog id="ps5-modal" aria-label="PS5 Sunset Drive 3D Racing Mini-Game"><div id="ps5-mount"></div></dialog>
<dialog id="cd-inspect-modal" aria-labelledby="cd-title"><div id="cd-inspect-mount"></div></dialog>
<div id="scenic-soundtrack-media" hidden></div>
<div id="lantern-message" hidden role="status"></div><p id="announcement" class="sr-only" role="status"></p>`;
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const dialog=$<HTMLDialogElement>('#drawer'),content=$('#drawer-content'),experience=$('#experience'),rail=$('#journey-rail'),reading=$('#reading');
const ps5Modal=$<HTMLDialogElement>('#ps5-modal'),ps5Mount=$('#ps5-mount');
const cdModal=$<HTMLDialogElement>('#cd-inspect-modal'),cdMount=$('#cd-inspect-mount');
let ps5Session:Ps5RacingSession|null=null,ps5ClosingAt=0,ps5ReturnFocus:HTMLElement|null=null;
let ps5OnClosed:(()=>void)|undefined;
let ps5Load=0;
let cdReturnFocus:HTMLElement|null=null;
let lanternRaceBusy=false,lanternRaceOwnsPause=false;
let lanternRaceSession:{close:()=>void}|undefined;
let directLanternRace=false;
const canLaunchLanternRace=()=>directLanternRace||(academicActive&&academicProgress.next?.id==='math');
async function launchDirectLanternRace(){
 if(!await readyForVisit()||!world){announce('The race needs a 3D browser. Open the cultural guide to continue without 3D.');return;}
 const playroom=stops.find(stop=>stop.id==='playroom');
 if(!playroom)return;
 directLanternRace=true;
 world.setMode('guided');placeAt(playroom.progress);
 openCdModal($('#playroom-cd-chip'));
 const button=cdMount.querySelector<HTMLButtonElement>('#cd-lantern-race');
 if(button)await beginLanternRace(button);
}

async function beginLanternRace(button:HTMLButtonElement,fromMathLesson=false){
 if(lanternRaceBusy||!cdModal.open||!canLaunchLanternRace()||!world)return;
 const activeWorld=world, opener=cdReturnFocus, originalInert=app.inert;
 lanternRaceBusy=true;button.disabled=true;button.textContent='Opening The Last Lantern Run…';
 function returnToDisc(completed=false,failed=false){
  lanternRaceSession=undefined;lanternRaceBusy=false;lanternRaceOwnsPause=false;app.inert=originalInert;
  if(fromMathLesson&&academicActive&&academicProgress.next?.id==='math'&&world===activeWorld){
   if(completed){announce('The Last Lantern Run complete. Continue to the ICT exhibit.');finishAcademicStation('math');}
   else showAcademicStation(academicProgress.next,failed?'The race could not start. Use the graph or open the DDE 6 console instead.':'Race not completed. You can try again or continue with the graph.');
   return;
  }
  if(world===activeWorld&&canLaunchLanternRace()){
   openCdModal(opener??$('#leave-classroom'));
   if(completed)announce('The Last Lantern Run complete. You are back at the Playroom.');
   cdMount.querySelector<HTMLButtonElement>('#cd-lantern-race')?.focus({preventScroll:true});
  }
 }
 try{
  const {openTownRace}=await import('./world/v79-town-race');
  if(!cdModal.open||!button.isConnected||world!==activeWorld||!canLaunchLanternRace()){
   lanternRaceBusy=false;return;
  }
  window.clearTimeout(cdInsertTimer);cdInsertTimer=undefined;
  if(!discInserted)activeWorld.setPlayroomDiscState('resting');
  activeWorld.setInteractionBlocked(false);
  hideTownTitle();
  lanternRaceOwnsPause=true;cdModal.close();
  lanternRaceSession=activeWorld.startLanternRace(openTownRace,returnToDisc);app.inert=true;
 }catch{
  returnToDisc(false,true);
  const status=cdMount.querySelector('#cd-disc-status');if(status)status.textContent='The race could not start. You can still continue to DDE 6.';
 }
}
const playroomTvPanel=$<HTMLElement>('#playroom-tv-game');
let tvGameMode:'boot'|'game'|'paused'='paused',tvDistance=0,tvDriveFrame:number|undefined,tvBootTimer:number|undefined,cdInsertTimer:number|undefined;
let tvGameReturnFocus:HTMLElement|null=null,discInserted=false,tvGameStarted=false,academicDdeRun=false,academicDdeDistance=0;
const tvMemoryLights=new Set<number>();
const tvRun=createBridgeRun();
let tvHudAt=0,tvScreenAt=0;
function stopPlayroomDrive(){if(tvDriveFrame!==undefined)cancelAnimationFrame(tvDriveFrame);tvDriveFrame=undefined;}
function syncPlayroomTV(distance=tvDistance,mode=tvGameMode,animated=false){
 tvDistance=Math.max(0,Math.min(24,distance));tvGameMode=mode;
 if(playroomTvPanel.dataset.mode!==mode)playroomTvPanel.dataset.mode=mode;
 if(academicDdeRun)academicDdeDistance=tvRun.distance;
 const now=performance.now();
 if(!animated||now-tvScreenAt>=30){
  tvScreenAt=now;world?.setPlayroomTVGameState(mode,tvDistance,[...tvMemoryLights]);
 }
 if(animated&&now-tvHudAt<90)return;
 tvHudAt=now;
 const measured=measureBridge(tvDistance),piece=measured.piece,functionData=routeFunctions[piece.id-1];
 const x=$<HTMLInputElement>('#playroom-tv-distance');
 const updateText=(id:string,text:string)=>{const node=$(id);if(node.textContent!==text)node.textContent=text;};
 if(x&&x.value!==String(tvDistance))x.value=String(tvDistance);
 updateText('#playroom-tv-distance-value',`${tvDistance.toFixed(1)} m`);
 updateText('#playroom-tv-piece',tvDistance>=24?'Garden · (24, 2)':`f${piece.id} · ${piece.kind==='line'?'straight line':'parabola'}`);
 updateText('#playroom-tv-equation',tvDistance>=24?(tvRun.complete?'Goal reached: (24, 2)':'Graph endpoint (24, 2)'):piece.equation);
 updateText('#playroom-tv-return',academicDdeRun&&tvRun.complete?'Next subject':'Return to walking');
 const coefficient=functionData.expanded?.match(/a = (−?[0-9.]+)/)?.[1];
 $('#playroom-tv-coefficient').textContent=piece.kind==='parabola'?`Quadratic coefficient a = ${coefficient??'−0.5'}`:'Straight-line section · no quadratic coefficient';
 $('#playroom-tv-domain').textContent=tvDistance>=24?(tvRun.complete?'The six-piece route is complete.':'Graph endpoint preview. Drive the car to deliver the lantern.'):`x = ${tvDistance.toFixed(1)} · y = ${measured.height.toFixed(2)} · domain ${piece.lo} ≤ x ≤ ${piece.hi}`;
 const marker=document.querySelector<SVGCircleElement>('#playroom-tv-graph-marker');
 if(marker){
  const [px,py]=bridgeConsolePoint(tvDistance,measured.height),cx=px.toFixed(2),cy=py.toFixed(2);
  if(marker.getAttribute('cx')!==cx)marker.setAttribute('cx',cx);
  if(marker.getAttribute('cy')!==cy)marker.setAttribute('cy',cy);
  const plot=marker.ownerSVGElement,pieceId=String(piece.id);
  if(plot&&plot.dataset.piece!==pieceId)plot.dataset.piece=pieceId;
 }
 const nearbyLight=[6,14,22].find(checkpoint=>!tvMemoryLights.has(checkpoint)&&Math.abs(tvDistance-checkpoint)<=.55);
 const collectLight=$<HTMLButtonElement>('#playroom-tv-collect');collectLight.hidden=nearbyLight===undefined;
 if(nearbyLight!==undefined)collectLight.textContent=`Collect marigold light at ${nearbyLight} m`;
 $('#playroom-tv-checkpoints').textContent=`Optional marigold memory lights: ${tvMemoryLights.size} of 3 collected. Reach the glowing markers at 6, 14 and 22 m; each is separate from the scored equations.`;
 $('#playroom-tv-play').textContent=mode==='game'?'Pause':'Drive';$('#playroom-tv-play').setAttribute('aria-pressed',String(mode==='game'));
 const message=mode==='boot'?'The console is starting…':tvRun.complete?'Lantern delivered to the garden.':
   tvRun.distance!==tvDistance&&mode==='paused'?'Inspecting the graph. Drive resumes from the car’s actual position.':
   mode==='game'?'Follow the six functions and carry your lantern to the garden.':'Landmarks mark the way. Drive or step through the bridge.';
 const status=$('#playroom-tv-boot-status');if(status.textContent!==message)status.textContent=message;
 for(const id of ['distance','play','back','forward','restart'])$<HTMLButtonElement|HTMLInputElement>('#playroom-tv-'+id).disabled=mode==='boot';
}
function collectPlayroomMemoryLight(){
 const checkpoint=[6,14,22].find(mark=>!tvMemoryLights.has(mark)&&Math.abs(tvDistance-mark)<=.55);
 if(checkpoint===undefined){announce('Move near a glowing marker at 6, 14 or 22 metres to collect its optional memory light.');return;}
 tvMemoryLights.add(checkpoint);syncPlayroomTV(tvDistance,tvGameMode);
 announce(`Optional memory light collected at ${checkpoint} metres. The official DDE 6 route is unchanged.`);
}
function openPlayroomTVGame(opener?:HTMLElement|null){
 tvGameReturnFocus=opener??cdReturnFocus??(document.activeElement instanceof HTMLElement?document.activeElement:null);
 if(!tvGameStarted){tvRun.reset();tvMemoryLights.clear();tvGameStarted=true;}
 tvDistance=tvRun.distance;
 const graph=$('#playroom-tv-graph');if(!$('#playroom-tv-graph-marker'))graph.innerHTML=routeGraphSVG({label:'DDE 6 official six-function route, with the car position'});
 playroomTvPanel.hidden=false;experience.dataset.tvGame='true';world?.setInteractionBlocked(true);world?.setPaused(false);
 syncPlayroomTV(tvDistance,'boot');
 window.clearTimeout(tvBootTimer);tvBootTimer=window.setTimeout(()=>{if(playroomTvPanel.hidden)return;syncPlayroomTV(tvDistance,'paused');$('#playroom-tv-distance').focus({preventScroll:true});},matchMedia('(prefers-reduced-motion: reduce)').matches?0:720);
}
function returnFromPlayroomTV(){
 if(playroomTvPanel.hidden)return;stopPlayroomDrive();window.clearTimeout(tvBootTimer);tvBootTimer=undefined;
 playroomTvPanel.hidden=true;delete experience.dataset.tvGame;syncPlayroomTV(tvDistance,'paused');world?.setInteractionBlocked(false);world?.setPaused(scenicSessionPaused);
 const focus=tvGameReturnFocus;tvGameReturnFocus=null;restoreDrawerFocus(focus,document);
 if(academicDdeRun){
  academicDdeRun=false;
  if(tvRun.complete){finishAcademicStation('math');announce('DDE 6 complete. Continuing the required Academic Journey.');}
  else{const station=classroomRoute.find(item=>item.id==='math');if(station)showAcademicStation(station);announce('Your DDE 6 distance is saved. Continue the bridge or leave the Academic Journey.');}
  return;
 }
 announce('DDE 6 paused. You can continue walking through the house.');
}
function startPlayroomDrive(){
 if(tvGameMode==='boot')return;
 if(tvGameMode==='game'){stopPlayroomDrive();syncPlayroomTV(tvRun.distance,'paused');return;}
 if(tvRun.complete)tvRun.reset();
 syncPlayroomTV(tvRun.distance,'game');
 let last=performance.now();
 const advance=(now:number)=>{
  if(playroomTvPanel.hidden||tvGameMode!=='game'){tvDriveFrame=undefined;return;}
  const distance=tvRun.tick(document.hidden?0:(now-last)/1000);last=now;
  if(tvRun.complete){
   tvDriveFrame=undefined;syncPlayroomTV(distance,'paused');
   announce('Lantern delivered at 24 metres and height 2.');return;
  }
  syncPlayroomTV(distance,'game',true);
  tvDriveFrame=requestAnimationFrame(advance);
 };
 tvDriveFrame=requestAnimationFrame(advance);
}
function nudgePlayroomCar(delta:number){
 if(tvGameMode==='boot')return;
 stopPlayroomDrive();syncPlayroomTV(tvRun.drive(delta),'paused');
}
function openCdModal(opener?:HTMLElement){
 cdReturnFocus=opener??(document.activeElement instanceof HTMLElement?document.activeElement:null);
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 checkpointDelay?.kill();if(scenicSession)setScenicSessionPause(true);else pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 world?.setPlayroomDiscState(discInserted?'inserted':'resting');world?.setPaused(true);
 const resumeLabel=discInserted?'Resume DDE 6 on the TV':'Continue to DDE 6';
 cdMount.innerHTML=`<div class="cd-modal-shell">
  <header class="cd-modal-head"><div><p class="cd-kicker">Playroom · ICT exhibit</p><h2 id="cd-title">Paths of Remembrance</h2><p class="cd-subtitle">Game disc &amp; console</p></div><button type="button" class="hub-btn" id="cd-close" aria-label="Return to walking">✕ <span>Close</span></button></header>
  <div class="cd-disc-activity">
   <figure class="cd-art-preview"><img id="cd-preview-image" src="/project/game-disc-preview.webp" width="560" height="560" decoding="async" alt="Day of the Dead disc artwork with marigolds, a lantern-lit town and a white PS5 band"><a id="cd-preview-fallback" href="/project/game-disc.png" target="_blank" rel="noopener" hidden>Open full-resolution disc artwork</a><figcaption>Finished artwork · 1417 × 1417 px</figcaption></figure>
   <div class="cd-console-panel">
    <ol class="cd-stages" aria-label="Disc setup"><li data-cd-stage="ready">Pick up</li><li data-cd-stage="picked">Insert</li><li data-cd-stage="inserting">Start console</li></ol>
    <p class="cd-console-label">PS5-style console</p><div class="cd-insertion-demo" id="cd-insertion-demo" aria-hidden="true"><div class="cd-demo-console"><i></i><b></b></div>${discInserted?'':'<img id="cd-disc-animation" src="/project/game-disc-preview.webp" alt="">'}</div>
    <p id="cd-disc-status" role="status" aria-live="polite">${discInserted?'Disc inserted. Continue on the TV when you’re ready.':'Pick up the disc to start the console, or skip straight to the TV.'}</p>
    <div class="cd-insert-progress" aria-hidden="true"><span></span></div>
   </div>
  </div>
  <div class="cd-modal-actions">
   <div class="cd-step-actions">
    <button type="button" class="hub-btn is-primary" id="cd-pick-disc"${discInserted?' hidden':''}>Pick up disc</button>
    <button type="button" class="hub-btn is-primary" id="cd-insert-disc" hidden>Insert disc</button>
    <button type="button" class="hub-btn${discInserted?' is-primary':''}" id="cd-skip-to-game">${resumeLabel}</button>
    ${canLaunchLanternRace()&&worldAvailable&&!readingMode?'<button type="button" class="hub-btn cd-race-action" id="cd-lantern-race">Play The Last Lantern Run</button>':''}
   </div>
   <details class="cd-resources"><summary>Artwork and ICT notes</summary><div class="cd-resource-links"><a class="hub-btn" href="/project/PS5_Disc_The_Day_of_the_Dead.xcf" download>Editable GIMP project</a><a class="hub-btn" href="/project/game-disc.png" download>Finished PNG</a><a class="hub-btn" href="/project/cd-proof.pdf" download>Print proof PDF</a><button type="button" class="hub-btn" id="cd-read-ict">Open ICT notes</button></div></details>
   <p class="cd-skip-note">This is an in-world demo. The printed disc does not install a native PS5 game.</p>
  </div>
 </div>`;
 const shell=cdMount.querySelector<HTMLElement>('.cd-modal-shell')!;
 const preview=cdMount.querySelector<HTMLImageElement>('#cd-preview-image')!;
 const previewFallback=cdMount.querySelector<HTMLAnchorElement>('#cd-preview-fallback')!;
 let triedFullSize=false;
 const recoverDiscPreview=()=>{
  if(!triedFullSize){triedFullSize=true;preview.src='/project/game-disc.png';return;}
  preview.hidden=true;previewFallback.hidden=false;
 };
 preview.addEventListener('error',recoverDiscPreview);
 if(preview.complete&&!preview.naturalWidth)recoverDiscPreview();
 function presentStage(stage:'ready'|'picked'|'inserting'){
  shell.dataset.discStage=stage;
  shell.querySelectorAll('[data-cd-stage]').forEach(step=>{if((step as HTMLElement).dataset.cdStage===stage)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');});
 }
 presentStage(discInserted?'inserting':'ready');
 if(discInserted)shell.dataset.discStage='inserted';
 if(!cdModal.open)cdModal.showModal();
 const resetDisc=()=>{window.clearTimeout(cdInsertTimer);cdInsertTimer=undefined;if(!discInserted)world?.setPlayroomDiscState('resting');world?.setInteractionBlocked(false);};
 cdMount.querySelector<HTMLButtonElement>('#cd-close')!.onclick=()=>{resetDisc();cdModal.close();};
 const raceButton=cdMount.querySelector<HTMLButtonElement>('#cd-lantern-race');
 if(raceButton)raceButton.onclick=()=>void beginLanternRace(raceButton);
 cdMount.querySelector<HTMLButtonElement>('#cd-read-ict')!.onclick=()=>{cdModal.close();void siteMenu?.openPanel({view:'read',subject:'ict'});};
 const pick=cdMount.querySelector<HTMLButtonElement>('#cd-pick-disc')!,insert=cdMount.querySelector<HTMLButtonElement>('#cd-insert-disc')!,demo=cdMount.querySelector<HTMLElement>('#cd-insertion-demo')!;
 pick.onclick=()=>{world?.setPlayroomDiscState('picked');presentStage('picked');demo.classList.add('is-picked');$('#cd-disc-status').textContent='Disc picked up. Select Insert disc to place it in the slot.';pick.hidden=true;insert.hidden=false;insert.focus({preventScroll:true});};
 insert.onclick=()=>{
  if(!cdModal.open||lanternRaceBusy||cdInsertTimer!==undefined)return;
  presentStage('inserting');demo.classList.add('is-inserting');
  $('#cd-disc-status').textContent='Inserting disc and starting the TV…';
  insert.disabled=true;if(raceButton)raceButton.disabled=true;
  $<HTMLButtonElement>('#cd-skip-to-game').disabled=true;
  world?.setInteractionBlocked(true);world?.setPaused(false);world?.setPlayroomDiscState('inserting');
  cdInsertTimer=window.setTimeout(()=>{
   cdInsertTimer=undefined;
   if(!cdModal.open)return;
   discInserted=true;world?.setPlayroomDiscState('inserted');
   const opener=cdReturnFocus;cdModal.close();openPlayroomTVGame(opener);
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:650);
 };
 cdMount.querySelector<HTMLButtonElement>('#cd-skip-to-game')!.onclick=()=>{window.clearTimeout(cdInsertTimer);cdInsertTimer=undefined;if(!discInserted)world?.setPlayroomDiscState('resting');const opener=cdReturnFocus;cdModal.close();openPlayroomTVGame(opener);};
}
cdModal.addEventListener('cancel',()=>{window.clearTimeout(cdInsertTimer);cdInsertTimer=undefined;if(!discInserted)world?.setPlayroomDiscState('resting');world?.setInteractionBlocked(false);});
cdModal.addEventListener('click',e=>{if(e.target===cdModal){if(!discInserted)world?.setPlayroomDiscState('resting');cdModal.close();}});
cdModal.addEventListener('close',()=>{
 if(lanternRaceOwnsPause)return;
 window.clearTimeout(cdInsertTimer);cdInsertTimer=undefined;
 if(playroomTvPanel.hidden)world?.setInteractionBlocked(false);
 world?.setPaused(scenicSessionPaused||readingMode||dialog.open||checkpoint.open||ps5Modal.open||classroomReadingPaused());
 if(!readingMode&&!academicActive&&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!exploring&&!world?.exploringUnderworld&&!ending)inputObserver?.enable();
 if(!ps5Modal.open)restoreDrawerFocus(cdReturnFocus,document);
 cdReturnFocus=null;refreshCityAudio();
});
$('#playroom-tv-return').addEventListener('click',returnFromPlayroomTV);
$('#playroom-tv-play').addEventListener('click',startPlayroomDrive);
$('#playroom-tv-back').addEventListener('click',()=>nudgePlayroomCar(-.5));
$('#playroom-tv-forward').addEventListener('click',()=>nudgePlayroomCar(.5));
$('#playroom-tv-restart').addEventListener('click',()=>{stopPlayroomDrive();tvRun.reset();syncPlayroomTV(0,'paused');announce('DDE 6 restarted at the bridge start. Your collected memory lights remain saved.');});
$('#playroom-tv-collect').addEventListener('click',collectPlayroomMemoryLight);
$('#playroom-tv-distance').addEventListener('input',event=>{stopPlayroomDrive();const value=Number((event.currentTarget as HTMLInputElement).value);syncPlayroomTV(value,'paused');});
playroomTvPanel.addEventListener('keydown',event=>{
 const e=event as KeyboardEvent,target=e.target as HTMLElement;
 if(target instanceof HTMLInputElement||target instanceof HTMLButtonElement)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();nudgePlayroomCar(e.key==='ArrowRight'?.5:-.5);}
});
function cleanupPs5Game(){
 if(ps5Modal.open)return;
 ps5Load++;
 ps5ClosingAt=performance.now();
 ps5Session?.dispose();ps5Session=null;
 ps5Mount.replaceChildren();
 document.body.classList.remove('ps5-open');
 world?.setPaused(scenicSessionPaused||readingMode||dialog.open||checkpoint.open||cdModal.open||classroomReadingPaused());
 if(!readingMode&&!academicActive&&!dialog.open&&!checkpoint.open&&!exploring&&!world?.exploringUnderworld&&!ending)inputObserver?.enable();
 refreshCityAudio();
 const closed=ps5OnClosed;ps5OnClosed=undefined;
 if(!closed)restoreDrawerFocus(ps5ReturnFocus,document);
 ps5ReturnFocus=null;
 closed?.();
}
function closePs5Game(){
 if(ps5Modal.open)ps5Modal.close();
}
async function openPs5Game(opener?:HTMLElement|null,startMath=false, academic?:{complete:()=>void;closed:()=>void}){
 if(ps5Modal.open)return;
 ps5ReturnFocus=opener??(document.activeElement instanceof HTMLElement?document.activeElement:null);
 ps5OnClosed=academic?.closed;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 checkpointDelay?.kill();pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 world?.setPaused(true);
 document.body.classList.add('ps5-open');
 ps5Mount.innerHTML='<div class="class-shell"><p role="status">Opening DDE 6…</p><button type="button" class="quiet-button" data-close-race>Return</button></div>';
 ps5Mount.querySelector<HTMLButtonElement>('[data-close-race]')!.onclick=closePs5Game;
 ps5Modal.showModal();
 refreshCityAudio();
 const request=++ps5Load;
 try{
  const {mountPs5RacingGame}=await import('./ps5-racing-game');
  if(request!==ps5Load||!ps5Modal.open)return;
  ps5Session=mountPs5RacingGame(ps5Mount,closePs5Game,{startMath,completeAcademic:academic?.complete});
  if(!startMath)ps5Mount.querySelector<HTMLElement>('#ps5-mode-play')?.focus({preventScroll:true});
  announce(startMath?'DDE 6 math activity is open. Drive the six-function bridge.':'Started DDE 6 Sunset Drive. Use Space to jump and arrow keys or touch to steer.');
 }catch{
  if(request!==ps5Load||!ps5Modal.open)return;
  const canUseTV=!academic&&worldAvailable&&!!world&&!readingMode;
  ps5Mount.innerHTML=`<div class="class-shell"><h2>DDE 6 · Sunset Drive</h2><p role="status">${canUseTV?'The standalone arcade is unavailable. You can still drive the same six-function bridge on the Playroom TV.':'The standalone arcade is unavailable. The Mathematics guide still has the complete route, equations, and working.'}</p><button type="button" class="primary-button" data-game-fallback>${canUseTV?'Play on the Playroom TV':'Open the Mathematics guide'}</button> <button type="button" class="quiet-button" data-close-race>Return</button></div>`;
  ps5Mount.querySelector<HTMLButtonElement>('[data-close-race]')!.onclick=closePs5Game;
  const fallback=ps5Mount.querySelector<HTMLButtonElement>('[data-game-fallback]')!;
  fallback.onclick=()=>{
   const opener=ps5ReturnFocus;
   ps5OnClosed=()=>{
    if(canUseTV){if(currentChapter==='playroom'||world?.canReachPlayroom())openCdModal(opener??undefined);else jumpTo('playroom',false,()=>openCdModal(opener??undefined),true);}
    else void siteMenu?.openPanel({view:'read',subject:'math'});
   };
   closePs5Game();
  };
  fallback.focus({preventScroll:true});
 }
}
ps5Modal.addEventListener('cancel',()=>{ps5ClosingAt=performance.now();});
ps5Modal.addEventListener('close',cleanupPs5Game);
// Touring must remain reachable even while the entrance hides its destination strip.
const visitControls=createVisitControls(experience,()=>{hotspotLayoutAt=0;clearTouch();heldTravel.clear();manualUntil=0;stopTravel();world?.clearInput();});
const readingMotion=createReadingMotion(reading);
const touchPointers=new Map<number,string>();
function clearTouch(){touchPointers.clear();world?.setTouch(0,0);}
initializeReadingGuide(reading,{visit:(id:string)=>{void enterWorld(id);}});
const checkpoint=$<HTMLDialogElement>('#checkpoint'),seenCheckpoints=new Set<string>();let checkpointDelay:gsap.core.Tween|undefined,wordMotion:gsap.core.Timeline|undefined;
let siteMenu:ReturnType<typeof createSiteMenu>|undefined;
let world:World|undefined,progress=0,currentChapter='threshold',exploring=false,readingMode=false,ambient=true,quality='auto',returnFocus:HTMLElement|null=null;
let crossingRequest=0, memoryDeparture=false, theatreCrossingPending=false;
let ending=false,tourPlaying=false,tourSpeed=1.8,manualUntil=0,programmaticScrollUntil=0;
let scenicSession=false,scenicSessionPaused=false;
const scenicSoundtrack=createScenicSoundtrack({
 mount:media=>{media.id='scenic-soundtrack-audio';$('#scenic-soundtrack-media').replaceChildren(media);},
 status:state=>{
  const host=$('#world');
  host.dataset.scenicMusic=state;
  if(scenicSession)host.dataset.music=state;
  if(state!=='unavailable'){delete host.dataset.scenicMusicError;delete host.dataset.scenicMusicErrorSource;}
 },
 blocked:(error,failedSource)=>{
  const details=error&&typeof error==='object'&&'message' in error?String(error.message):'Unknown media error';
  $('#world').dataset.scenicMusicError=details;
  $('#world').dataset.scenicMusicErrorSource=failedSource;
  audioPreference.disable();updateSoundButtons();musicLibrary.sync();
  announce('The recorded soundtrack could not start. Select Play soundtrack to try again.');
 },
});
function syncScenicSessionControls(){
 const button=$('#scenic-crossing-pause'),label=scenicSessionPaused?'Resume':'Pause';
 button.hidden=!scenicSession||!ending||!$('#farewell').hidden;
 button.textContent=label;button.setAttribute('aria-pressed',String(scenicSessionPaused));
 if(scenicSession){
  const main=$('#tour-play');main.textContent=label;main.setAttribute('aria-pressed',String(!scenicSessionPaused));
  main.setAttribute('aria-label',label+' the guided tour');
  if(scenicStory==='escort'||scenicStory==='opera')syncScenicFinalePause();
  if(world?.exploringUnderworld){const escort=$('#escort-auto-tour');escort.textContent=label+' Tour';escort.setAttribute('aria-pressed',String(!scenicSessionPaused));}
 }
}
function setScenicSessionPause(value:boolean){
 if(!scenicSession||value===scenicSessionPaused)return;
 scenicSessionPaused=value;
 clearTouch();heldTravel.clear();manualUntil=0;cursorHoldUntil=0;pointerIsDown=false;
 if(value)stopTravel();
 world?.setPaused(value);
 scenicSoundtrack.setPaused(value);
 if(value)cityAudio.silenceScenicCue();
 syncScenicSessionControls();
 announce(value?'Tour and soundtrack paused.':'Tour resumed.');
}
function stopScenicSession(){
 if(!scenicSession)return;
 const wasPaused=scenicSessionPaused;scenicSoundtrack.stop();
 scenicSession=false;scenicSessionPaused=false;syncScenicSessionControls();
 if(wasPaused&&!dialog.open&&!checkpoint.open&&!cdModal.open&&!ps5Modal.open&&!readingMode)world?.setPaused(false);
}
$('#scenic-crossing-pause').onclick=()=>setScenicSessionPause(!scenicSessionPaused);

let directVisitTimer:number|undefined;
let hotspotLayoutAt=0,hotspotPanels:DOMRect[]=[];
const audioPosition=[0,1.75,0];
function refreshHotspotLayout(){if(hotspotLayoutAt)return;hotspotLayoutAt=1;hotspotPanels=['.world-header','.chapter-caption','#host-story','#presenter-panel','#escort-tracker','#interact-chip','#altar-objects','#sky-flight-controls','#farewell','#dock-expand-tray','#dock-peek','#touch-controls','#world-study','#afterlife-journey'].flatMap(selector=>{const element=document.querySelector<HTMLElement>(selector);if(!element)return[];const rect=element.getBoundingClientRect();return rect.width&&rect.height&&getComputedStyle(element).visibility!=='hidden'?[rect]:[];});}
let worldReady:Promise<boolean>|undefined,worldAvailable=false,worldFailed=false,worldEntryRequest=0;
let startupStage='Not started',startupFailure='';
const presenterWindow=new URLSearchParams(location.search).has('presenter');if(presenterWindow)document.body.classList.add('presenter-window');
const threeDisabled=presenterWindow||new URLSearchParams(location.search).has('no3d');
const returnWorldLabel=$('#return-world').innerHTML;
const retryWorldButton=createWorldRetryButton($<HTMLButtonElement>('#return-world'),()=>location.reload());
function disableWorldEntries(message:string){const button=$<HTMLButtonElement>('#return-world');button.disabled=true;button.removeAttribute('aria-busy');button.textContent=message;reading.querySelectorAll<HTMLButtonElement>('[data-culture-visit],[data-study-visit]').forEach(b=>{b.disabled=true;b.title=message+'. The complete reading view is available.';});}
function cancelDirectVisit(){if(directVisitTimer!==undefined){clearTimeout(directVisitTimer);directVisitTimer=undefined;}$('#world').style.opacity='1';document.body.classList.remove('checkpoint-transition');}
const heldTravel=new Set<string>();
const route=createRouteMeasure(journeyPose);
const stopDwellMs:Record<string,number>={
  threshold:3000,crossing:3200,plazuela:3600,'everyday-street':3600,
  street:4200,'music-salon':4600,'hearth-parlor':4800,
  playroom:4600,overlook:4800,market:4600,
  'artisan-courtyard':4500,
  workshop:4400,kitchen:4600,preparation:7400,avenue:4200,cemetery:4800,graves:4600,
  home:5600,family:5800,celebration:5800,plaza:6000,tomb:5800,tombs:5600,garden:6000,
};
const scenicStops=new Set(['street','home','family','plazuela','plaza','market','artisan-courtyard','preparation','cemetery','garden']);
const autoTour=createTourPlayback(stops.filter(s=>scenicStops.has(s.id)).map(s=>({distance:route.distanceAt(s.progress),dwellMs:stopDwellMs[s.id]??4500})));
let scenicClock=0,spiritClock=0;
type ScenicStoryPhase='living'|'crossing'|'city'|'escort'|'opera';
let scenicStory:ScenicStoryPhase|undefined,scenicFinalePaused=false,scenicOperaSeconds=0,scenicDwellAt=-1;
const originalStoryLines:Record<string,[string,string]>={
 home:['A photograph for the ofrenda','Lucía’s family remembers Abuela Rosa with a photograph. There is a tune they still play for her, too.'],
 preparation:['The song in the second home','A neighbor plays a few bars on the guitar. Lucía recognizes the tune her grandmother used to hum.'],
 plaza:['The town gathers','People gather around the musicians as the procession crosses the square.'],
 garden:['One light goes ahead','A lantern carries the memory across the bridge.'],
};
function scenicCanPlayMusic(){
 return !scenicSoundtrack.active&&audioPreference.enabled&&!userStoppedSoundtrack&&concertIndex===null&&!manualTrackSelected&&$('#film-player').hidden;
}
function setStoryStatus(value:string){
 const cue=$('#scenic-finale-cue');if(cue.textContent!==value)cue.textContent=value;
}
function clearScenicStory(){
 const hadFinale=scenicStory==='escort'||scenicStory==='opera';
 scenicStory=undefined;scenicFinalePaused=false;scenicDwellAt=-1;
 cityAudio.silenceScenicCue();world?.setScenicPhoto();$('#scenic-finale').hidden=true;
 if(hadFinale){world?.pauseEscort(false);world?.setScenicOpera();world?.setInteractionBlocked(false);}
}
function finishScenicFinale(showThanks=false){
 stopScenicSession();clearScenicStory();
 if(world?.exploringUnderworld){world.adoptAfterlifeInPlace();$('#touch-controls').hidden=false;}
 experience.dataset.touring='false';syncOtherWorldButton();refreshCityAudio(true);
 if(world?.exploringUnderworld)$('#tour-play').focus({preventScroll:true});
 announce('Scenic tour complete. Explore the World of the Dead at your pace.');
 if(showThanks)showDrawer(heading('Thank you for sharing this journey.', '<p>From the marigold gate to the Grand Opera. Made by Class 10E Group 2.</p>'));
}
function startScenicOpera(){
 if(!world)return;
 underworldDest='concert';syncFooterStopHighlight('concert',true);syncCheckpointHud();
 scenicStory='opera';scenicOperaSeconds=0;scenicFinalePaused=false;
 world.setInteractionBlocked(true);
 world.setScenicOpera(0,!ambient||reduced.matches);
 syncScenicFinalePause();$('#scenic-finale-exit').textContent='Skip performance';
 setStoryStatus('The house settles');
}
function startScenicEscort(){
 if(!world)return;
 scenicStory='escort';scenicFinalePaused=false;
 enterOtherWorld('terrace');
 const name=memory?.dedication?.trim()||'Nuestra Familia';
 afterlifeStory.act('terrace','give:'+name);syncAfterlifeActivities();
 if(ambient&&!reduced.matches)gsap.fromTo($('#world'),{opacity:.25},{opacity:1,duration:.45,overwrite:true});
 const panel=$('#scenic-finale');panel.hidden=false;
 syncScenicFinalePause();$('#scenic-finale-exit').textContent='Explore freely';
 $('#touch-controls').hidden=true;experience.dataset.touring='true';
 if(!ambient||reduced.matches){world.visitUnderworldPlace('concert');startScenicOpera();return;}
 world.replayEscort();world.followEscort();
 setStoryStatus('Follow the lantern recipient to the Grand Opera.');
}
function advanceScenicFinale(delta:number){
 if(!world?.exploringUnderworld){clearScenicStory();return;}
 const blocked=dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||readingMode||!$('#visit-tools').hidden;
 if(scenicStory==='escort'){
  world.pauseEscort(scenicFinalePaused||blocked);
  if(scenicFinalePaused||blocked)return;
  if(!ambient||reduced.matches){world.visitUnderworldPlace('concert');startScenicOpera();}
  else if(world.escortStatus().arrived)startScenicOpera();
  else if(!world.followingEscort)finishScenicFinale();
  return;
 }
 if(scenicFinalePaused||blocked){cityAudio.silenceScenicCue();return;}
 scenicOperaSeconds+=Math.min(delta,80)/1000;
 const cue=scenicOperaAt(scenicOperaSeconds,!ambient||reduced.matches);
 world.setScenicOpera(cue.time,!ambient||reduced.matches);
 setStoryStatus(cue.cue.name);
 if(scenicCanPlayMusic())cityAudio.playScenicCue('opera',cue.beat);else cityAudio.silenceScenicCue();
 if(cue.done)finishScenicFinale(true);
}
function syncScenicFinalePause(){
 const paused=scenicSessionPaused||scenicFinalePaused,control=$('#scenic-finale-pause'),label=paused?'Resume':'Pause';
 control.textContent=label;control.setAttribute('aria-label',label+' finale');
 control.setAttribute('aria-pressed',String(paused));
}
function toggleScenicFinale(){
 if(scenicSession){setScenicSessionPause(!scenicSessionPaused);return;}
 if(scenicStory!=='escort'&&scenicStory!=='opera')return;
 scenicFinalePaused=!scenicFinalePaused;
 syncScenicFinalePause();
 if(scenicFinalePaused)cityAudio.silenceScenicCue();
 if(scenicStory==='escort')world?.pauseEscort(scenicFinalePaused);
 syncOtherWorldButton();
}
$('#scenic-finale-pause').onclick=toggleScenicFinale;
$('#scenic-finale-exit').onclick=()=>finishScenicFinale();
let townEntry:{phase:'approach'|'gate'|'cross';elapsed:number;activeMS:number;lastTick?:number;slow:boolean;complete:()=>void}|undefined;
let districtTour:{realm:'living'|'afterlife';walk:ReturnType<typeof createEditionScenicWalk>;elapsed:number;paused:boolean;complete:()=>void}|undefined;
function cancelTownEntry(){
 if(!townEntry)return;
 townEntry=undefined;delete experience.dataset.townEntry;$('#town-gate').hidden=true;
}
function beginTownEntry(complete:()=>void){
 if(!world)return;
 if(ending)exitEnding();else if(world.exploringUnderworld)exitUnderworldExplore(false);
 if(exploring)setExplore(false);
 detachMusicTour();pauseTour();stopTravel();visitControls.close();
 world.setMode('guided');world.setPaused(false);inputObserver?.disable();placeAt(0);
 townEntry={phase:'approach',elapsed:0,activeMS:0,lastTick:performance.now(),slow:false,complete};
 experience.dataset.townEntry='approach';$('#town-gate-status').textContent='Follow the marigold path';
 $('#town-gate-open').hidden=false;$('#town-gate-open').textContent='Enter town now';$('#town-gate').hidden=false;
 if(!ambient||reduced.matches)reachTownGate();
}
function hideTownTitle(){
 const title=$('#town-title-card');
 title.classList.remove('is-visible');
 title.removeEventListener('animationend',hideTownTitle);
}
function showTownTitle(){
 if(lanternRaceBusy)return;
 const title=$('#town-title-card');
 if(title.classList.contains('is-visible'))return;
 title.classList.add('is-visible');
 title.addEventListener('animationend',hideTownTitle);
}
function reachTownGate(){
 if(!townEntry)return;
 placeAt(townGate.approach);townEntry.phase='gate';townEntry.elapsed=0;
 experience.dataset.townEntry='gate';$('#town-gate-status').textContent='Tap the calavera to enter';
 $('#town-gate-open').textContent='Enter through the gate';$('#town-gate-open').focus({preventScroll:true});
}
function openTownGate(){
 if(townEntry?.phase!=='gate')return;
 if(townEntry.slow||!ambient||reduced.matches){finishTownEntry();return;}
 townEntry.phase='cross';townEntry.elapsed=townEntry.activeMS=0;townEntry.lastTick=performance.now();experience.dataset.townEntry='cross';
 $('#town-gate-open').textContent='Continue into town now';$('#town-gate-status').textContent='Bienvenidos';
}
function finishTownEntry(){
 if(!townEntry)return;
 const {complete}=townEntry;
 cancelTownEntry();placeAt(townGate.exit);complete();
 showTownTitle();
}
function advanceTownEntry(delta:number,now=performance.now()){
 if(!world||!townEntry||townEntry.phase==='gate')return;
 const approach=townEntry.phase==='approach';
 if(!ambient||reduced.matches){if(approach)reachTownGate();else finishTownEntry();return;}
 // Keep normal camera easing, but bound slow rendering in real foreground time rather than frame count.
 if(townEntry.lastTick!==undefined)townEntry.activeMS+=Math.max(0,now-townEntry.lastTick);
 townEntry.lastTick=now;
 if(townEntry.activeMS>=5000){
  townEntry.slow=true;
  if(approach)reachTownGate();else finishTownEntry();
  return;
 }
 townEntry.elapsed+=Math.max(0,Math.min(delta,50));
 const t=Math.min(1,townEntry.elapsed/(approach?2550:3250));
 const easing=t*t*(3-2*t);
 progress=approach?townGate.approach*easing:townGate.approach+(townGate.exit-townGate.approach)*easing;
 world.setProgress(progress);
 if(t>=1){if(approach)reachTownGate();else finishTownEntry();}
}
function returnFromTownGate(){
 hideTownTitle();
 stopScenicSession();cancelTownEntry();
 if(academicActive)leaveClassroom(false);
 placeAt(0);$('#enter-guided').focus({preventScroll:true});
}
function activateTownEntry(){
 if(townEntry?.phase==='gate')openTownGate();
 else if(townEntry)finishTownEntry();
}
$('#town-gate-open').onclick=activateTownEntry;
$('#town-gate-back').onclick=returnFromTownGate;

function stopEditionScenic(){
 if(!districtTour)return;
 districtTour=undefined;world?.setEditionTourPose();experience.dataset.touring='false';
}
function beginEditionScenic(realm:'living'|'afterlife',complete:()=>void){
 const district=edition[realm];
 if(!district||!world){complete();return;}
 const walk=createEditionScenicWalk(district,realm==='afterlife'?83.805:1.75);
 districtTour={realm,walk,elapsed:0,paused:false,complete};
 if(ambient&&!reduced.matches)gsap.fromTo($('#world'),{opacity:.25},{opacity:1,duration:.45,ease:'power2.out',overwrite:true});
 world.setEditionTourPose(walk.pose(!ambient||reduced.matches?walk.duration:0));
 experience.dataset.touring='true';$('#touch-controls').hidden=true;
 $('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';
 $('#place-name').textContent=district.name;$('#chapter-title').textContent=district.name;
 $('#chapter-description').textContent=district.description;$('#chapter-action').hidden=true;$('#hear-host').hidden=true;
 syncCheckpointHud();
 announce(district.name+'. '+district.description);
}
function advanceEditionScenic(delta:number){
 if(!world||!districtTour||districtTour.paused)return;
 const {walk,complete,realm}=districtTour;
 districtTour.elapsed+=Math.min(delta,50)/1000;
 const t=!ambient||reduced.matches?walk.duration-2.4+districtTour.elapsed:districtTour.elapsed;
 if(t<walk.duration){world.setEditionTourPose(walk.pose(t));return;}
 stopEditionScenic();
 if(realm==='afterlife'){world.adoptAfterlifeInPlace();$('#touch-controls').hidden=false;}
 complete();
}
const afterlifeRoute=createRouteMeasure(afterlifePose);
const afterlifeSpiritRoute=createRouteMeasure(afterlifeSpiritPose);
type AfterlifeStopItem={id:string;name:string;progress:number;start:number;dwellMs:number;checkpointId?:string};
const typedAfterlifeStops=afterlifeStops as AfterlifeStopItem[];
const typedSpiritStops=afterlifeSpiritStops as AfterlifeStopItem[];
const afterlifeAutoPlayback=createTourPlayback(typedSpiritStops.map(s=>({distance:afterlifeSpiritRoute.distanceAt(s.progress),dwellMs:s.dwellMs??1600})));
const scenicCityPlayback=createTourPlayback([
 ...typedSpiritStops.filter(s=>s.progress<scenicEscortReturn).map(s=>({distance:afterlifeSpiritRoute.distanceAt(s.progress),dwellMs:s.dwellMs??1600})),
 {distance:afterlifeSpiritRoute.distanceAt(scenicEscortReturn),dwellMs:900},
]);
function activeAfterlifePlayback(){return scenicStory==='city'?scenicCityPlayback:afterlifeAutoPlayback;}

let afterlifeTravel={distance:0,velocity:0},afterlifeDesiredDistance=0;
let cursorHoldUntil=0,pointerIsDown=false,lastPointerX=-1,lastPointerY=-1,cursorPausedTour=false,userPausedTour=false;
let afterlifeAutoTour=false,afterlifeAutoPaused=false,afterlifeAutoProgress=0,afterlifePausedCam:[number,number,number]|null=null;
function nearestAfterlifeSpiritProgress(){
 if(!world)return afterlifeAutoProgress;
 const c=world.camera.position;
 let best=afterlifeAutoProgress,bestD=Infinity;
 for(let i=0;i<=120;i++){
  const p=i/120,pos=afterlifeSpiritPose(p).position;
  const d=Math.hypot(c.x-pos[0],(c.y-pos[1])*1.4,c.z-pos[2]);
  if(d<bestD){bestD=d;best=p;}
 }
 return best;
}
function renderFooterStops(realm:'living'|'afterlife'){
 const strip=$('.journey-stops');
 if(realm==='afterlife'){
  strip.setAttribute('aria-label','World of the Dead checkpoints');
  strip.innerHTML=typedAfterlifeStops.map(s=>`<button data-afterlife-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id===underworldDest?' aria-current="step"':''}><span></span></button>`).join('');
 }else{
  strip.setAttribute('aria-label','Places in the journey');
  strip.innerHTML=stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id===currentChapter?' aria-current="step"':''}><span></span></button>`).join('');
 }
}
function syncFooterStopHighlight(id:string,afterlife:boolean){
 const attr=afterlife?'data-afterlife-stop':'data-stop';
 document.querySelectorAll<HTMLElement>(`[${attr}]`).forEach(b=>{
  if(b.getAttribute(attr)===id){
   b.setAttribute('aria-current','step');
   const strip=b.parentElement;
   if(strip&&strip.scrollWidth>strip.clientWidth)strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;
  }else b.removeAttribute('aria-current');
 });
}
function stopAfterlifeAutoTour(){
 if(!afterlifeAutoTour)return;
 afterlifeAutoTour=false;
 afterlifeAutoPaused=true;
 if(world){const c=world.camera.position;afterlifePausedCam=[c.x,c.y,c.z];}
 activeAfterlifePlayback().pause();
 afterlifeTravel.velocity=0;
 afterlifeDesiredDistance=afterlifeTravel.distance;
 world?.adoptAfterlifeInPlace();
 experience.dataset.touring='false';
 experience.dataset.cursorHold='false';
 if(world?.exploringUnderworld)$('#touch-controls').hidden=false;
 syncOtherWorldButton();
}
function startAfterlifeAutoTour(restart=false){
 if(!world)return;
 detachMusicTour();
 if(!world.exploringUnderworld)enterOtherWorld('terrace');
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 visitControls.close();cancelHostStory();
 if(restart||afterlifeAutoProgress>=.99){
  afterlifeAutoProgress=0;
  afterlifeAutoPaused=false;
  afterlifePausedCam=null;
 }else if(afterlifeAutoPaused&&afterlifePausedCam){
  const c=world.camera.position;
  const moved=Math.hypot(c.x-afterlifePausedCam[0],c.y-afterlifePausedCam[1],c.z-afterlifePausedCam[2]);
  if(moved>1.2)afterlifeAutoProgress=nearestAfterlifeSpiritProgress();
 }else if(!afterlifeAutoPaused){
  afterlifeAutoProgress=nearestAfterlifeSpiritProgress();
 }
 afterlifeAutoPaused=false;
 afterlifeTravel={distance:afterlifeSpiritRoute.distanceAt(afterlifeAutoProgress),velocity:0};
 afterlifeDesiredDistance=afterlifeTravel.distance;
 activeAfterlifePlayback().start();
 spiritClock=0;
 afterlifeAutoTour=true;cursorHoldUntil=0;pointerIsDown=false;cursorPausedTour=false;userPausedTour=false;
 $('#tour-speed').parentElement!.hidden=false;
 $('#touch-controls').hidden=true;
 experience.dataset.touring='true';syncOtherWorldButton();
 announce('World of the Dead spirit tour started. Use Pause or move to walk freely.');
}
function pauseTour(byUser=true){userPausedTour=byUser;cursorPausedTour=false;cancelTownEntry();stopEditionScenic();stopAfterlifeAutoTour();if(scoreTourEnabled)concertPlayer.pause();autoTour.pause();tourPlaying=false;cursorHoldUntil=0;pointerIsDown=false;experience.dataset.touring='false';experience.dataset.cursorHold='false';$('#tour-play').setAttribute('aria-pressed','false');if(scoreTourEnabled)$('#tour-play').textContent='Resume tour';else syncOtherWorldButton();}
function canPauseTour(clockState=concertPlayer.clock.state){return tourCanBePaused({scoreTourEnabled,tourPlaying,cursorPausedTour,userPausedTour,clockState});}
$('#tour-play').onclick=()=>{
 if(scenicSession){setScenicSessionPause(!scenicSessionPaused);return;}
 if(scenicStory==='escort'||scenicStory==='opera'){toggleScenicFinale();return;}
 if(districtTour){districtTour.paused=!districtTour.paused;$('#tour-play').setAttribute('aria-pressed',String(!districtTour.paused));$('#tour-play').textContent=districtTour.paused?'Resume tour':'Pause';return;}
 if(world?.exploringUnderworld){
  detachMusicTour();
  if(afterlifeAutoTour)stopAfterlifeAutoTour();else startAfterlifeAutoTour(afterlifeAutoProgress>=.99);
  return;
 }
 if(canPauseTour()){
  heldTravel.clear();manualUntil=0;pauseTour(true);stopTravel();
  announce('Tour paused at the current view.');
 }else if(scoreTourEnabled)startMusicTour();
 else startIndependentLivingTour();
};
$('#tour-speed').onchange=e=>{tourSpeed=Number((e.target as HTMLSelectElement).value);};
let travel={distance:0,velocity:0},desiredDistance=0,inputObserver:Observer|undefined,arrival:(()=>void)|undefined;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storage:Storage|null=null;try{storage=localStorage;}catch{}
const audioPreference=createAudioPreference();
const memorySession=createMemorySession(storage);
let memory=memorySession.current,sound=false,readingMusicConsent=false,studyGameMode=false;
let savedVisit=readVisit(storage),visitSaveAt=0;
const bridgeCaption=document.createElement('p');bridgeCaption.id='afterlife-bridge-caption';bridgeCaption.hidden=true;experience.append(bridgeCaption);
const afterlifeStory=createAfterlifeJourney(storage,{rememberDedication:()=>memorySession.remembers});
let theatreArrivalPending=false;

if(savedVisit){quality=savedVisit.settings.quality;ambient=savedVisit.settings.motion&&!reduced.matches;}
function persistVisit(force=false){
 if(!world||(!force&&performance.now()-visitSaveAt<2000))return;
 if((!exploring&&!world.exploringUnderworld)||readingMode||world.isReleasing||world.skyFlightActive||world.studying||world.followingEscort||afterlifeAutoTour||scoreTourEnabled||tourPlaying||ending||dialog.open)return;
 visitSaveAt=performance.now();
 const places=world.exploringUnderworld?world.underworldPlaces:stops.filter(s=>s.id!=='threshold').map(s=>({id:s.id,position:journeyPose(s.progress).position}));
 const realm=world.exploringUnderworld?'afterlife':'living';
 const nearbyCheckpoint=checkpointForPosition(world.camera.position,places);
 const directPlace=realm==='living'?directPlaceForCheckpoint(experience.dataset.nightPlace,nearbyCheckpoint):undefined;
 const id=directPlace?currentChapter:nearbyCheckpoint;if(!id)return;
 const discovered=[...new Set([...(savedVisit?.discovered||[]),realm+':'+(directPlace??id)])];
 const value={version:1,world:realm,checkpoint:id,...(directPlace?{directPlace}:{}),settings:{quality,motion:ambient,challenges:studyGameMode},discovered};
 saveCurrentVisit(value);
}
let clueQuestion='';
const studyUI=createWorldStudyUI({mount:experience,world:()=>world,open:openStudy,close:closeStudy,show:showDrawer,announce,legacyQuiz:()=>false,returnQuestion:()=>{const id=clueQuestion;closeStudy();if(id)fieldQuestions.open(id);},record:()=>courseRecorder.toggle(),languages:()=>project.languages('fr'),openNotes:subject=>{closeStudy();void siteMenu?.openPanel({view:'read',subject});}});
const project=createProjectController({storage,world:()=>world,visit:visitStudy,show:showDrawer,announce,finish:()=>{dialog.close();closeStudy();finishJourney();},onStart:()=>setStudyGameMode(true)});
function openAfterlifeDiscovery(){const id=underworldStoryId(),story=hostStories[id];if(!story)return;showDrawer(`<h2 id="drawer-title">${story.title}</h2><p>${story.en}</p><p lang="es">${story.es}</p><button id="afterlife-offer-light" class="primary-button">Leave a remembrance light</button><p id="afterlife-light-status" role="status"></p><button id="afterlife-listen" class="primary-button">Read · English / Español</button><p>Fictional setting · <a href="${story.source}" target="_blank" rel="noreferrer">Cultural source</a></p>`);document.getElementById('afterlife-offer-light')!.onclick=()=>{world?.triggerInteraction('candle');document.getElementById('afterlife-light-status')!.textContent='Your remembrance light glows inside the Grand Opera.';};document.getElementById('afterlife-listen')!.onclick=()=>{dialog.close();showHostStory(id);};}
function openAfterlifeMap(){
 showDrawer(`<h2 id="drawer-title">World of the Dead · City &amp; Grand Opera</h2><p class="source-note"><strong>${afterlifeFraming.label}.</strong> ${afterlifeFraming.short}</p><p>${afterlifeFraming.theatre}</p><details><summary>The story in five moments</summary><ol>${afterlifeStoryArc.map(sentence=>`<li>${sentence}</li>`).join('')}</ol></details><div class="project-mission-list">${underworldOrder.map((id,i)=>`<button data-afterlife-map="${id}"${underworldDest===id?' aria-current="step"':''}>${i+1}. ${underworldLabels[id]}<small style="display:block;font-weight:400">${afterlifeStoryFunction(id)}</small></button>`).join('')}</div>`);
 document.querySelectorAll<HTMLButtonElement>('[data-afterlife-map]').forEach(b=>b.onclick=()=>{dialog.close();enterOtherWorld(b.dataset.afterlifeMap as UnderworldDest);});
}
const fieldQuestions=createFieldQuestions({mount:experience,storage,model:project.model,world:()=>world,prepare:()=>{visitControls.close();pauseTour();stopTravel();cancelHostStory();clearTouch();world?.clearInput();},inspect:id=>{openStudy(id);clueQuestion=id;studyUI.showQuestionReturn(true);},show:showDrawer,announce,requirements:()=>project.coverage()});
let courseRecordingURL:string|undefined;
const courseRecorder=createCourseRecorder(()=>world,announce,(blob,name)=>{if(courseRecordingURL)URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=URL.createObjectURL(blob);showDrawer(`<h2 id="drawer-title">Your course recording</h2><video class="language-film" src="${courseRecordingURL}" controls playsinline></video><a class="study-file" href="${courseRecordingURL}" download="${name}">Download my recording</a>`);});
dialog.addEventListener('close',()=>{if(courseRecordingURL){URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=undefined;}});
const backupUI=createJourneyBackupUI({storage,snapshot:()=>({application:'dia-de-muertos',version:1,data:{project:JSON.parse(project.model.export()),found:fieldQuestions.found,evidence:JSON.parse(project.exportTaskEvidence()),afterlife:readAfterlifeProgress(storage),visit:readVisit(storage),story:{version:1,completed:afterlifeStory.completed}}}),show:showDrawer,reload:()=>location.reload()});
for(const [id,label,run] of [['journey-backup','Save & restore',backupUI.open],['project-requirements','Project tasks',project.coverage],['discoveries-button','Discoveries',fieldQuestions.notebook]] as const){const b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=run;document.querySelector('#visit-tools .visit-meta-grid')!.append(b);}
const mapButton=document.createElement('button');mapButton.textContent='Afterlife map';mapButton.onclick=openAfterlifeMap;document.querySelector('#visit-tools .visit-meta-grid')!.append(mapButton);
const readingAcademic=document.createElement('button');
readingAcademic.className='cg-start';readingAcademic.textContent='Academic journey';
readingAcademic.onclick=()=>void startAcademicJourney();reading.querySelector('.cg-hero-actions')!.append(readingAcademic);
const readingBackup=document.createElement('button');readingBackup.className='cg-start';readingBackup.textContent='Save & restore journey';readingBackup.onclick=backupUI.open;reading.querySelector('.cg-hero-actions')!.append(readingBackup);
function setStudyGameMode(value:boolean){
 studyGameMode=value;
 if(!value){fieldQuestions.close(false);fieldQuestions.update(null,true);}
 document.body.classList.toggle('study-game-mode',value);
 world?.setStudyMode(value);
 if(!value){studyUI.hide();if(world?.studying)closeStudy();}
 project.sync();
 hotspotLayoutAt=0;
 saveMode(storage,value?'academic':'journey');siteMenu?.syncMode();
}
function closeStudy(){courseRecorder.stop();clueQuestion='';studyUI.showQuestionReturn(false);if(!world?.studying)return;world.closeStudy();experience.dataset.study='none';studyUI.sync();project.sync();$('#menu-button').focus({preventScroll:true});if(!readingMode&&!dialog.open&&!exploring)inputObserver?.enable();}
function openLegacyStudy(id:string){if(!world||readingMode)return;fieldQuestions.close(false);clueQuestion='';studyUI.showQuestionReturn(false);if(!studyGameMode)setStudyGameMode(true);if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();inputObserver?.disable();world.setPaused(false);if(world.openStudy(id)){experience.dataset.study=id;studyUI.sync();project.sync();$('#study-next').focus({preventScroll:true});announce(`Inspecting ${exhibitById(id)?.name}. Use the page arrows, tap the model, or choose Notes and PDFs for text and sources.`);}}
function openStudy(id:string){
 if(studyGameMode){openLegacyStudy(id);return;}
 const station=classroomRoute.find(item=>item.id===id);
 if(station)void openOptionalClassroomLesson(station);
}
async function visitStudy(id:string){
 if(academicActive)leaveClassroom(false);
 const station=classroomRoute.find(item=>item.id===id);
 const ex=exhibitById(id);if(!ex)return;
 if(!await readyForVisit()){
  if(station)await openOptionalClassroomLesson(station);
  return;
 }
 jumpTo(ex.stop,false,()=>{if(station)void openOptionalClassroomLesson(station);else openStudy(id);},true);
}

const academicProgress=createClassroomProgress(storage);
let academicActive=false,academicPrelude=false,academicStarting=false,academicTarget:{distance:number;deadline:number}|undefined,academicVisit=0,academicCut=0;
let classroomLessons:ReturnType<typeof import('./academics/classroom.lessons').createClassroomLessons>|undefined;
let classroomLessonLoad:Promise<NonNullable<typeof classroomLessons>>|undefined;
let optionalFocus:HTMLElement|null=null;
function classroomReadingPaused(){return !!classroomLessons?.open&&!world?.studying;}
function loadClassroom(){
 return classroomLessonLoad??=import('./academics/classroom.lessons').then(module=>classroomLessons=module.createClassroomLessons())
  .catch(error=>{classroomLessonLoad=undefined;throw error;});
}
function updateAcademicHud(){
 const next=academicProgress.next;
 $('#classroom-progress').hidden=!academicActive||academicPrelude;
 $('#classroom-progress-label').textContent=next?`${academicProgress.completed+1} of ${classroomRoute.length} · ${next.subject}`:'Academic journey complete';
 const meter=$<HTMLProgressElement>('#classroom-progress-meter');
 meter.max=classroomRoute.length;meter.value=academicProgress.completed;
 $('#enter-world-game').textContent=academicProgress.completed>0&&next?'Continue academic tour':'Begin academic tour';
}
function clearClassroomScene(){
 classroomLessons?.close(false);
 if(world?.studying){world.closeStudy();experience.dataset.study='none';}
 world?.setPaused(readingMode);
}
function leaveClassroom(walk=true){
 cancelTownEntry();
 const wasActive=academicActive;
 academicDdeRun=false;
 academicActive=false;academicTarget=undefined;academicVisit++;
 academicPrelude=false;
 window.clearTimeout(academicCut);delete experience.dataset.academicCut;
 delete document.body.dataset.classroom;
 if(cdModal.open)cdModal.close();
 if(ps5Modal.open){ps5OnClosed=undefined;ps5Modal.close();}
 clearClassroomScene();updateAcademicHud();siteMenu?.syncMode();
 if(!world||readingMode){if(walk)$('#site-menu-button').focus({preventScroll:true});return;}
 if(wasActive){stopTravel();if(walk){setExplore(true);$('#explore').focus({preventScroll:true});}}
 else if(!exploring)inputObserver?.enable();
 if(!wasActive&&walk)restoreDrawerFocus(optionalFocus,document);
 optionalFocus=null;
}
$('#leave-classroom').onclick=()=>leaveClassroom();
updateAcademicHud();
async function startAcademicJourney(){
 if(academicStarting||academicActive)return;
 stopScenicSession();
 stopConcertMusic();stopFilmMusic();
 academicStarting=true;
 const request=++academicVisit;
 try{
  await loadClassroom();
  if(request!==academicVisit)return;
  const sceneReady=await readyForVisit();
  if(request!==academicVisit)return;
  if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
  if(worldAvailable&&!readingMode){
   if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore(false);
   if(exploring)setExplore(false);
  }
  setStudyGameMode(false);setGuide(false);stopConcertMusic();stopFilmMusic();pauseTour();stopTravel();inputObserver?.disable();
  presenterOpen=false;renderPresenterPanel();document.body.dataset.classroom='guided';
  academicActive=true;academicPrelude=sceneReady&&academicProgress.completed===0;updateAcademicHud();siteMenu?.syncMode();
  if(academicPrelude)beginTownEntry(()=>{if(academicActive){academicPrelude=false;updateAcademicHud();beginAcademicStation();}});
  else beginAcademicStation(true);
 }catch{announce('The academic material could not load. Select Academic 3D Journey to try again.');}
 finally{academicStarting=false;}
}
function beginAcademicStation(direct=false){
 academicTarget=undefined;clearClassroomScene();updateAcademicHud();
 const station=academicProgress.next;
 if(!station){
  world?.setPaused(true);
  classroomLessons?.summary(classroomRoute.length,{
   restart:()=>{academicProgress.restart();beginAcademicStation(true);},
   leave:()=>leaveClassroom(),
   presentation:()=>{leaveClassroom(false);void siteMenu?.openPanel({view:'guide'});},
  });
  return;
 }
 const stop=stops.find(place=>place.id===station.stop)!;
 const distance=route.distanceAt(stop.progress),sceneReady=worldAvailable&&!readingMode;
 const arrival=classroomArrival(Math.abs(travel.distance-distance),{now:performance.now(),sceneReady,motion:ambient&&!reduced.matches,direct});
 const arrive=()=>{
  delete experience.dataset.academicCut;
  if(sceneReady&&!readingMode)placeAt(stop.progress);
  showAcademicStation(station);
 };
 if(arrival.kind==='now'){arrive();return;}
 if(arrival.kind==='cut'){
  experience.dataset.academicCut='true';
  academicCut=window.setTimeout(()=>{if(academicActive&&academicProgress.next===station)arrive();},220);
  return;
 }
 academicTarget={distance,deadline:arrival.deadline};
 $('#leave-classroom').focus({preventScroll:true});
}
function advanceAcademicTravel(delta:number){
 if(!academicTarget||document.hidden||dialog.open||checkpoint.open||document.body.classList.contains('hub-open'))return;
 const {distance,deadline}=academicTarget;
 if(performance.now()<deadline){
  travel=advanceTravel(travel,distance,delta/1000,2.5,5);
  progress=route.progressAt(travel.distance);world?.setProgress(progress);syncChapter();
  if(Math.abs(travel.distance-distance)>.01)return;
 }
 const station=academicProgress.next!;
 academicTarget=undefined;placeAt(stops.find(stop=>stop.id===station.stop)!.progress);
 showAcademicStation(station);
}
function finishAcademicStation(id:string){
 if(!academicActive||!academicProgress.finish(id))return;
 beginAcademicStation();
}
function showAcademicStation(station:ClassroomStation, raceStatus?:string){
 world?.setPaused(true);
 classroomLessons?.show(station,{
  reporter:station.id==='production'?findVisitCast('visit-cast:sara'):undefined,
  guided:{number:academicProgress.completed+1,total:classroomRoute.length},
  done:()=>finishAcademicStation(station.id),
  leave:()=>leaveClassroom(),
  launchRace:worldAvailable&&!readingMode?()=>{classroomLessons?.close(false);launchAcademicRace();}:undefined,
  launchGame:worldAvailable&&!readingMode?()=>{classroomLessons?.close(false);launchAcademicGame();}:undefined,
  raceStatus,
 });
}
function launchAcademicGame(){
 if(!academicActive)return;
 tvRun.reset(academicDdeDistance);tvDistance=tvRun.distance;tvGameStarted=true;academicDdeRun=true;
 openCdModal($('#leave-classroom'));
}
function launchAcademicRace(){
 if(!academicActive)return;
 openCdModal($('#leave-classroom'));
 const button=cdMount.querySelector<HTMLButtonElement>('#cd-lantern-race');
 if(button)void beginLanternRace(button,true);
 else {cdModal.close();const station=academicProgress.next;if(station)showAcademicStation(station,'The race needs a 3D browser. Continue with the graph.');}
}
async function openOptionalClassroomLesson(station:ClassroomStation){
 if(academicActive||classroomLessons?.open)return;
 optionalFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
 const request=++academicVisit;
 try{await loadClassroom();}catch{announce('The exhibit could not load. Try opening it again.');return;}
 if(request!==academicVisit||academicActive)return;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 document.body.dataset.classroom='optional';
 world?.setPaused(true);
 classroomLessons?.show(station,{
  reporter:station.id==='production'?findVisitCast('visit-cast:sara'):undefined,
  done:()=>leaveClassroom(),
  leave:()=>leaveClassroom(),
  launchGame:()=>{const opener=optionalFocus;leaveClassroom(false);void openPs5Game(opener,true);},
 });
}
reading.addEventListener('click',event=>{const b=event.target instanceof Element?event.target.closest<HTMLElement>('[data-study-visit]'):null;if(b?.dataset.studyVisit)void visitStudy(b.dataset.studyVisit);});
function stopFilmMusic(){$('#film-frame').replaceChildren();$('#film-player').hidden=true;const button=$('#film-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play The Godfather in the background');button.textContent='♪ Film track on YouTube';}
let concertIndex:number|null=null,soundtrackAutoStarted=false,userStoppedSoundtrack=false,scoreTourEnabled=false;
/** Pause is a deliberate visitor choice: realm changes must keep it, not restart the track. */
let playbackIntent:'play'|'pause'='play';
type UnderworldDest='terrace'|'sky-overlook'|'customs'|'spirit-street'|'bakery'|'flower-shop'|'alebrije-gallery'|'cafe'|'lantern-court'|'foyer'|'court'|'waterfalls'|'concert'|'upper-galleries'|'sky-crown';
const underworldOrder:UnderworldDest[]=['terrace','sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','lantern-court','foyer','court','waterfalls','concert','upper-galleries','sky-crown'];
const underworldLabels:Record<UnderworldDest,string>={
 terrace:'Arrival Terrace · Loved One Reception',
 'sky-overlook':'El Mirador · Memory Window',
 customs:'Pabellón de los Recuerdos',
 'spirit-street':'Calle de los Espíritus',
 bakery:'Panadería de los Recuerdos',
 'flower-shop':'Florería del Cempasúchil',
 'alebrije-gallery':'Galería de Alebrijes',
 cafe:'Café del Reencuentro',
 'lantern-court':'Patio de los Faroles · Lantern Court',
 foyer:'Grand Opera · Royal Marble Foyer',
 court:'Grand Opera · Procession Court & Parade',
 waterfalls:'Cascadas de Cempasúchil Overlook',
 concert:'Teatro de los Recuerdos · Parterre',
 'upper-galleries':'Grand Opera · Highest Clerestory Gallery',
 'sky-crown':'Teatro de los Recuerdos · Sky Crown Belvedere',
};
/** Short labels for the checkpoint HUD so the stop number stays readable at classroom distance. */
const underworldShort:Record<UnderworldDest,string>={
 terrace:'Arrival Terrace',
 'sky-overlook':'El Mirador',
 customs:'Welcome Pavilion',
 'spirit-street':'Spirit Street',
 bakery:'Panadería',
 'flower-shop':'Florería',
 'alebrije-gallery':'Alebrijes',
 cafe:'Café',
 'lantern-court':'Lantern Court',
 foyer:'Grand Foyer',
 court:'Procession Court',
 waterfalls:'Waterfalls',
 concert:'Grand Opera',
 'upper-galleries':'Highest Galleries',
 'sky-crown':'Sky Crown',
};
/** Short stop names for the HUD: the stop number stays visible at classroom distance. */
const stopShort:Record<string,string>={threshold:'Town Entrance',street:'Lantern Street',home:'Family Home',musicSalon:'Music Salon',hearthParlor:'Hearth Parlor',family:'Family Room',playroom:'Playroom',westStudy:'West Study',overlook:'Garden Overlook',celebration:'Celebration',plazuela:'Plazuela',everydayStreet:'Everyday Street',plaza:'Procession Plaza',crossing:'Crossing',market:'Lantern Market',artisanCourtyard:'Artisan Courtyard',potteryStudio:'Pottery Studio',alebrijeWorkshop:'Alebrije Workshop',luthierHome:'Luthier Home',workshop:'Workshop',kitchen:'Kitchen',preparation:'Preparation',avenue:'Avenue',cemetery:'Cemetery',tomb:'Guitarist Tomb',tombs:'Tombs',graves:'Graves',garden:'Garden'};
const shortName=(id:string)=>stopShort[id]??stops.find(stop=>stop.id===id)?.name??id;
const resumeVisit=document.createElement('button');
resumeVisit.id='resume-visit';resumeVisit.className='text-link';resumeVisit.disabled=true;
document.querySelector('.intro-actions')!.append(resumeVisit);
document.querySelector('.intro-actions')!.addEventListener('click',event=>{
 const target=event.target as HTMLElement;
 if(target.closest('button'))$('#intro-more-options').removeAttribute('open');
});
function syncResumeVisit(){
 resumeVisit.hidden=!savedVisit;
 resumeVisit.disabled=!savedVisit;
 if(!savedVisit)return;
 const place=savedVisit.directPlace?nightPlaces.find(p=>p.id===savedVisit?.directPlace)?.title:
   savedVisit.world==='afterlife'?underworldShort[savedVisit.checkpoint as UnderworldDest]:shortName(savedVisit.checkpoint);
 resumeVisit.textContent='Continue · '+place;
}
function saveCurrentVisit(raw:unknown){
 const next=normaliseVisit(raw);
 if(!next||JSON.stringify(next)===JSON.stringify(savedVisit)||!writeVisit(storage,next))return;
 savedVisit=next;
 syncResumeVisit();
}
syncResumeVisit();
resumeVisit.onclick=async()=>{if(!savedVisit||!await readyForVisit()||!world)return;const visit=savedVisit;detachMusicTour();pauseTour();stopAllMusic();setStudyGameMode(visit.settings.challenges);quality=visit.settings.quality;ambient=visit.settings.motion&&!reduced.matches;world.setQuality(quality);world.setMotion(ambient);$<HTMLSelectElement>('#dock-quality').value=quality;$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';if(visit.world==='afterlife')enterOtherWorld(visit.checkpoint as UnderworldDest);else if(visit.directPlace){jumpTo(visit.checkpoint,false);void visitNightPlace(visit.directPlace);}else jumpTo(visit.checkpoint,false,()=>setExplore(true));};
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
 panel.innerHTML=`<div class="presenter-head"><span>10E Group Presentation · 7 Members</span><button id="presenter-close" type="button" aria-label="Close presentation notes">×</button></div><div class="presenter-tabs" role="tablist" aria-label="Presentation speakers">${presentationTopics.map(t=>`<button type="button" data-ptopic="${t.id}" aria-selected="${t.id===topic.id}">${t.topic}</button>`).join('')}</div><div class="presenter-speaker-meta"><strong>${topic.speaker}</strong> · <span>${topic.role}</span> · <time>${topic.timing}</time></div><h3 class="presenter-title">${topic.heading}</h3><p class="presenter-lead"><strong>Focus:</strong> ${topic.leadQuestion}</p><blockquote class="presenter-script">${topic.spokenScript}</blockquote><ul class="presenter-points">${topic.talkingPoints.map(pt=>`<li>${pt}</li>`).join('')}</ul><div class="presenter-qa"><span class="presenter-qa-label">Q&amp;A Check:</span>${topic.qaPrompt.map((q,i)=>`<details${i===0?' open':''}><summary>${q.question}</summary><p>${q.answer}</p></details>`).join('')}</div><div class="presenter-actions"><button type="button" id="presenter-overlook" class="quiet-button">Visit Grand Opera Auditorium 🎭</button></div>`;
}
$('#present-button').onclick=()=>{presenterOpen=!presenterOpen;if(presenterOpen)presenterTopicId='';renderPresenterPanel();};
$('#presenter-panel').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.id==='presenter-close'){presenterOpen=false;renderPresenterPanel();}
 else if(b.dataset.ptopic){presenterTopicId=b.dataset.ptopic;renderPresenterPanel();}
 else if(b.id==='presenter-overlook'){if(!world)return;enterOtherWorld('concert');}
});
$('#escort-auto-tour').onclick=()=>{if(scenicSession){setScenicSessionPause(!scenicSessionPaused);return;}const details=document.querySelector<HTMLDetailsElement>('.escort-options');if(details)details.open=false;if(afterlifeAutoTour)stopAfterlifeAutoTour();else startAfterlifeAutoTour(afterlifeAutoProgress>=1);};
$('#escort-follow').onclick=()=>{world?.followEscort();announce('Following your remembered loved one and lantern into the Grand Opera Auditorium.');};
$('#escort-tracker').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-uw-jump]');if(b?.dataset.uwJump)enterOtherWorld(b.dataset.uwJump as UnderworldDest);});
$('#interact-chip').onclick=()=>{
 if(world?.exploringUnderworld){openAfterlifeDiscovery();return;}
 const act=contextAction();if(!act||!world)return;
 if(act.livingNeighbor){const neighbor=act.livingNeighbor;showDrawer(heading('A neighborhood conversation',`<p class="detail-lead">A moment together</p><p>You: ${neighbor.question}</p><p>Neighbor: ${neighbor.answer}</p><p class="source-note">An imagined conversation with a neighbor in the living town.</p>`));return;}
 if(act.kind==='ps5'){openCdModal($('#interact-chip'));return;}
 world.triggerInteraction(act.kind);
 cityAudio.playInteractionChime(act.kind);
 const toast=$('#lantern-message');toast.textContent=act.message;toast.hidden=false;
 window.setTimeout(()=>{toast.hidden=true;},2400);
 announce(act.message);
};
$('#escort-replay').onclick=()=>{world?.replayEscort();world?.followEscort();announce('Replaying the loved one lantern walk into the Grand Opera Auditorium.');};
let wasSkyFlight=false;
function syncSkyFlight(){
 const active=!!world?.skyFlightActive,controls=$('#sky-flight-controls');
 if(active!==wasSkyFlight){const restoreFocus=!active&&controls.contains(document.activeElement);wasSkyFlight=active;controls.hidden=!active;hotspotLayoutAt=0;if(!active&&world?.exploringUnderworld){$('#touch-controls').hidden=false;if(restoreFocus)$('#dock-more').focus({preventScroll:true});announce('Flight ended. You are back where you started.');}}
 if(active&&world){const paused=world.skyFlightPaused,button=$<HTMLButtonElement>('#sky-flight-pause'),label=paused?'Resume':'Pause',status=paused?'Opera skyline · paused':'Opera skyline';if(button.textContent!==label){button.textContent=label;button.setAttribute('aria-label',label+' Opera skyline');}if(button.getAttribute('aria-pressed')!==String(paused))button.setAttribute('aria-pressed',String(paused));if($('#sky-flight-status').textContent!==status)$('#sky-flight-status').textContent=status;}
}
$('#sky-flight-start').onclick=()=>{if(!world)return;clearTouch();const message=$('#sky-flight-message');if(!world.startSkyFlight()){message.textContent='Turn Motion on in More controls to take the flight.';message.hidden=false;message.scrollIntoView({block:'nearest'});announce(message.textContent);return;}message.hidden=true;visitControls.close();$('#touch-controls').hidden=true;const details=document.querySelector<HTMLDetailsElement>('.escort-options');if(details)details.open=false;syncSkyFlight();$('#sky-flight-pause').focus({preventScroll:true});announce('Opera skyline. Stay for the view or return to walking.');};
$('#sky-flight-pause').onclick=()=>{if(!world?.skyFlightActive)return;world.pauseSkyFlight(!world.skyFlightPaused);syncSkyFlight();};
$('#sky-flight-end').onclick=()=>{world?.stopSkyFlight();syncSkyFlight();$('#dock-more').focus({preventScroll:true});};

let lastEscortDead:boolean|null=null,lastEscortMsg='',lastUwDest='',lastInteractHidden:boolean|null=null,lastInteractText='';
function syncEscortTracker(){
 const bar=$('#escort-tracker');
 const inDead=!!world?.exploringUnderworld&&!ending;
 if(lastEscortDead!==inDead){lastEscortDead=inDead;bar.hidden=!inDead;hotspotLayoutAt=0;}
 if(!inDead||!world)return;
 const st=world.escortStatus();
 const name=(memory?.dedication?.trim()||'Your loved one');
 const stageMsg=st.arrived?`🎭 Watching the performance with ${name}`:st.stage==='promenade'?`🏮 Walking toward Plaza de los Ancestros`:`🏮 Welcomed at Arrival Terrace`;
 if(lastEscortMsg!==stageMsg){lastEscortMsg=stageMsg;$('#escort-status-text').textContent=stageMsg;}
 if(lastUwDest!==underworldDest){lastUwDest=underworldDest;bar.querySelectorAll<HTMLButtonElement>('[data-uw-jump]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.uwJump===underworldDest)));}
}
function underworldStoryId(){return underworldDest;}
type RoomAction={npcId?:string;livingNeighbor?:{id:string;question:string;answer:string};label:string;kind:'candle'|'hearth'|'wheel'|'music'|'shop'|'ps5';message:string};
function contextAction(altarReach?:boolean):RoomAction|null{
 if(!playroomTvPanel.hidden||readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world?.studying||world?.skyFlightActive)return null;
 if(world?.exploringUnderworld){
  if(underworldDest==='concert')return {label:'🎸 Ring Concert Bell',kind:'music',message:'Marigold concert glow shimmers across the Grand Opera Auditorium.'};
  return {label:'🕯️ Light Spirit Lamp',kind:'candle',message:'Your remembrance lamp brightens across the World of the Dead.'};
 }
 if(exploring&&world){const neighbor=world.nearbyLivingNeighbor();if(neighbor)return {livingNeighbor:neighbor,label:'Talk to a neighbor',kind:'shop',message:neighbor.answer};}
 if((!exploring&&currentChapter==='playroom')||(exploring&&world?.canReachPlayroom()))return {label:'🎮 Play DDE 6 on PS5',kind:'ps5',message:'Launching PS5 Sunset Drive mini-game.'};
 if(currentChapter==='home'&&!(altarReach??altarInReach()))return null;
 if(['home','preparation','kitchen','cemetery','tomb','tombs','garden'].includes(currentChapter))return {label:'🕯️ Light Altar Candle',kind:'candle',message:'The warm altar candlelight flares gently in response to your presence.'};
 if(['hearth-parlor','family','overlook'].includes(currentChapter))return {label:'🔥 Warm Hearth Glow',kind:'hearth',message:'Embers brighten across the family hearth.'};
 if(currentChapter==='workshop')return {label:'🏺 Spin Potter’s Wheel',kind:'wheel',message:'Beeswax & kiln light gleam warmly inside the craft studio.'};
 if(['music-salon','celebration','plaza','artisan-courtyard'].includes(currentChapter))return {label:'🎸 Strum Serenata',kind:'music',message:'Warm courtyard strings echo across the doorway.'};
 return null;
}
let contextActionAt=0;
function altarInReach(){
 const bread=world?.hotspots.find(h=>h.id==='bread');
 return !!world&&worldAvailable&&!!bread&&!world.exploringUnderworld&&!readingMode&&!ending&&!dialog.open&&!checkpoint.open&&!world.studying&&
  world.camera.position.distanceToSquared(bread.position)<25&&world.hasInteractionSight(bread.position);
}
$('#altar-objects').onclick=()=>{if(altarInReach())openDetail('bread');};
$('#playroom-cd-chip').onclick=()=>{if(contextAction()?.kind==='ps5')openCdModal();};
function syncContextAction(){
 const now=performance.now();if(now-contextActionAt<150)return;contextActionAt=now;
 const altar=$<HTMLButtonElement>('#altar-objects'),showAltar=altarInReach();
 const chip=$<HTMLButtonElement>('#interact-chip'),cdChip=$<HTMLButtonElement>('#playroom-cd-chip'),act=contextAction(showAltar);
 const hide=!act||!worldAvailable;
 const showCd=!hide&&act?.kind==='ps5';
 if(cdChip.hidden===showCd){cdChip.hidden=!showCd;hotspotLayoutAt=0;}
 if(altar.hidden===showAltar){altar.hidden=!showAltar;hotspotLayoutAt=0;}
 if(lastInteractHidden!==hide){lastInteractHidden=hide;chip.hidden=hide;hotspotLayoutAt=0;}
 if(!hide&&act&&lastInteractText!==act.label){lastInteractText=act.label;chip.textContent=act.label;}
}
const livingDistrictJumps:[string,string][]=[['street','Entrance'],['home','Family Home'],['plazuela','Plazuela'],['plaza','Plaza'],['market','Market'],['artisan-courtyard','Artisans'],['cemetery','Cemetery'],['garden','Garden']];
const afterlifeDistrictJumps:[UnderworldDest,string][]=[['terrace','Terrace'],['sky-overlook','El Mirador'],['spirit-street','Spirit St'],['lantern-court','Lantern Court'],['foyer','Grand Foyer'],['court','Court'],['waterfalls','Waterfalls'],['concert','Grand Opera'],['sky-crown','Sky Crown']];
let lastJumpBarSignature='';
function syncDistrictJumpBar(){
 const bar=document.getElementById('district-jump-bar'),btn=document.getElementById('district-jump-toggle');
 if(!bar||!btn)return;
 const inDead=!!world?.exploringUnderworld;
 const hiddenByState=!worldAvailable||ending||readingMode;
 btn.hidden=hiddenByState;
 if(hiddenByState){bar.hidden=true;return;}
 const activeId=inDead?underworldDest:currentChapter;
 const sig=`${inDead?'dead':'living'}:${activeId}`;
 if(sig===lastJumpBarSignature)return;
 lastJumpBarSignature=sig;
 if(inDead){
  bar.innerHTML=afterlifeDistrictJumps.map(([id,label])=>`<button type="button" data-jump-dead="${id}"${id===underworldDest?' aria-current="step"':''}>${label}</button>`).join('');
 }else{
  bar.innerHTML=livingDistrictJumps.map(([id,label])=>`<button type="button" data-jump-living="${id}"${id===currentChapter?' aria-current="step"':''}>${label}</button>`).join('');
 }
}
document.addEventListener('click',e=>{
 const target=e.target instanceof Element?e.target.closest<HTMLButtonElement>('#district-jump-bar button'):null;
 if(!target)return;
 if(target.dataset.jumpDead)enterOtherWorld(target.dataset.jumpDead as UnderworldDest);
 else if(target.dataset.jumpLiving)jumpTo(target.dataset.jumpLiving,false,undefined,true);
});
function syncCheckpointHud(){
 const hud=$('#checkpoint-hud'),label=$('#cp-label'),prev=$<HTMLButtonElement>('#cp-prev'),next=$<HTMLButtonElement>('#cp-next');
 const tray=document.getElementById('dock-expand-tray');
 syncDistrictJumpBar();
 if(!worldAvailable||ending||readingMode){hud.hidden=true;return;}
 const district=districtTour&&edition[districtTour.realm];
 if(district){
  hud.hidden=false;label.textContent=district.name;label.title=district.name;
  prev.disabled=true;next.disabled=true;
  return;
 }
 if(world?.exploringUnderworld){
  hud.hidden=false;
  const idx=Math.max(0,underworldOrder.indexOf(underworldDest));
  if(tray)tray.style.setProperty('--dock-progress',`${Math.round(((idx+1)/underworldOrder.length)*100)}%`);
  label.textContent=`${idx+1}/${underworldOrder.length} · ${underworldShort[underworldDest]}`;label.title=`${idx+1} of ${underworldOrder.length} · ${underworldLabels[underworldDest]}`;
  prev.disabled=false;prev.setAttribute('aria-label',idx===0?'Return to Living World':'Previous Other World checkpoint');
  next.disabled=idx>=underworldOrder.length-1;next.setAttribute('aria-label','Next Other World checkpoint');
  return;
 }
 if(currentChapter==='threshold'&&!tourPlaying&&!exploring){
  hud.hidden=true;
  if(tray)tray.style.setProperty('--dock-progress','0%');
  return;
 }
 hud.hidden=false;
 const idx=Math.max(0,stops.findIndex(s=>s.id===currentChapter));
 if(tray)tray.style.setProperty('--dock-progress',`${Math.round(((idx+1)/stops.length)*100)}%`);
 const stop=stops[idx]??stops[0];
 label.textContent=`${idx+1}/${stops.length} · ${shortName(stop.id)}`;label.title=`${idx+1} of ${stops.length} · ${stop.name}`;
 prev.disabled=idx<=0;prev.setAttribute('aria-label','Previous checkpoint');
 next.disabled=false;next.setAttribute('aria-label',stop.id==='garden'?'Cross into the World of the Dead':'Next checkpoint');
}
let walkedPlaceAt=0,walkedPlaceSignature='';
function updateWalkedPlace(){if(districtTour||townEntry)return;const now=performance.now();if(now-walkedPlaceAt<100)return;walkedPlaceAt=now;if(!world||world.studying||fieldQuestions.active||dialog.open)return;if(world.exploringUnderworld){if(!document.body.classList.contains('underworld-exploring')){document.body.classList.add('underworld-exploring');$('#touch-controls').hidden=afterlifeAutoTour;$('#exit-underworld').hidden=false;inputObserver?.disable();renderFooterStops('afterlife');syncOtherWorldButton();syncWorldSoundtrack(true);}if(!afterlifeAutoTour&&!districtTour){const nearest=world.underworldPlaces.map(p=>({p,d:Math.hypot(world!.camera.position.x-p.position[0],(world!.camera.position.y-p.position[1])*2.2,world!.camera.position.z-p.position[2])})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<6.5&&!scoreTourEnabled)underworldDest=nearest.p.id as UnderworldDest;}const signature='afterlife:'+underworldDest;if(signature!==walkedPlaceSignature){walkedPlaceSignature=signature;$('#hear-host').hidden=false;$('#hear-host').textContent='Read about this place';$('#place-name').textContent=underworldShort[underworldDest];$('#chapter-title').textContent=underworldLabels[underworldDest];$('#chapter-description').textContent=hostStories[underworldStoryId()]?.en||'';syncFooterStopHighlight(underworldDest,true);syncCheckpointHud();}}else if(exploring||document.body.classList.contains('underworld-exploring')){if(document.body.classList.contains('underworld-exploring')){document.body.classList.remove('underworld-exploring');$('#exit-underworld').hidden=true;renderFooterStops('living');setExplore(true);syncOtherWorldButton();syncWorldSoundtrack(false);}let best='',distance=6;for(const stop of stops){const p=journeyPose(stop.progress).position,d=Math.hypot(world.camera.position.x-p[0],world.camera.position.y-p[1],world.camera.position.z-p[2]);if(d<distance){distance=d;best=stop.id;}}const leftDirect=!!best&&!!experience.dataset.nightPlace&&!directPlaceForCheckpoint(experience.dataset.nightPlace,best);if(leftDirect)delete experience.dataset.nightPlace;if(best&&(best!==currentChapter||leftDirect)){currentChapter=best;if(leftDirect)$('#place-name').textContent=stops.find(p=>p.id===best)!.name;$('#chapter-title').textContent=stops.find(p=>p.id===best)!.name;$('#chapter-description').textContent=hostStories[best]?.en||'';$('#hear-host').hidden=!hostStories[best];$('#hear-host').textContent='Read about this place';syncCheckpointHud();}}}
function syncOtherWorldButton(){
 const inDead=!!world?.exploringUnderworld&&!ending;
 const tour=$('#tour-play'),escortTour=$<HTMLButtonElement>('#escort-auto-tour');
 if(!scoreTourEnabled){
  const finale=scenicStory==='escort'||scenicStory==='opera';
  const running=scenicSession?!scenicSessionPaused:finale?!scenicFinalePaused:inDead?afterlifeAutoTour:tourPlaying;
  const afterlifeLabel=afterlifeAutoProgress>.02&&afterlifeAutoProgress<.99?'Continue tour':'Afterlife tour';
  const livingLabel=currentChapter==='threshold'?'Tour':'Continue tour';
  tour.textContent=running?'Pause':scenicSession||finale?'Resume':inDead?afterlifeLabel:livingLabel;
  tour.setAttribute('aria-pressed',String(running));
  tour.setAttribute('aria-label',running?'Pause the guided tour':inDead?'Start the World of the Dead tour':'Continue the town tour from here');
 }
 if(scenicSession)syncScenicSessionControls();
 escortTour.textContent=scenicSession?(scenicSessionPaused?'Resume Tour':'Pause Tour'):afterlifeAutoTour?'⏸ Pause Tour':'▶ World of the Dead Tour';
 escortTour.setAttribute('aria-pressed',String(scenicSession?!scenicSessionPaused:afterlifeAutoTour));
 const btn=$('#other-world-button');
 btn.setAttribute('aria-pressed',String(inDead));btn.textContent=inDead?'← Living':'✨ Afterlife';
 btn.setAttribute('aria-label',inDead?'Return to the Living World':'Cross to the World of the Dead');
}
function enterOtherWorld(focus:UnderworldDest='terrace',preservePose=false,_keepStory=false){
 fieldQuestions.close(false);
 if(!world)return;
 const arrivedFromCrossing=ending&&focus==='terrace'&&!(typeof theatreArrivalPending!=='undefined'&&theatreArrivalPending);
 if(typeof scenicStory!=='undefined'&&scenicStory!=='crossing'&&scenicStory!=='escort')clearScenicStory();
 if(typeof scenicStory!=='undefined'&&scenicStory==='crossing'&&arrivedFromCrossing)scenicStory='city';
 detachMusicTour();

 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(exploring)setExplore(false);
 pauseTour();cancelHostStory();stopTravel();heldTravel.clear();manualUntil=0;
 if(ending){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;}
 if(progress<.215)placeAt(.91);
 world.setLanternName(memory?.dedication||'Nuestra Familia');
 underworldDest=focus;
 const spiritStops=typeof typedSpiritStops!=='undefined'?typedSpiritStops:typedAfterlifeStops;
 const spiritRoute=typeof afterlifeSpiritRoute!=='undefined'?afterlifeSpiritRoute:afterlifeRoute;
 const targetStop=spiritStops.find(s=>(s.checkpointId??s.id)===focus)??typedAfterlifeStops.find(s=>s.id===focus);
 if(targetStop){afterlifeAutoProgress=targetStop.progress;if(typeof afterlifeAutoTour!=='undefined'){afterlifeAutoPaused=false;afterlifePausedCam=null;}afterlifeTravel={distance:spiritRoute.distanceAt(afterlifeAutoProgress),velocity:0};afterlifeDesiredDistance=afterlifeTravel.distance;}
 if(preservePose)world.adoptAfterlifeInPlace();else world.visitUnderworldPlace(focus);
 scenicSoundtrack.setRealm(true);syncScenicSessionControls();syncWorldSoundtrack(true);
 document.body.classList.add('underworld-exploring');
 hotspotLayoutAt=0;
 $('#farewell').hidden=true;
 $('#explore').hidden=true;
 $('#exit-underworld').textContent='← Living World';
 $('#exit-underworld').hidden=false;$('#touch-controls').hidden=false;$('#finish-journey').hidden=true;
 renderFooterStops('afterlife');
 syncFooterStopHighlight(focus,true);
 $<HTMLButtonElement>('#previous').disabled=false;$('#next').toggleAttribute('disabled',focus===underworldOrder[underworldOrder.length-1]);
 $('#previous').setAttribute('aria-label',focus==='terrace'?'Return to the Living World':'Previous Afterlife place');
 $('#next').setAttribute('aria-label','Next Afterlife place');
 syncOtherWorldButton();syncConcertUI();syncCheckpointHud();syncEscortTracker();
 $('#place-name').textContent=underworldShort[focus];
 $('#chapter-title').textContent=underworldLabels[focus];$('#chapter-description').textContent=hostStories[underworldStoryId()]?.en||'';walkedPlaceSignature='afterlife:'+focus;
 $('#hear-host').hidden=false;$('#hear-host').textContent='Read about this place';
 if(presenterOpen){presenterTopicId='';renderPresenterPanel();}
 if(!preservePose)persistVisitCheckpoint(focus,'afterlife');
 if(arrivedFromCrossing&&typeof startAfterlifeAutoTour==='function')startAfterlifeAutoTour(true);
 else announce(`World of the Dead: ${underworldLabels[focus]}. Walk with WASD or arrows and drag to look.`);
}
function syncConcertUI(){
 document.body.classList.toggle('concert-bar-open',concertIndex!==null);
}
function enterLivingTownConcert(){
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(world?.exploringUnderworld){world.cancelFinale();world.exploreUnderworld(false);document.body.classList.remove('underworld-exploring');renderFooterStops('living');$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncCheckpointHud();}
 if(ending)exitEnding();
 if(world)jumpTo('plaza',false,undefined,true);
 syncWorldSoundtrack(false);syncConcertUI();
}
function enterWorldOfDeadConcert(){
 enterOtherWorld('concert');
 syncConcertUI();
}
function syncWorldSoundtrack(afterlife=!!world?.exploringUnderworld){
 if(scenicSession||(typeof scenicStory!=='undefined'&&scenicStory)||!audioPreference.enabled||scoreTourEnabled||userStoppedSoundtrack||sound||!$('#film-player').hidden)return;
 const index=afterlife?1:0;
 if(concertIndex!==index){
  playConcertMusic(index,true,true);
 }
}
function autoStartEntrySoundtrack(){
 if(scenicSession||academicStarting||academicActive||!audioPreference.enabled)return;
 if(soundtrackAutoStarted||userStoppedSoundtrack||sound||!$('#film-player').hidden||concertIndex!==null||playbackIntent==='pause')return;
 soundtrackAutoStarted=true;
 syncWorldSoundtrack();
}
$('#concert-next').onclick=()=>{playConcertMusic(concertIndex===0?1:0);};
$('#concert-player-close').onclick=stopAllMusic;
$('#concert-player-toggle').onclick=()=>{const player=$('#concert-player'),min=player.classList.toggle('minimized'),btn=$('#concert-player-toggle');btn.textContent=min?'▴':'▾';btn.setAttribute('aria-expanded',String(!min));btn.setAttribute('aria-label',min?'Expand player':'Minimize player');hotspotLayoutAt=0;};
const scoreStatus=document.createElement('p');scoreStatus.id='score-status';scoreStatus.setAttribute('role','status');scoreStatus.textContent='Song 1 → Song 2 · choose Tour to follow the music.';
const scoreControls=document.createElement('div');scoreControls.className='score-controls';scoreControls.innerHTML='<button id="score-play" type="button">Play soundtrack</button><button id="score-restart" type="button">Restart song & tour</button><button id="score-free" type="button">Explore freely</button>';
$('#concert-player').append(scoreStatus,scoreControls);
const musicTour=createMusicTour(stops.map(p=>({id:p.id,distance:route.distanceAt(p.progress)})),route.length);
let scorePhase='',scoreCompleted=false,scoreAppliedKey='';
let pendingResumeDistance:number|null=null;
const soundtrackLibrary=createLocalMediaLibrary();
const localSoundtrackUI=createLocalSoundtrackUI({library:soundtrackLibrary,show:showDrawer});
const localMediaButton=document.createElement('button');localMediaButton.textContent='Soundtrack files';localMediaButton.onclick=()=>{void localSoundtrackUI.open();};scoreControls.append(localMediaButton);const soundcheck=document.createElement('a');soundcheck.href='/music.html';soundcheck.textContent='Test music';soundcheck.className='text-link';scoreControls.append(soundcheck);
const concertPlayer=createConcertPlayer({library:soundtrackLibrary,energy:value=>world?.setMusicEnergy(value),mount:$('#concert-frame'),next:index=>scoreTourEnabled?(index===0?1:null):(world?.exploringUnderworld?1:0),track:index=>{concertIndex=index;$('#concert-player-title').textContent=(index===0?'Quiéreme mucho':'La Bruja');$<HTMLAnchorElement>('#concert-youtube-link').href=concertSongs[index].url;$('#concert-music').textContent='♫ Stop Song '+(index+1);},clock:clock=>{const playing=clock.state===1;syncSoundtrackTransport(clock.state);if(scoreTourEnabled){tourPlaying=playing;experience.dataset.touring=String(playing);const canPause=canPauseTour(clock.state);$('#tour-play').textContent=canPause?'Pause':'Resume tour';$('#tour-play').setAttribute('aria-pressed',String(canPause));$('#tour-play').setAttribute('aria-label',canPause?'Pause the guided tour':'Resume the guided tour');}},status:message=>{scoreStatus.textContent=message;},ended:()=>{scoreCompleted=true;tourPlaying=false;scoreTourEnabled=false;world?.releaseScore();if(world?.exploringUnderworld){world.adoptAfterlifeInPlace();$('#touch-controls').hidden=false;}$('#tour-play').textContent='Replay tour';scoreStatus.textContent='Both songs complete. Keep exploring or replay the music tour.';}});
const crossingAudioPause=createCrossingAudioPause(concertPlayer);
function syncSoundtrackTransport(clockState:number){
 const canPause=soundtrackCanPause({playbackIntent,clockState,cursorPausedTour});
 const label=canPause?'Pause':clockState===-1&&playbackIntent!=='pause'?'Retry':'Play';
 for(const id of ['#concert-quick-play','#score-play']){
  const button=$<HTMLButtonElement>(id);
  button.textContent=id==='#score-play'?label+' soundtrack':label;
  button.setAttribute('aria-label',label+' soundtrack');button.setAttribute('aria-pressed',String(canPause));
 }
}
function toggleSoundtrackPlayback(){
 const shouldPause=soundtrackCanPause({playbackIntent,clockState:concertPlayer.clock.state,cursorPausedTour});
 clearPointerHold();cursorHoldUntil=0;cursorPausedTour=false;userPausedTour=shouldPause;playbackIntent=shouldPause?'pause':'play';
 if(shouldPause)concertPlayer.pause();
 else{requestAudioPlayback();resumeSoundtrackIfAllowed();}
 syncSoundtrackTransport(concertPlayer.clock.state);
}
$('#score-play').onclick=toggleSoundtrackPlayback;$('#concert-quick-play').onclick=toggleSoundtrackPlayback;
$('#score-restart').onclick=()=>startMusicTour(true);
$('#score-free').onclick=()=>{const crossing=scorePhase==='crossing';detachMusicTour();if(crossing){world?.cancelFinale();world?.visitUnderworldPlace('terrace');syncWorldSoundtrack(true);}if(!world?.exploringUnderworld)setExplore(true);else{document.body.classList.add('underworld-exploring');$('#touch-controls').hidden=false;}resumeSoundtrackIfAllowed();};
function startIndependentLivingTour(restart=false){
 if(!world)return;
 const resumeProgress=restart?0:nearestTourProgress();
 if(ending)exitEnding();if(readingMode)toggleRead(false,false);
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(exploring)setExplore(false);
 detachMusicTour();world.cancelFinale();world.setMode('guided');world.setPaused(false);
 placeAt(resumeProgress);setGuide(false);autoTour.start();scenicClock=0;tourPlaying=true;
 heldTravel.clear();manualUntil=0;cursorHoldUntil=0;pointerIsDown=false;userPausedTour=false;
 inputObserver?.disable();experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';
 announce('Town tour started. Use Pause to stop at the current view.');
}
function startMusicTour(restart=false){
 if(!world)return;
 stopAfterlifeAutoTour();
 if(world.exploringUnderworld&&!restart&&!scoreTourEnabled){startAfterlifeAutoTour(restart);return;}
 if(!audioPreference.enabled||concertIndex===null){startIndependentLivingTour(restart);return;}
 userPausedTour=false;cursorPausedTour=false;cursorHoldUntil=0;pointerIsDown=false;playbackIntent='play';
 const resumeProgress=restart||scoreCompleted?0:nearestTourProgress(),rejoining=exploring&&!restart,restarting=!scoreTourEnabled||restart||scoreCompleted;
 if(ending)exitEnding();if(readingMode)toggleRead(false,false);
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(exploring)setExplore(false);setGuide(false);presenterOpen=false;renderPresenterPanel();world.setPaused(false);
 if(restarting){
  if(rejoining&&!reduced.matches)$('#world').style.opacity='0';
  scorePhase='';scoreAppliedKey='';scoreCompleted=false;world.releaseScore();world.cancelFinale();world.setMode('guided');
  document.body.classList.remove('underworld-exploring');$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;
  placeAt(resumeProgress);playConcertMusic(0,true);pendingResumeDistance=route.distanceAt(resumeProgress);
  if(rejoining&&!reduced.matches)gsap.to($('#world'),{opacity:1,duration:.35,ease:'power2.out',overwrite:true});
 }else if(pendingResumeDistance===null&&!world.exploringUnderworld){
  pendingResumeDistance=route.distanceAt(resumeProgress);
 }
 scoreTourEnabled=true;tourPlaying=true;$('#tour-speed').parentElement!.hidden=true;autoTour.pause();heldTravel.clear();manualUntil=0;
 inputObserver?.disable();experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';if(!restarting)resumeSoundtrackIfAllowed();
}
/** Rejoin the authored route near the visitor, respecting upstairs/downstairs separation. */
function nearestTourProgress(){
 if(!world||!exploring)return progress;
 const eye=world.camera.position;let closest=progress,best=Infinity;
 for(let i=0;i<=2000;i++){
  const u=i/2000,p=journeyPose(u).position;
  const cost=(p[0]-eye.x)**2+(p[1]-eye.y)**2*9+(p[2]-eye.z)**2+Math.abs(u-progress)*.01;
  if(cost<best){best=cost;closest=u;}
 }
 return closest;
}
function detachMusicTour(){pendingResumeDistance=null;cursorPausedTour=false;userPausedTour=false;bridgeCaption.hidden=true;if(scorePhase==='crossing')$('#skip-finale').hidden=true;scoreTourEnabled=false;$('#tour-speed').parentElement!.hidden=false;scorePhase='';tourPlaying=false;world?.releaseScore(concertIndex!==null);autoTour.pause();experience.dataset.touring='false';$('#tour-play').textContent='Tour';}
function advanceMusicTour(now:number){
 if(!world)return;const clock=concertPlayer.clock;
 if(concertIndex!==null&&clock.duration>0)world.setScoreTime(playbackTime(clock,now));
 if(world.studying||!scoreTourEnabled||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||readingMode||document.hidden){if(typeof lastCursorHold!=='undefined'&&lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}return;}
 if(![0,1,2].includes(clock.state)||clock.duration<=0)return;
 const cursorActive=typeof pointerIsDown!=='undefined'&&(pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen);
 if(typeof lastCursorHold!=='undefined'){const holdStr=cursorActive?'true':'false';if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}}
 if(cursorActive){if(clock.state===1){cursorPausedTour=true;concertPlayer.pause();}return;}
 if(typeof cursorPausedTour!=='undefined'&&cursorPausedTour&&!userPausedTour&&clock.state!==1){cursorPausedTour=false;resumeSoundtrackIfAllowed();return;}
 if(pendingResumeDistance!==null){const distance=pendingResumeDistance;pendingResumeDistance=null;concertPlayer.seek(musicTour.timeAtDistance(distance,clock.duration));return;}
 const t=playbackTime(clock,now),key=clock.index+':'+t.toFixed(3)+':'+clock.state;
 if(clock.state!==1&&scoreAppliedKey===key)return;scoreAppliedKey=key;
 const frame=musicTour.frame({...clock,time:t});world.setScoreTime(t);
 if(frame.phase==='waiting')return;
 if(frame.phase!=='living'){
  finishGuidedLivingTour();
  return;
 }
 bridgeCaption.hidden=true;
 if(scorePhase!=='living'){
  world.releaseScore();
  world.cancelFinale();
  world.setMode('guided');
  document.body.classList.remove('underworld-exploring');
  $('#exit-underworld').hidden=true;
  $('#touch-controls').hidden=true;
 }
 progress=route.progressAt(frame.distance!);
 travel={distance:frame.distance!,velocity:0};
 world.setProgress(progress);
 syncChapter();
 scorePhase='living';
}
function stopConcertMusic(){detachMusicTour();concertPlayer.stop();$('#concert-frame').replaceChildren();const player=$('#concert-player');player.hidden=true;player.classList.add('minimized');const btn=$('#concert-player-toggle');btn.textContent='▴';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','Expand player');concertIndex=null;const button=$('#concert-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play local soundtrack (Track 1 → Track 2)');button.textContent='♪ Soundtrack';const status=content.querySelector('#concert-status');if(status)status.textContent='Soundtrack stopped. Your soundtrack files are kept.';syncConcertUI();musicLibrary.sync();hotspotLayoutAt=0;}
function playConcertMusic(startIndex=0,minimized?:boolean,automatic=false){
 if(automatic&&!audioPreference.enabled)return;
 scenicSoundtrack.stop();
 if(!automatic){requestAudioPlayback();playbackIntent='play';}
 userStoppedSoundtrack=false;
 if(sound){sound=false;void cityAudio.setEnabled(false);}
 stopFilmMusic();
 musicLibrary.stopExternal();
 const player=$('#concert-player');
 const keepMinimized=minimized??(concertIndex===null?true:player.classList.contains('minimized'));
 concertIndex=startIndex;
 concertPlayer.play(startIndex);
 if(automatic&&playbackIntent==='pause')concertPlayer.pause();
 updateSoundButtons();
 player.classList.toggle('minimized',keepMinimized);
 const toggleBtn=$('#concert-player-toggle');
 toggleBtn.textContent=keepMinimized?'▴':'▾';
 toggleBtn.setAttribute('aria-expanded',String(!keepMinimized));
 toggleBtn.setAttribute('aria-label',keepMinimized?'Expand player':'Minimize player');
 player.hidden=false;

 const button=$('#concert-music');
 button.setAttribute('aria-pressed','true');
 button.setAttribute('aria-label','Stop soundtrack');
 button.textContent=startIndex===0?'♫ Stop Track 1':'♫ Stop Track 2';
 const status=content.querySelector('#concert-status');
 if(status)status.textContent=startIndex===0?`Quiéreme mucho · Living World. Tour follows both songs; free exploration keeps this world’s song.`:`La Bruja · World of the Dead.`;
 visitControls.close();
 syncConcertUI();
 musicLibrary.sync();
 hotspotLayoutAt=0;
}
$('#concert-music').setAttribute('aria-pressed','false');$('#concert-music').setAttribute('aria-label','Play local Song 1 followed by Song 2');
$('#concert-music').onclick=()=>{if(concertIndex!==null){stopAllMusic();return;}playConcertMusic(0);};
$('#film-music').setAttribute('aria-pressed','false');$('#film-music').setAttribute('aria-label','Play The Godfather in the background');
$('#film-music').onclick=()=>{if(!$('#film-player').hidden){stopAllMusic();return;}scenicSoundtrack.stop();stopConcertMusic();if(sound){sound=false;void cityAudio.setEnabled(false);}musicLibrary.stopExternal();requestAudioPlayback();const frame=document.createElement('iframe');frame.title='The Godfather background soundtrack';frame.src='https://www.youtube.com/embed/AJgE_dLWsuQ?autoplay=1&loop=1&playlist=AJgE_dLWsuQ&rel=0&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin);frame.allow='autoplay; encrypted-media';frame.tabIndex=-1;frame.referrerPolicy='strict-origin-when-cross-origin';$('#film-frame').replaceChildren(frame);$('#film-player').hidden=false;$('#film-music').setAttribute('aria-pressed','true');$('#film-music').setAttribute('aria-label','Stop The Godfather background music');$('#film-music').textContent='♫ Stop Godfather';visitControls.close();};
const cityAudio=createCityAudio({onState:(state:string)=>{$('#world').dataset.music=state;if(state==='unavailable'){sound=false;audioPreference.disable();updateSoundButtons();musicLibrary.sync();announce('The music could not load. You can continue the full journey.');}}});
let manualTrackSelected=false;
function recommendedTrackForWorld(){
 if(world?.exploringUnderworld)return 'lantern-overture';
 if(currentChapter==='market'||currentChapter==='crossing'||currentChapter==='plaza')return 'marigold';
 if(currentChapter==='celebration'||currentChapter==='plazuela')return 'courtyard';
 if(['home','family','playroom','overlook','cemetery','tomb','tombs','graves','garden'].includes(currentChapter))return 'candlelight';
 return 'courtyard';
}
const musicLibrary=createMusicLibrary({content,show:showDrawer,play:id=>{manualTrackSelected=true;readingMusicConsent=readingMode;stopFilmMusic();stopConcertMusic();cityAudio.selectTrack(id);if(!sound)enableCityMusic();else refreshCityAudio();},stop:stopAllMusic,selected:()=>cityAudio.selected,playing:()=>sound,volume:()=>cityAudio.volume,setVolume:value=>cityAudio.setVolume(value),playConcert:idx=>playConcertMusic(idx),stopConcert:stopAllMusic,externalStarted:()=>{scenicSoundtrack.stop();requestAudioPlayback();},concertActive:()=>concertIndex!==null,concertIndex:()=>concertIndex,visitConcert:place=>{if(place==='afterlife')enterWorldOfDeadConcert();else if(place==='plaza')enterLivingTownConcert();else{dialog.close();if(readingMode)toggleRead(false,false);jumpTo(place,true,undefined,true);}}});
$('#sound-library').onclick=()=>musicLibrary.open();
$('#reading-music').onclick=()=>musicLibrary.open();
function updateSoundButtons(){const entryMusic=$('#entry-music');entryMusic.setAttribute('aria-pressed',String(audioPreference.enabled));entryMusic.title=audioPreference.enabled?'Turn music off':'Play soundtrack';entryMusic.setAttribute('aria-label',entryMusic.title);entryMusic.innerHTML=entrySpeaker(audioPreference.enabled);for(const id of ['music-button','sound-toggle']){const button=document.querySelector<HTMLButtonElement>('#'+id);if(button){button.setAttribute('aria-pressed',String(audioPreference.enabled));button.setAttribute('aria-label',audioPreference.enabled?'Turn music off':'Turn music on');if(id==='sound-toggle')button.lastElementChild!.textContent=audioPreference.enabled?'On':'Off';}}}
let lastCityAudioAt=0,awaitingTourSoundView=false,tourSoundViewRevision=0;
function refreshCityAudio(force=false){const now=performance.now();if(!force&&now-lastCityAudioAt<(sound?120:400))return;lastCityAudioAt=now;const listening=(dialog.open&&!!content.querySelector('#music-library'))||(readingMode&&readingMusicConsent);if(listening){audioPosition[0]=-19.5;audioPosition[1]=1.75;audioPosition[2]=-31.2;}else if(world){const p=world.camera.position;audioPosition[0]=p.x;audioPosition[1]=p.y;audioPosition[2]=p.z;}else{const p=journeyPose(progress).position;audioPosition[0]=p[0];audioPosition[1]=p[1];audioPosition[2]=p[2];}if(sound&&!manualTrackSelected&&concertIndex===null&&!listening)cityAudio.selectTrack(recommendedTrackForWorld());cityAudio.update({position:audioPosition,paused:awaitingTourSoundView||(scenicCanPlayMusic()&&(scenicStory==='opera'||(scenicStory==='living'&&currentChapter==='preparation')))||(readingMode&&!readingMusicConsent)||(dialog.open&&!content.querySelector('#music-library'))||checkpoint.open||ps5Modal.open||cdModal.open||document.hidden,ducked:false,quiet:!listening&&!world?.exploringUnderworld&&(ending||['cemetery','tomb','tombs','graves','garden'].includes(currentChapter))});}
const hostUI=createHostStoryUI({mount:experience,prepare:()=>{stopTravel();checkpointDelay?.kill();seenCheckpoints.add(currentChapter);},closed:()=>{document.body.classList.remove('host-story-open');hotspotLayoutAt=0;($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}});
function cancelHostStory(){hostUI.cancel();document.body.classList.remove('host-story-open');hotspotLayoutAt=0;}
function showHostStory(id:string){if(scoreTourEnabled)pauseTour();if(checkpoint.open)checkpoint.close();hostUI.show(id);document.body.classList.add('host-story-open');hotspotLayoutAt=0;}
const guideTour=createGuideTour({show:(id:string)=>showHostStory(id)});
function setGuide(value:boolean){guideTour.setEnabled(value);world?.setGuide(value);checkpointDelay?.kill();$('#guide-button').setAttribute('aria-pressed',String(value));announce(value?'Guide enabled. Stories begin when you arrive at a place.':'Guide turned off.');if(!value)cancelHostStory();}
$('#guide-button').onclick=()=>setGuide(!guideTour.enabled);
$('#enter-guided').onclick=async event=>{
 const ready=readyForVisit();
 stopScenicSession();stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();
 awaitingTourSoundView=false;tourSoundViewRevision++;sound=false;cityAudio.silenceScenicCue();void cityAudio.setEnabled(false);
 scenicSession=true;
 if(event.isTrusted&&!userStoppedSoundtrack){requestAudioPlayback();scenicSoundtrack.start();}
 if(!await ready){stopScenicSession();return;}
 if(academicActive)leaveClassroom(false);
 setStudyGameMode(false);presenterOpen=false;renderPresenterPanel();clearScenicStory();
 beginTownEntry(()=>{if(edition.id==='original')scenicStory='living';startIndependentLivingTour();});
};
$('#enter-world-game').onclick=event=>{
 const soundView=startTourSoundOnChoice(event);
 void startAcademicJourney().finally(()=>releaseTourSoundAfterPaint(soundView));
};
$('#entry-reading').onclick=()=>toggleRead(true);
$('#enter-presentation').onclick=()=>{if(academicActive)leaveClassroom(false);void siteMenu?.openPanel({view:'guide'});};
$('#intro-theatre').onclick=async()=>{if(!await readyForVisit())return;setStudyGameMode(false);autoStartEntrySoundtrack();theatreCrossingPending=true;finishJourney();};
$('#intro-other-world').onclick=async()=>{if(!await readyForVisit())return;setStudyGameMode(false);autoStartEntrySoundtrack();theatreCrossingPending=false;finishJourney();};
$('#other-world-button').onclick=()=>{if(!world)return;theatreCrossingPending=false;if(world.exploringUnderworld&&!ending)returnToLivingWorld();else finishJourney();};
$<HTMLSelectElement>('#dock-track').onchange=e=>{const val=(e.target as HTMLSelectElement).value;if(val==='auto'){manualTrackSelected=false;if(sound){cityAudio.selectTrack(recommendedTrackForWorld());refreshCityAudio();}}else{manualTrackSelected=true;stopFilmMusic();stopConcertMusic();cityAudio.selectTrack(val);if(!sound)enableCityMusic();else refreshCityAudio();}};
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
 playroom:{title:'Small joys,\nshared.',description:'Upstairs, two children play DDE 6 Sunset Drive on the PS5 while the family gathers below. Play the 3D racing game or explore the room.',action:'🎮 Play DDE 6 on PS5'},
 overlook:{title:'A home full\nof life.',description:'A private bedroom and a shared study sit beside the children’s playroom. Explore the upstairs rooms, then return along the same staircase.',action:'Explore the bedroom & lounge'},
 celebration:{title:'Stay a little.\nCelebrate together.',description:'Follow the warm lights into a courtyard filled with food, dancing, and company. A gathering imagined for our neighborhood.',action:'Explore the courtyard'},
 plazuela:{title:'The life\nof the square.',description:'Under the covered shops, bread is shared and flowers are gathered. Neighbors meet by the fountain while a family prepares its courtyard for the evening.',action:'Explore the square'},
 'everyday-street':{title:'A place\ncalled home.',description:'Neighbors prepare flowers beside a bicycle repair porch. Everyday work and family homes share this street with the celebration. Stop beside the bench and look into the porch.',action:'Walk along the street'},
 crossing:{title:'Follow the marigolds.',description:'Across the water, another part of the neighborhood glows with lanterns. This imagined crossing follows the flower-lined paths of our journey.',action:'Explore the crossing'},
 market:{title:'An evening of color.',description:'Flowers, bread, handmade objects, and conversation fill this imagined market. Look up: warm windows and roof terraces carry the neighborhood into the night.',action:'Enter the full remembrance store'},
 'artisan-courtyard':{title:'Barrio de los Artesanos.',description:'East of Lantern Market opens an artisans’ courtyard with a Talavera fountain, playing children, a serenata trio, and three open craft workshops.',action:'Explore the courtyard'},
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
 checkpointDelay?.kill();
 if(hostUI.open||guideTour.enabled||tourPlaying)return;
 const stop=stops.find(s=>s.id===currentChapter);
 if(!stop||stop.id==='threshold'||seenCheckpoints.has(stop.id)||Math.abs(route.distanceAt(stop.progress)-travel.distance)>1.2)return;
 // Automatic blocking checkpoint popups disabled so guided/manual travel flows uninterrupted.
}
function syncChapter(force=false){
 const chapter=chapterAt(progress);if(chapter.id===currentChapter&&!force)return;currentChapter=chapter.id;
 cancelHostStory();$('#hear-host').hidden=!hostStories[chapter.id];$('#hear-host').innerHTML='Read about this place '+icon('book');
 const copy=captions[chapter.id]??captions.cemetery;hotspotLayoutAt=0;experience.dataset.chapter=chapter.id;$('#chapter-title').textContent=copy.title;$('#chapter-description').textContent=copy.description;const chapterAction=chapter.id==='cemetery'?'Open Project Cinema':copy.action;$('#chapter-action').textContent=chapterAction??'';$('#chapter-action').hidden=!chapterAction;$('#place-name').textContent=chapter.name;
 $('.world-header .wordmark').tabIndex=chapter.id==='threshold'?-1:0;
 $('#previous').toggleAttribute('disabled',chapter.id==='threshold');$('#next').setAttribute('aria-label',chapter.id==='garden'?'Cross to the World of the Dead':'Next place');$('#explore').hidden=chapter.id==='threshold'||!!world?.exploringUnderworld;$('#finish-journey').hidden=chapter.id!=='garden'||ending||!!world?.exploringUnderworld;
 document.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{if(b.dataset.stop===chapter.id){b.setAttribute('aria-current','step');const strip=b.parentElement;if(strip&&strip.scrollWidth>strip.clientWidth){strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;}}else b.removeAttribute('aria-current');});
 syncConcertUI();syncOtherWorldButton();syncCheckpointHud();syncEscortTracker();syncContextAction();
 if(presenterOpen&&!presenterTopicId)renderPresenterPanel();
 if(ambient&&!reduced.matches)gsap.fromTo('.chapter-caption',{opacity:.25,y:12},{opacity:1,y:0,duration:.55,ease:'power3.out',overwrite:true});
}
async function visitNightPlace(id:string){
 const district=edition.living?.id===id?edition.living:null;
 const place=district?{title:district.name,description:district.description}:nightPlaces.find(p=>p.id===id);if(!place)return;
 if(threeDisabled||worldFailed){announce('Evening interiors need 3D. The complete reading view is available.');return;}
 if(!world&&!await prepareWorld())return;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();
 if(readingMode)toggleRead(false,false);
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore(false);
 pauseTour();cancelHostStory();
 if(id==='project-cinema'&&currentChapter!=='cemetery')jumpTo('cemetery',false);
 else if(id==='tomb'&&currentChapter!=='tomb')jumpTo('tomb',false);
 else if(progress<.215)jumpTo('street',false);
 setExplore(true);
 if(!world?.visitPlace(id)){setExplore(false);syncChapter(true);announce('This place could not be opened. You are back on the town route. Choose another place or explore from here.');return;}experience.dataset.nightPlace=id;$('#place-name').textContent=place.title;
 $('#explore').hidden=false;syncOtherWorldButton();syncCheckpointHud();syncEscortTracker();syncWorldSoundtrack(false);
 $('#chapter-title').textContent=place.title;$('#chapter-description').textContent=place.description;
 $('#chapter-action').hidden=true;$('#hear-host').hidden=true;if(!district)persistVisit(true);announce(place.title+'. '+place.description);
}
async function visitEditionAfterlife(){
 const district=edition.afterlife;
 if(!district||!await readyForVisit()||!world)return;
 enterOtherWorld(district.checkpoint as UnderworldDest);
 world.visitUnderworldPlace(district.id);
 $('#place-name').textContent=district.name;
 $('#chapter-title').textContent=district.name;
 $('#chapter-description').textContent=district.description;
 $('#hear-host').hidden=true;
 announce(district.name+'. '+district.description);
}
$('#entry-edition-living')?.addEventListener('click',()=>{if(edition.living)void visitNightPlace(edition.living.id);});
$('#entry-edition-afterlife')?.addEventListener('click',()=>void visitEditionAfterlife());
function setExplore(value:boolean){
 if(value)stopScenicSession();
 if(value&&scenicStory)clearScenicStory();
 if(value){detachMusicTour();if(concertIndex!==null&&!userStoppedSoundtrack)resumeSoundtrackIfAllowed();}
 if(!value&&experience.dataset.nightPlace){delete experience.dataset.nightPlace;if(savedVisit?.directPlace)persistVisitCheckpoint(currentChapter,'living');syncChapter(true);}
 hotspotLayoutAt=0;clearTouch();pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(value&&progress<.215)jumpTo('street',false);stopTravel();exploring=value;experience.dataset.mode=value?'explore':'guided';world?.setMode(value?'explore':'guided');if(value)inputObserver?.disable();else if(!readingMode)inputObserver?.enable();
 $('#explore').innerHTML=`${icon(value?'arrow':'compass')}<span>${value?'Done':'Explore'}</span>`;$('#movement-hint').textContent=value?'WASD to walk · Shift to hurry · drag to look · Esc to return':'Scroll to keep walking';$('#touch-controls').hidden=!value;document.body.classList.toggle('exploring',value);if(value)announce('Walking mode. Use WASD or arrow keys to walk, drag to look, and Escape to return. Touch walking buttons are available on small screens.');
 syncCheckpointHud();
}
let railSpan=Math.max(32000,route.length*TRAVEL.pixelsPerMeter);
function scrollWindowTo(y:number){programmaticScrollUntil=performance.now()+180;window.scrollTo(0,y);}
function scrollForDistance(distance:number){return distance/route.length*Math.max(0,railSpan-innerHeight);}
function stopTravel(){
 cancelDirectVisit();gsap.killTweensOf(window);arrival=undefined;desiredDistance=travel.distance;travel.velocity=0;
 if(!readingMode){scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;ScrollTrigger.update();}
}
function placeAt(value:number){
 progress=value;travel={distance:route.distanceAt(value),velocity:0};desiredDistance=narrative.distance=travel.distance;scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);world?.setProgress(value);syncChapter(true);ScrollTrigger.update();scheduleCheckpoint();
 const td=travel.distance.toFixed(2);if(lastTravelDist!==td){lastTravelDist=td;$('#world').dataset.travelDistance=td;}if(lastTravelSpd!=='0.00'){lastTravelSpd='0.00';$('#world').dataset.travelSpeed='0.00';}
}
let lastCursorHold='',lastTravelDist='',lastTravelSpd='';
let lastTourScrollAt=0,castHoldUntil=0;
function advanceJourney(_time:number,deltaMS:number){
 if(scenicSessionPaused||!world||world.skyFlightActive||document.hidden||lanternRaceOwnsPause||document.body.classList.contains('hub-open')){if(townEntry)townEntry.lastTick=undefined;return;}
 if(townEntry){if(!dialog.open&&!readingMode)advanceTownEntry(deltaMS);else townEntry.lastTick=undefined;return;}
 if(districtTour){if(!dialog.open&&!checkpoint.open&&!readingMode&&!world.studying)advanceEditionScenic(deltaMS);return;}
 if(academicActive){advanceAcademicTravel(deltaMS);return;}
 if(scenicStory==='escort'||scenicStory==='opera'){advanceScenicFinale(deltaMS);return;}
 const now=performance.now();
 if(tourPlaying&&!world.exploringUnderworld&&now<castHoldUntil){travel.velocity=0;return;}
 if(afterlifeAutoTour){
  if(!world.exploringUnderworld||world.studying||ending||readingMode||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||document.hidden){
   if(lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}
   return;
  }
  const cursorActive=pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen;
  const holdStr=cursorActive?'true':'false';
  if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}
  spiritClock+=Math.min(deltaMS,50);
  const step=activeAfterlifePlayback().update({distance:afterlifeTravel.distance,now:spiritClock,storyOpen:hostUI.open,cursorActive});
  if(step.closeStory)cancelHostStory();
  if(step.done&&scenicStory==='city'){stopAfterlifeAutoTour();startScenicEscort();return;}
  if(step.done){
   stopAfterlifeAutoTour();
   if(!edition.afterlife){
    world.visitUnderworldPlace('sky-crown');
    underworldDest='sky-crown';
    afterlifePausedCam=null;
    syncFooterStopHighlight(underworldDest,true);
    syncCheckpointHud();
   }
   beginEditionScenic('afterlife',()=>{syncOtherWorldButton();announce('World of the Dead spirit tour complete. Use WASD or arrows to walk freely.');});
   return;
  }
  if(step.hold){
   if(step.snap!==undefined){
    afterlifeTravel={distance:step.snap,velocity:0};
    afterlifeDesiredDistance=step.snap;
    afterlifeAutoProgress=afterlifeSpiritRoute.progressAt(step.snap);
    world.setAfterlifeSpiritPose(afterlifeAutoProgress);
   }else{afterlifeTravel.velocity=0;afterlifeDesiredDistance=afterlifeTravel.distance;}
  }else{
   afterlifeDesiredDistance=step.target!;
   const cy=world.camera.position.y,cz=world.camera.position.z;
   const altBlend=Math.max(0,Math.min(1,(cy-87)/7)),horizonBlend=Math.max(0,Math.min(1,(-cz-175)/30));
   const aerialSteps=Math.round(2+2*Math.max(altBlend,horizonBlend));
   if(scenicStory==='city'&&(!ambient||reduced.matches))afterlifeTravel={distance:afterlifeDesiredDistance,velocity:0};
   else for(let s=0;s<aerialSteps;s++)afterlifeTravel=advanceTravel(afterlifeTravel,afterlifeDesiredDistance,deltaMS/1000,tourSpeed,3);
   if(Math.abs(afterlifeTravel.velocity)>.01&&hostUI.open)cancelHostStory();
   afterlifeAutoProgress=afterlifeSpiritRoute.progressAt(afterlifeTravel.distance);
   world.setAfterlifeSpiritPose(afterlifeAutoProgress);
  }
  const ch=afterlifeSpiritChapterAt(afterlifeAutoProgress);
  const chapter=(ch.checkpointId??ch.id) as UnderworldDest;
  if(chapter!==underworldDest){
   underworldDest=chapter;
   walkedPlaceSignature='afterlife:'+chapter;
   $('#place-name').textContent=underworldShort[chapter];
   $('#chapter-title').textContent=underworldLabels[chapter];
   $('#chapter-description').textContent=hostStories[underworldStoryId()]?.en||'';
   $('#hear-host').hidden=false;$('#hear-host').textContent='Read about this place';
   $<HTMLButtonElement>('#previous').disabled=false;$('#next').toggleAttribute('disabled',chapter===underworldOrder[underworldOrder.length-1]);
   syncFooterStopHighlight(chapter,true);
   syncCheckpointHud();syncEscortTracker();
  }
  return;
 }
 advanceMusicTour(now);if(scoreTourEnabled)return;
 const stop=stops.find(s=>s.id===currentChapter);
 guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:!!world.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||cdModal.open||ps5Modal.open||document.hidden,now});
 if(world.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||document.hidden){if(lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}return;}
 if(tourPlaying){
   const cursorActive=pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen;
   const holdStr=cursorActive?'true':'false';
   if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}
   scenicClock+=Math.min(deltaMS,50);
   const step=autoTour.update({distance:travel.distance,now:scenicClock,storyOpen:hostUI.open,cursorActive});
   if(step.closeStory)cancelHostStory();
   if(step.done){
    autoTour.pause();tourPlaying=false;
    beginEditionScenic('living',()=>{
     placeAt(1);if(scenicStory==='living')scenicStory='crossing';theatreCrossingPending=false;beginCrossing();
    });
    return;
   }
   if(step.hold){
    if(step.snap!==undefined){
     placeAt(route.progressAt(step.snap));
     if(scenicStory==='living'){
      const story=originalStoryLines[currentChapter];
      if(story){$('#chapter-title').textContent=story[0];$('#chapter-description').textContent=story[1];}
      scenicDwellAt=scenicClock;
     }
    }else if(travel.velocity)stopTravel();
    if(scenicStory==='living'&&currentChapter==='home'&&scenicDwellAt>=0&&ambient&&!reduced.matches&&!cursorActive){
     const amount=Math.min(1,Math.max(0,(scenicClock-scenicDwellAt-700)/1400));
     world.setScenicPhoto(amount*amount*(3-2*amount));
    }
    if(scenicStory==='living'&&currentChapter==='preparation'&&scenicDwellAt>=0&&!cursorActive&&scenicCanPlayMusic()){
     const beat=Math.floor((scenicClock-scenicDwellAt)/(SCENIC_BEAT_SECONDS*1000));
     cityAudio.playScenicCue('house',beat);
    }
    return;
   }
   if(scenicDwellAt>=0){scenicDwellAt=-1;cityAudio.silenceScenicCue();world.setScenicPhoto();}
   desiredDistance=step.target!;
   if(scenicStory==='living'&&(!ambient||reduced.matches)){placeAt(route.progressAt(desiredDistance));return;}
 }else if(heldTravel.size){desiredDistance=Math.max(0,Math.min(route.length,travel.distance+(heldTravel.has('ArrowUp')||heldTravel.has('PageUp')?-6:6)));}
 else if(manualUntil&&now>manualUntil){manualUntil=0;stopTravel();return;}
 const previous=travel.distance;travel=(heldTravel.size||manualUntil?advanceManualTravel(travel,desiredDistance,deltaMS/1000,tourSpeed,true):advanceTravel(travel,desiredDistance,deltaMS/1000,tourSpeed));
 if(Math.abs(travel.distance-previous)>.000001){if(hostUI.open)cancelHostStory();progress=route.progressAt(travel.distance);if(progress>.04)autoStartEntrySoundtrack();if(tourPlaying||heldTravel.size){if(now-lastTourScrollAt>=150){lastTourScrollAt=now;scrollWindowTo(scrollForDistance(travel.distance));}timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;}world.setProgress(progress);syncChapter();scheduleCheckpoint();const td=travel.distance.toFixed(2),ts=Math.abs(travel.velocity).toFixed(2);if(lastTravelDist!==td){lastTravelDist=td;$('#world').dataset.travelDistance=td;}if(lastTravelSpd!==ts){lastTravelSpd=ts;$('#world').dataset.travelSpeed=ts;}}
 if(arrival&&Math.abs(travel.distance-desiredDistance)<.002&&Math.abs(travel.velocity)<.02){const complete=arrival;arrival=undefined;complete();}
}
function jumpTo(id:string,animate=true,onComplete?:()=>void,direct=false){
 if(!world||experience.getAttribute('aria-busy')==='true'){announce('The town is still preparing. You can open the reading view while you wait.');return;}
 if(scenicStory)clearScenicStory();
 const wasScoreTour=scoreTourEnabled,resumeScoreTour=scoreTourEnabled&&(tourPlaying||cursorPausedTour)&&!userPausedTour;
 pauseTour(!resumeScoreTour);heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore();
 const stop=stops.find(s=>s.id===id)??stops[1];if(exploring)setExplore(false);stopTravel();
 const finishJump=()=>{
  if(wasScoreTour){
   pendingResumeDistance=route.distanceAt(stop.progress);
   if(resumeScoreTour){scoreTourEnabled=true;tourPlaying=true;experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';resumeSoundtrackIfAllowed();}
  }
  onComplete?.();
 };
 if(direct&&!reduced.matches){document.body.classList.add('checkpoint-transition');$('#world').style.opacity='0';directVisitTimer=window.setTimeout(()=>{directVisitTimer=undefined;placeAt(stop.progress);$('#world').style.opacity='1';document.body.classList.remove('checkpoint-transition');finishJump();},180);return;}
 if(animate&&!reduced.matches){arrival=finishJump;desiredDistance=route.distanceAt(stop.progress);narrative.distance=desiredDistance;scrollWindowTo(scrollForDistance(desiredDistance));timeline?.progress(desiredDistance/route.length,true);ScrollTrigger.update();}
 else{placeAt(stop.progress);finishJump();}
}
function toggleRead(value:boolean,focus=true){
 if(readingMode===value)return;
 if(value)stopScenicSession();
 readingMusicConsent=false;
 musicLibrary.stopExternal();
 visitControls.close();
 if(value){
  worldEntryRequest++;
  persistVisit(true);
  stopFilmMusic();stopConcertMusic();pauseTour();
  heldTravel.clear();manualUntil=0;
  cancelHostStory();
  if(ending)exitEnding();
  if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();
  stopTravel();clearTouch();world?.setPaused(true);
  readingMode=true;
  inputObserver?.disable();timeline?.scrollTrigger?.disable(false);
  reading.hidden=false;experience.hidden=true;rail.hidden=true;
  document.body.classList.add('reading-mode');
  const menu=document.getElementById('site-menu-button');
  if(menu)reading.querySelector('.cg-header')!.append(menu);
  history.replaceState(null,'','#read');scrollWindowTo(0);
  readingMotion.enter();
  if(focus)$('#reading-title').focus();
 }else{
  readingMotion.leave();stopFilmMusic();stopConcertMusic();
  reading.hidden=true;rail.hidden=false;experience.hidden=false;
  document.body.classList.remove('reading-mode');
  const menu=document.getElementById('site-menu-button');
  if(menu)visitControls.attachNavElement(menu);
  history.replaceState(null,'',location.pathname);
  readingMode=false;
  scrollWindowTo(scrollForDistance(travel.distance));
  timeline?.scrollTrigger?.enable(false,false);timeline?.scrollTrigger?.refresh();
  world?.setPaused(dialog.open||checkpoint.open);
  if(!exploring&&!world?.exploringUnderworld&&!world?.studying&&!dialog.open&&!checkpoint.open)inputObserver?.enable();
  syncCheckpointHud();
  if(focus)$('#menu-button').focus({preventScroll:true});
 }
 $('#world-error').hidden=true;
 refreshCityAudio();
}
let closeProjectCinema:(()=>void)|undefined;
function showDrawer(html:string){
 closeProjectCinema?.();closeProjectCinema=undefined;
 if(scoreTourEnabled)pauseTour();
 fieldQuestions.close(false);
 visitControls.close();
 if(readingMode)worldEntryRequest++;
 heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();
 if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();clearTouch();if(!dialog.open)returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;stopTravel();content.innerHTML=html;dialog.classList.toggle('visit-cast-drawer',!!content.querySelector('.visit-cast-chat'));if(worldFailed||threeDisabled)disableWorldDestinations(content,'3D is unavailable for this visit. The reading view is available.');world?.setPaused(true);if(!dialog.open)dialog.showModal();document.body.classList.add('details-open');refreshCityAudio();
 if(ambient&&!reduced.matches)gsap.fromTo(dialog,{x:32,opacity:.4},{x:0,opacity:1,duration:.3,ease:'power3.out',clearProps:'transform,opacity'});
}
const heading=(title:string,body:string)=>`<h2 id="drawer-title">${title}</h2>${body}`;
async function visitProjectCinema(){
 await visitNightPlace('project-cinema');
 if(experience.dataset.nightPlace==='project-cinema')openDetail('language-theatre');
}
function openDetail(id:string){
 const cast=findVisitCast(id);
 if(cast){
  if(scenicSession)setScenicSessionPause(true);else pauseTour();
  const next=cast.id==='mokhles'?'<button type="button" class="cast-next" data-open-detail="invitation-brochure">Open invitation brochure</button>':cast.id==='hazem'?'<button class="cast-next" data-open-detail="playroom-console">Play on the TV</button>':cast.id==='sara'?'<button class="cast-next" data-open-detail="language-theatre">Open cinema</button>':'';
  const initials=cast.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('');
  showDrawer(`<section class="visit-cast-chat">
   <header class="cast-chat-header"><span class="cast-monogram" aria-hidden="true">${initials}</span><div><p class="cast-chat-kicker">In conversation</p><h2 id="drawer-title">${cast.name}</h2><p class="cast-chat-role">${cast.role}</p></div></header>
   <div class="cast-message-list" aria-label="Conversation with ${cast.name}">${cast.lines.map(line=>`<p>${line}</p>`).join('')}</div>
   ${next?`<footer class="cast-chat-action"><span>Explore with ${cast.name.split(' ')[0]}</span>${next}</footer>`:''}
  </section>`);
  return;
 }
 if(id==='invitation-brochure'){
  showDrawer(heading('Invitation brochure',`<div class="visit-brochure"><p>Read both sides here without leaving the tour.</p><iframe class="visit-brochure-pdf" src="/project/brochure.pdf#view=FitH" title="Invitation brochure PDF" loading="lazy"></iframe><div class="visit-brochure-pages"><figure><img src="/academics/pamphlet-page-1.jpg" loading="lazy" alt="Invitation brochure, outside spread"><figcaption>Outside spread</figcaption></figure><figure><img src="/academics/pamphlet-page-2.jpg" loading="lazy" alt="Invitation brochure, inside spread"><figcaption>Inside spread</figcaption></figure></div><a class="cast-next" href="/project/brochure.pdf" download>Download PDF</a></div>`));return;
 }
 if(id==='playroom-console'){openCdModal();return;}
 if(id==='ps5-game'){openPs5Game();return;}
 if(id==='enter-other-world'){enterOtherWorld('terrace');return;}
 if(id.startsWith('night-')){void visitNightPlace(id.slice(6));return;}
 if(id.startsWith('host-')){showHostStory(id.slice(5));return;}
 if(id==='language-theatre'){
  showDrawer(heading('Cinema de la Memoria',projectCinemaHTML()));
  closeProjectCinema=bindProjectCinema(content,video=>{
   world?.setLanguageScreenVideo(video);
   world?.setInteractionBlocked(video!==null);
   world?.setPaused(video===null);
  });
  return;
 }
 if(id==='tomb-4-altars'){showDrawer(heading('Tomb 4 & matching side altars',`<p class="detail-lead">Cemetery lane shrines</p><p>Flanking Tomb 4 sit two matching masonry side altars draped in golden marigolds, brass candle holders, pan de muerto, sugar skulls, copal smoke, and framed portraits. Families gather here beside the graves through the night.</p><p class="source-note">Walk along either side of Tomb 4 or step straight north into Panteón del Cantor.</p>`));return;}
 if(id==='about'){showDrawer(heading('What is Día de Muertos?',`<p class="detail-lead">A welcome for the people we carry with us.</p><p>Día de Muertos, the Day of the Dead, is a living Mexican celebration of remembrance. In many communities, loved ones who have died are welcomed home through offerings, family gatherings, and visits to graves.</p><p>November 1 and 2 are especially important, though local calendars and customs differ. The celebration brings together Indigenous traditions and Catholic feast days; it continues to change through community and family life.</p><h3>Why all the color?</h3><p>Marigolds can mark a fragrant path home. Candlelight offers guidance. Favorite foods and portraits make remembrance personal. Calaveras, or skulls, bring craft, humor, and affection into a subject that also holds real grief.</p><h3>And the parade?</h3><p>Music, dance, and large contemporary parades are public expressions of the season. The heart of the tradition also lives in quiet homes, family stories, and local observances. This imagined neighborhood makes space for both.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read UNESCO's cultural account ${icon('arrow')}</a>`));return;}
 if(id==='concert'){showDrawer(heading('Concert 1 · Living Town Plaza & Parade',`<p class="detail-lead">Plaza de Santa Cecilia</p><p>A live singer, band, folkloric dancers, and the marigold parade celebrate together at the heart of town.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-concert-play="0">Play Track 1</button><button class="quiet-button" data-complete-checkpoint="true">Cross to Concert 2 →</button><button class="text-link" data-concert-stop="true">Stop</button></div><p id="concert-status" role="status">${concertIndex===0?`Playing Track 1 (${concertSongs[0].id}).`:'Press Play Track 1 or cross into the World of the Dead for Concert 2.'}</p><p class="source-note"><a href="${concertSongs[0].url}" target="_blank" rel="noreferrer">Open Track 1 ↗</a> · <a href="${concertSongs[1].url}" target="_blank" rel="noreferrer">Open Track 2 ↗</a></p><button class="text-link" data-open-detail="events">Community board ${icon('arrow')}</button>`));return;}
 if(id==='concert-market'){showDrawer(heading('Serenata del Farol',`<p class="detail-lead">Lantern Market Court</p><p>A mariachi trio and dancing neighbors fill the lantern market under paper banners.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-local-track="marigold">Play Marigold Path</button><button class="text-link" data-open-music="true">Listening Room</button></div>`));return;}
 if(id==='concert-plazuela'){showDrawer(heading('Serenata en la Plazuela',`<p class="detail-lead">Plazuela de las Flores</p><p>Violin, guitar, and voice echo softly beside the colonnade fountain while a couple waltzes.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-local-track="courtyard">Play Courtyard Waltz</button><button class="text-link" data-open-music="true">Listening Room</button></div>`));return;}
 if(id==='concert-afterlife'){showDrawer(heading('Concert 2 · Plaza de los Ancestros',`<p class="detail-lead">World of the Dead</p><p>The Afterlife singer, full Calavera mariachi band, and marigold parade celebrate beneath fireworks and soaring alebrijes.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary-button" data-concert-play="1">Play Track 2</button><button class="quiet-button" data-visit-living-concert="true">← Return to Concert 1</button><button class="text-link" data-open-music="true">Listening Room</button></div>`));return;}
 if(id==='marigold-waterfalls'){showDrawer(heading('Cascadas de Cempasúchil',`<p class="detail-lead">Afterlife Skyline</p><p>Luminous marigold streams cascade down stepped stone terraces surrounding Plaza de los Ancestros.</p>`));return;}
 if(id==='afterlife-alebrije'){showDrawer(heading('Gran Alebrije Guardián',`<p class="detail-lead">Spirit Guide</p><p>A giant winged Oaxacan-inspired alebrije soars in sweeping arcs above the plaza concert.</p>`));return;}
 if(id==='family-shoemaker'){showDrawer(heading('Zapatería familiar',`<p class="detail-lead">A family shoe workshop</p><p>Shoemaker: Welcome! We mend shoes so the stories and journeys in them can continue. What would you like us to care for?</p><div class="field-answers"><button data-shoe-repair="sole">Repair a worn sole</button><button data-shoe-repair="laces">Replace the laces</button><button data-shoe-repair="polish">Clean and polish</button></div><p id="shoe-repair-status" role="status">Choose a task to help at the workbench.</p><p class="source-note">An imagined family workshop inspired by generations of shoemaking, not a representation of a specific family.</p>`));return;}
 if(id==='elder-memory'){showDrawer(heading('Abuela’s Keepsake Portrait',`<p class="detail-lead">Patio gallery elder</p><p>In her embroidered dress and terracotta shawl, the grandmother holds a treasured portrait beside the courtyard music.</p>`));return;}
 if(id==='music-salon'){showDrawer(heading('Salón de Música',`<p class="detail-lead">Villa East Parlor</p><p>A young girl practices at the upright wooden piano beside shelves of books, guitar, and painted portraits.</p>`));return;}
 if(id==='hearth-parlor'){showDrawer(heading('West Hearth Parlor',`<p class="detail-lead">Villa West Wing</p><p>Equipale armchairs, woven rugs, and portraits gather warmly before the adobe fireplace.</p>`));return;}
 if(id==='artisan-courtyard'){showDrawer(heading('Barrio de los Artesanos',`<p class="detail-lead">Two-Storey Craft Quarter</p><p>A Talavera fountain square links three expansive two-storey craft superstores—with walkable Floor 2 galleries—alongside playing children and an evening serenata trio.</p>`));return;}
 if(id==='pottery-studio'){showDrawer(heading('Taller de Alfarería y Velas',`<p class="detail-lead">Two-Storey Pottery &amp; Candle Superstore</p><p>On Floor 1, a potter turns clay vessels on an open kick-wheel beside a firing kiln, Talavera tile gallery, and suspended beeswax candle-dipping wheel. Climb the east-west stairs to Floor 2 (<span lang="es">Veladoras y Talavera Fina</span>) for glass candle cases, tiered clay jars, and a bright balcony overlooking the courtyard.</p>`));return;}
 if(id==='alebrije-workshop'){showDrawer(heading('Casa de Alebrijes y Papel Picado',`<p class="detail-lead">Two-Storey Folk Carving &amp; Papel Picado Store</p><p>Ground-floor carvers paint Oaxacan alebrijes beside a chiselled papel picado press and checkout counter, while the staircase climbs to the Floor 2 gallery (<span lang="es">Almacén de Alebrijes y Papel Picado</span>) beneath a soaring suspended spirit sculpture and hand-cut paper banners.</p>`));return;}
 if(id==='luthier-home'){showDrawer(heading('Casa del Laudero y Música',`<p class="detail-lead">Two-Storey Guitar &amp; Music Superstore</p><p>A figure-8 guitar rib mold, seasoned tonewood rack, classical guitars, guitarrón, vihuela, and family music ofrenda fill the main hall; climb the stairs to the open Floor 2 mezzanine (<span lang="es">Sala de Escucha y Partituras</span>) with an upright piano, sheet-music racks, and acoustic listening booths.</p>`));return;}
 if(id==='chocolate-brazier'){showDrawer(heading('Pan de Muerto & Chocolate Caliente',`<p class="detail-lead">Lantern Market Evening Brazier</p><p>Steaming copper kettles of spiced <span lang="es">chocolate caliente</span> and fresh <span lang="es">pan de muerto</span> dusted with sugar warm visitors strolling the canal market before heading toward the cemetery vigil.</p>`));return;}
 if(id==='canal-flowers'){showDrawer(heading('Canal de Flores y Velas',`<p class="detail-lead">Lantern Quarter Waterway</p><p>Drifting <span lang="es">cempasúchil</span> marigold petals and floating paper-cup candles glide across the stone canal, reflecting paper lanterns and mariachi serenatas overhead.</p>`));return;}
 if(id==='cemetery-copal'){showDrawer(heading('Copal Incense & Candle Vigil',`<p class="detail-lead">Panteón Municipal</p><p>Fragrant white <span lang="es">copal</span> resin burns in clay censers (<span lang="es">copaleros</span>) beside marigold-draped graves and earthen <span lang="es">tumbas de tierra</span>, purifying the night air and guiding loved ones home.</p>`));return;}
 if(id==='underworld-overlook'){showDrawer(heading('El Mirador · Living World Below',`<p class="detail-lead">Arrival Terrace Memory Balcony</p><p>Peer through the sweeping brass spyglass beside the rising golden memory threads to glimpse the family ofrenda and candlelit cemetery vigil below.</p><div style="margin:12px 0"><button class="primary-button" data-underworld-place="sky-overlook">Stand at Balcony</button></div>`));return;}
 if(id==='underworld-lantern-court'){enterOtherWorld('lantern-court',false,true);return;}
 if(id==='underworld-concert'){showDrawer(heading('Plaza de los Ancestros · Band & Gala',`<p class="detail-lead">Afterlife Concert Stage</p><p>Your lantern arrives beside the featured guitarist, Diva singer, and full Calavera mariachi band.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button class="primary-button" data-concert-play="1">Play Track 2</button><button class="quiet-button" data-follow-escort="true">Follow Loved One</button></div>`));return;}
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
 if(id==='sources')showDrawer(heading('Made with remembrance.',`<p>An original, imagined neighborhood for The Day of the Dead semester project. The 3D models and environment are authored for the website.</p><h3>Cultural sources</h3><ul class="source-list"><li><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">UNESCO · Indigenous festivity dedicated to the dead</a></li><li><a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH · The origin of Día de Muertos</a></li><li><a href="https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos" target="_blank" rel="noreferrer">Secretaría de Cultura</a></li><li><a href="https://www.inali.gob.mx/detalle/2018-10-31-18-10-36" target="_blank" rel="noreferrer">INALI · Community traditions</a></li></ul><h3>Art & sound</h3><p>The framed bicycle scene on the ofrenda comes from Lucía’s illustrated story. The family and the image are fictional. The reading triptych and English storybook plates are original AI-generated project illustrations. Architecture, people and paper patterns were created for this site. Plaster and paving maps use CC0 materials from <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a>.</p><p>The listening room contains six original compositions: guitar and violin, quiet strings, eerie bells, a choral pad and synthesized brass. Its violin samples come from <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 Community Edition</a>, released under CC0. These original pieces do not use film melodies. The optional user-selected film track streams through its external provider. Every stop includes written English and Spanish cultural guidance.</p>`));
}
function showMemory(departing=false){
 memoryDeparture=departing;pauseTour();
 showDrawer(heading('Create & release a memory lantern.',`<p class="detail-lead">At the cemetery candle altar</p><p>Take as long as you need to write a name or memory. Nothing departs until you choose Release lantern. Follow its light into the city, meet your companion, and continue to the Grand Theatre.</p><p class="source-note">A dedication is optional. There is no countdown. Private visit is the default: your words stay in this page until you leave. Choose Remember below only on a device you trust.</p><div id="saved-memory-notice"${memorySession.hasSaved&&!memory?'':' hidden'}><p>This browser contains a dedication from an earlier visit. Its text is hidden until you choose Restore.</p><button id="restore-memory" type="button" class="quiet-button">Restore saved dedication</button><button id="forget-saved-memory" type="button" class="text-link">Forget saved dedication</button></div><form id="memory-form"><label for="dedication">Who are you remembering? <span>(optional)</span></label><input id="dedication" name="dedication" maxlength="120" placeholder="A name, a memory, a little love" autocomplete="off"><label><input id="remember-memory" type="checkbox"${memorySession.remembers?' checked':''}> Remember this dedication on this browser</label><p class="source-note">Saved words are visible to anyone who chooses Restore on this browser profile. They are not sent to the site server.</p><button class="primary-button" type="submit">${memory?'Release named lantern across bridge':'Light & release lantern'} ${icon('arrow')}</button></form><div id="memory-saved"${memory?'':' hidden'}><p class="saved-label">A candle &amp; lantern is glowing for</p><p class="saved-dedication"></p><button id="clear-memory" class="text-link">Clear this dedication</button></div><p id="memory-status" role="status"></p>`));
 if(memory){$('.saved-dedication').textContent=memory.dedication;$<HTMLInputElement>('#dedication').value=memory.dedication;}
 $<HTMLInputElement>('#dedication').focus({preventScroll:true});
}
function openMenu(){
 const inAfterlife=!!world?.exploringUnderworld;
 showDrawer(heading('Worlds & Places',`
 <p class="source-note"><strong>${afterlifeFraming.label}.</strong> ${afterlifeFraming.short}</p>
 ${atlasHTML({
  realm:inAfterlife?'dead':'living',
  living:stops.map(place=>({id:place.id,name:place.name,current:!inAfterlife&&currentChapter===place.id})),
  dead:underworldOrder.map(id=>({id,name:underworldLabels[id],note:afterlifeStoryFunction(id),current:inAfterlife&&underworldDest===id})),
  interiors:nightPlaces.map(place=>({id:place.id,name:place.title})),
 })}
 ${edition.living&&edition.afterlife?`<div class="atlas-actions"><button class="quiet-button" data-night-place="${edition.living.id}">${edition.living.name}</button><button class="quiet-button" data-edition-afterlife>${edition.afterlife.name}</button></div>`:''}
 <details class="atlas-editions"><summary>Compare world layouts</summary>${editionPicker()}</details>
 <div class="atlas-actions">
  <button id="menu-other-world" class="primary-button">Cross with a lantern</button>
  <button id="menu-afterlife-tour" class="quiet-button">Tour the Afterlife</button>
  <button id="menu-afterlife-concert" class="quiet-button">Visit the Grand Opera</button>
  <button id="menu-ps5-game" class="quiet-button">Play DDE 6</button>
 </div>
 <div class="settings">
  <h3>Visit settings</h3>
  <button id="menu-tour" class="setting-row" ${worldAvailable?'':'disabled'}><span>${world?.exploringUnderworld?'World of the Dead guided tour':'Automatic town tour'}</span><span>${(tourPlaying||afterlifeAutoTour)?'Pause':'Start'}</span></button>
  <button id="menu-music" class="setting-row"><span>The listening room</span><span>6 originals ↗</span></button>
  <button id="motion-toggle" class="setting-row" aria-pressed="${ambient}"><span>Ambient motion</span><span>${ambient?'On':'Off'}</span></button>
  <button id="sound-toggle" class="setting-row" aria-pressed="${audioPreference.enabled}"><span>Music</span><span>${audioPreference.enabled?'On':'Off'}</span></button>
  <label class="setting-row" for="quality"><span>3D quality</span><select id="quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select></label>
  <p class="source-note">Explore: WASD to walk, arrows to turn, drag to look. Click the PS5 or CD case in the upstairs Playroom to play or inspect.</p>
  <button id="menu-reading" class="text-link">Open complete reading view ${icon('book')}</button>
  <button id="menu-coverage" class="text-link">Project tasks &amp; PDF deliverables ${icon('arrow')}</button>
  <a class="study-file" href="/game.html">Project showcase</a>
  <button id="menu-sources" class="text-link">Sources &amp; artwork ${icon('arrow')}</button>
 </div>`));
 bindAtlas(content);
 const build=document.createElement('p');build.className='source-note';build.textContent='Build '+__APP_BUILD__;content.append(build);
 if(worldFailed||threeDisabled){
  const note=document.createElement('p');note.setAttribute('role','status');note.textContent='3D places are unavailable for this visit. Reading, documents and music remain available. Reload 3D to try again.';content.prepend(note);
  disableWorldDestinations(content,note.textContent);
  if(startupFailure){const details=document.createElement('details'),summary=document.createElement('summary'),trace=document.createElement('pre');summary.textContent='3D startup details';trace.style.whiteSpace='pre-wrap';trace.textContent='Stage: '+startupStage+'\nBuild: '+__APP_BUILD__+'\n'+startupFailure;details.append(summary,trace);content.append(details);}
 }
 $<HTMLSelectElement>('#quality').value=quality;
 const qualityStatus=document.createElement('p');qualityStatus.id='quality-status';qualityStatus.className='source-note';qualityStatus.setAttribute('role','status');qualityStatus.hidden=true;$('#quality').closest('label')!.after(qualityStatus);
}
function resumeSoundtrackIfAllowed(){if(audioPreference.enabled&&playbackIntent==='play')concertPlayer.resume();}
function requestAudioPlayback(){audioPreference.allow();userStoppedSoundtrack=false;updateSoundButtons();}
function stopAllMusic(){scenicSoundtrack.stop();awaitingTourSoundView=false;tourSoundViewRevision++;cityAudio.silenceScenicCue();audioPreference.disable();userStoppedSoundtrack=true;playbackIntent='pause';stopFilmMusic();if(!scenicSession||concertIndex!==null)stopConcertMusic();musicLibrary.stopExternal();sound=false;readingMusicConsent=false;manualTrackSelected=false;void cityAudio.setEnabled(false);updateSoundButtons();musicLibrary.sync();}
function enableCityMusic(){scenicSoundtrack.stop();requestAudioPlayback();playbackIntent='play';stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();sound=true;if(!manualTrackSelected)cityAudio.selectTrack(recommendedTrackForWorld());updateSoundButtons();refreshCityAudio(true);void cityAudio.enable();musicLibrary.sync();}
function toggleSound(){if(audioPreference.enabled)stopAllMusic();else if(scenicSession){requestAudioPlayback();scenicSoundtrack.start();scenicSoundtrack.setRealm(!!world?.exploringUnderworld);scenicSoundtrack.setPaused(scenicSessionPaused);}else enableCityMusic();}
function startTourSoundOnChoice(event:MouseEvent){
 // Keep Music Off respected; the visible tour click is the browser gesture.
 if(!event.isTrusted||userStoppedSoundtrack||sound||concertIndex!==null||!$('#film-player').hidden)return;
 awaitingTourSoundView=true;
 const revision=++tourSoundViewRevision;
 enableCityMusic();
 return revision;
}
function releaseTourSoundAfterPaint(revision:number|undefined){
 if(revision===undefined)return;
 // Paint the first view before scheduling the score. AudioContext was already
 // unlocked synchronously by the real user gesture above.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(revision!==tourSoundViewRevision)return;
  awaitingTourSoundView=false;
  refreshCityAudio(true);
 }));
}
$('#music-button').onclick=toggleSound;
// The speaker on the entry uses the actual recorded tour soundtrack, not the
// separate synthesized city music toggle in the walking controls.
$('#entry-music').onclick=()=>{
 if(audioPreference.enabled){stopAllMusic();return;}
 stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();
 sound=false;cityAudio.silenceScenicCue();void cityAudio.setEnabled(false);
 requestAudioPlayback();scenicSoundtrack.start();
};
$('#read-button').onclick=()=>void siteMenu?.openPanel({view:'read'});$('#return-world').onclick=()=>{void enterWorld();};$('.skip-link').onclick=e=>{e.preventDefault();toggleRead(true);};
$('#hear-host').onclick=()=>showHostStory(world?.exploringUnderworld?underworldStoryId():currentChapter);
$('#menu-button').onclick=openMenu;$('#reading-sources').onclick=()=>openDetail('sources');$('#reading-candle').onclick=()=>openDetail('remember');$('#skip-intro').onclick=()=>void startFreeRoam();$('#explore').onclick=()=>setExplore(!exploring);
$('.world-header .wordmark').onclick=e=>{e.preventDefault();jumpTo('threshold',true,undefined,true);};
$('#next').onclick=()=>{autoStartEntrySoundtrack();if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx<underworldOrder.length-1)enterOtherWorld(underworldOrder[idx+1]);}else if(currentChapter==='garden')finishJourney();else jumpTo(adjacentStop(progress,1).id);};
$('#previous').onclick=()=>{if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx>0)enterOtherWorld(underworldOrder[idx-1]);else returnToLivingWorld();}else jumpTo(adjacentStop(progress,-1).id);};
$('#cp-prev').onclick=()=>$('#previous').click();
$('#cp-next').onclick=()=>$('#next').click();
$('#cp-label').onclick=openMenu;
$('#chapter-action').onclick=()=>{if(currentChapter==='street')jumpTo('home');else if(currentChapter==='garden')finishJourney();else if(currentChapter==='market')void visitNightPlace('memorial-market');else if(currentChapter==='cemetery')void visitProjectCinema();else if(currentChapter==='tomb')openDetail('tomb-shrine');else if(currentChapter==='tombs')openDetail('tomb-4-altars');else if(currentChapter==='playroom')openCdModal($('#chapter-action'));else if(['music-salon','hearth-parlor','family','overlook','celebration','plazuela','everyday-street','crossing','artisan-courtyard','workshop','kitchen','preparation','avenue','cemetery','graves'].includes(currentChapter))setExplore(true);else openDetail(currentChapter==='home'?'flowers':currentChapter==='plaza'?'concert':'remember');};
$('.journey-stops').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return;
 if(b.dataset.stop)jumpTo(b.dataset.stop,false,undefined,true);
 else if(b.dataset.afterlifeStop)enterOtherWorld(b.dataset.afterlifeStop as UnderworldDest);
});
$('.drawer-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});
dialog.addEventListener('close',()=>{if(dialog.open)return;closeProjectCinema?.();closeProjectCinema=undefined;if(!ending&&!world?.isReleasing)theatreCrossingPending=false;musicLibrary.stopExternal();document.body.classList.remove('details-open');world?.setPaused(scenicSessionPaused||readingMode||checkpoint.open||cdModal.open||ps5Modal.open||classroomReadingPaused());refreshCityAudio();if(checkpoint.open||cdModal.open||ps5Modal.open||classroomLessons?.open||hostUI.open)return;if(world?.studying){$('#study-next')?.focus({preventScroll:true});return;}if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}restoreDrawerFocus(returnFocus,document);});
$('#checkpoint-close').onclick=()=>checkpoint.close();
checkpoint.addEventListener('close',()=>{if(checkpoint.open)return;wordMotion?.kill();document.body.classList.remove('checkpoint-open');world?.setPaused(scenicSessionPaused||readingMode||dialog.open||cdModal.open||ps5Modal.open||classroomReadingPaused());refreshCityAudio();if(dialog.open||cdModal.open||ps5Modal.open||classroomLessons?.open||hostUI.open)return;if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}$('#menu-button').focus({preventScroll:true});});
$('#checkpoint-content').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;checkpoint.close();if(b.id==='checkpoint-other-world')enterOtherWorld('terrace');else if(b.id==='checkpoint-candle')showMemory();else if(b.id==='checkpoint-look')setExplore(true);else if(b.id==='checkpoint-continue'){if(currentChapter==='garden')finishJourney();else{const i=stops.findIndex(s=>s.id===currentChapter);jumpTo(stops[i+1].id);}}});
function exitUnderworldExplore(restoreSoundtrack=true){stopAfterlifeAutoTour();if(typeof scenicStory!=='undefined'&&scenicStory)clearScenicStory();afterlifeAutoProgress=0;detachMusicTour();world?.cancelFinale();world?.exploreUnderworld(false);if(restoreSoundtrack)syncWorldSoundtrack(false);document.body.classList.remove('underworld-exploring');renderFooterStops('living');hotspotLayoutAt=0;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;syncEscortTracker();if(!readingMode&&!exploring)inputObserver?.enable();syncChapter(true);if(ending){$('#farewell').hidden=false;$('#farewell').focus({preventScroll:true});}}
function returnToLivingWorld(){
 stopScenicSession();
 exitUnderworldExplore();
 persistVisitCheckpoint(currentChapter,'living');
 if(!ending)restoreDrawerFocus(null,document);
}
/** A crossing is under way from either route: the lantern has left and the visitor has not yet arrived. */
/** The realm shows what the visitor made at each stop; the saved state is the single source. */
function syncAfterlifeActivities(){world?.setAfterlifeActivities(afterlifeStory.activities as Record<string,Record<string,unknown>>);world?.setRemembranceProgress(afterlifeStory.completed.length/afterlifeStopOrder.length);}
function crossingActive(){return !!world&&!world.exploringUnderworld&&(world.isReleasing||(scoreTourEnabled&&scorePhase==='crossing')||(ending&&$('#farewell').hidden));}
/** Both crossings skip the same way: straight to Arrival Terrace, stop 1 of the current journey, with the Afterlife soundtrack. */
function skipCrossing(){
 if(!world)return;const resumeAudio=[1,3].includes(concertPlayer.clock.state);
 if(scoreTourEnabled&&scorePhase==='crossing'){detachMusicTour();world.cancelFinale();enterOtherWorld('terrace');syncWorldSoundtrack(true);if(resumeAudio)resumeSoundtrackIfAllowed();else concertPlayer.pause();announce(`Crossing skipped. Arrival Terrace, stop 1 of ${afterlifeStopOrder.length}.`);return;}
 world.skipFinale();if(!resumeAudio)concertPlayer.pause();
}
/** Escape during a crossing returns to the walkable memorial with the Living World soundtrack. */
function cancelCrossing(){
 if(!world)return;stopScenicSession();if(typeof scenicStory!=='undefined'&&scenicStory)clearScenicStory();const resumeAudio=[1,3].includes(concertPlayer.clock.state),musicLed=scoreTourEnabled&&scorePhase==='crossing';
 if(musicLed){detachMusicTour();world.setMode('guided');}world.cancelFinale();
 if(ending)exitEnding();
 document.body.classList.remove('underworld-exploring');renderFooterStops('living');$('#skip-finale').hidden=true;$('#exit-underworld').hidden=true;
 placeAt(1);setExplore(true);world.setPaused(false);syncWorldSoundtrack(false);if(!resumeAudio)concertPlayer.pause();if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncChapter(true);
 const target=$('#finish-journey').hidden?$('#menu-button'):$('#finish-journey');target.focus({preventScroll:true});
 announce('Crossing cancelled. You are at the Living World memorial. Use WASD or arrows to walk.');
}
function exitEnding(){crossingRequest++;ending=false;syncScenicSessionControls();document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;document.body.classList.remove('underworld-exploring');hotspotLayoutAt=0;syncEscortTracker();world?.cancelFinale();if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncChapter(true);}
function persistVisitCheckpoint(id:string,realm:'living'|'afterlife'){
 const discovered=[...new Set([...(savedVisit?.discovered??[]),realm+':'+id])];
 saveCurrentVisit({version:1,world:realm,checkpoint:id,settings:{quality,motion:ambient,challenges:studyGameMode},discovered});
}
function finishGuidedLivingTour(){
 if(!world||ending||world.exploringUnderworld)return;
 placeAt(1);
 theatreCrossingPending=true;
 finishJourney();
}
function finishJourney(){
 if(!world||ending)return;detachMusicTour();concertPlayer.pause();visitControls.close();cancelHostStory();stopTravel();showMemory(true);
}
function beginCrossing(){
 const goToTheatre=typeof theatreCrossingPending!=='undefined'&&theatreCrossingPending;if(typeof theatreCrossingPending!=='undefined')theatreCrossingPending=false;
 persistVisitCheckpoint('garden','living');
 detachMusicTour();syncWorldSoundtrack(true);
 visitControls.close();
 cancelHostStory();
 if(ending||!world)return;pauseTour();if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);stopTravel();seenCheckpoints.add('garden');placeAt(1);world.setPaused(false);ending=true;inputObserver?.disable();document.body.classList.add('ending-mode');experience.classList.add('ending');$('#finish-journey').hidden=true;$('#skip-finale').hidden=true;syncScenicSessionControls();syncCheckpointHud();syncEscortTracker();
 const request=++crossingRequest;const depart=()=>{if(!ending||request!==crossingRequest)return;void world!.prepareOtherWorld().then(()=>{if(ending&&request===crossingRequest){$('#skip-finale').hidden=!ambient||reduced.matches;if(goToTheatre){world!.startFinale(memory?.dedication??'',()=>{const givenName=memory?.dedication?.trim()||'Con amor';afterlifeStory.act('terrace','give:'+givenName);syncAfterlifeActivities();if(!ambient||reduced.matches){enterOtherWorld('concert',false,true);}else{theatreArrivalPending=true;enterOtherWorld('terrace',true,false);world?.replayEscort();world?.followEscort();syncEscortTracker();announce('Your lantern has reached the Arrival Terrace. Walking with '+givenName+' to the Grand Theatre.');}});}else world!.startFinale(memory?.dedication??'',()=>{enterOtherWorld('terrace',true,false);});}}).catch(()=>{if(ending&&request===crossingRequest){exitEnding();announce('The other realm could not load. You are safely back at the memorial; try crossing again.');}});};
 if(!reduced.matches){gsap.fromTo($('#world'),{opacity:0},{opacity:1,duration:.65,ease:'power2.out',onComplete:depart});}else depart();
}
$('#finish-journey').onclick=finishJourney;$('#skip-finale').onclick=skipCrossing;$('#farewell-underworld').onclick=()=>{enterOtherWorld('terrace');};$('#exit-underworld').onclick=returnToLivingWorld;$('#farewell-replay').onclick=()=>{guideTour.reset();persistVisitCheckpoint('threshold','living');jumpTo('threshold',true,()=>$('#enter-guided').focus({preventScroll:true}),true);};$('#farewell-garden').onclick=()=>jumpTo('garden',true,undefined,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!cdModal.open&&!classroomLessons?.open&&!lanternRaceOwnsPause&&performance.now()-ps5ClosingAt>120){if(presenterOpen){e.preventDefault();presenterOpen=false;renderPresenterPanel();$('#present-button').focus({preventScroll:true});return;}if(!playroomTvPanel.hidden){e.preventDefault();returnFromPlayroomTV();return;}const introMore=$('#intro-more-options') as HTMLDetailsElement;if(introMore.open){introMore.open=false;$('#intro-more-summary').focus({preventScroll:true});return;}if(townEntry){returnFromTownGate();return;}if(scenicStory==='escort'||scenicStory==='opera'){finishScenicFinale();return;}if(districtTour){$('#tour-play').click();return;}if(academicActive){leaveClassroom();return;}if(world?.studying)closeStudy();else if(world?.skyFlightActive){world.stopSkyFlight();syncSkyFlight();$('#dock-more').focus({preventScroll:true});}else if(crossingActive())cancelCrossing();else if(afterlifeAutoTour){stopAfterlifeAutoTour();$('#tour-play').focus({preventScroll:true});}else if(world?.exploringUnderworld)returnToLivingWorld();else if(exploring)setExplore(false);else if(hostUI.open){cancelHostStory();($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}}});
content.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.dataset.jump){dialog.close();void readyForVisit().then(ready=>{if(ready)jumpTo(b.dataset.jump!,true,undefined,true);});}
 else if(b.hasAttribute('data-edition-afterlife')){dialog.close();void visitEditionAfterlife();}
 else if(b.dataset.openDetail){openDetail(b.dataset.openDetail);}
 else if(b.dataset.shoeRepair){const messages:Record<string,string>={sole:'Shoemaker: A new sole gives these shoes many more journeys. Gracias for helping!',laces:'Shoemaker: Fresh laces, ready for dancing. Gracias for helping!',polish:'Shoemaker: A little care brings the leather back to life. Gracias for helping!'};const message=messages[b.dataset.shoeRepair];if(message){$('#shoe-repair-status').textContent=message;announce(message);world?.triggerInteraction('shop');}}
 else if(!b.closest('#music-library')&&b.dataset.concertPlay!==undefined){const idx=Number(b.dataset.concertPlay);playConcertMusic(idx);}
 else if(!b.closest('#music-library')&&b.dataset.concertStop){stopConcertMusic();}
 else if(b.dataset.completeCheckpoint){enterWorldOfDeadConcert();}
 else if(b.dataset.visitLivingConcert){enterLivingTownConcert();}
 else if(b.dataset.localTrack){manualTrackSelected=true;stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();cityAudio.selectTrack(b.dataset.localTrack);if(!sound)enableCityMusic();else refreshCityAudio();announce(`Now playing ${b.dataset.localTrack}.`);}
 else if(b.dataset.openMusic){musicLibrary.open();}
 else if(b.dataset.offering){openDetail(b.dataset.offering);content.querySelector<HTMLButtonElement>(`[data-offering="${b.dataset.offering}"]`)?.focus();}
 else if(b.id==='menu-tour'){dialog.close();$('#tour-play').click();}
 else if(b.id==='menu-coverage'){project.coverage();}
 else if(b.id==='menu-other-world'){dialog.close();void readyForVisit().then(ready=>{if(ready){theatreCrossingPending=false;finishJourney();}});}
 else if(b.id==='menu-afterlife-tour'){dialog.close();void readyForVisit().then(ready=>{if(ready)startAfterlifeAutoTour(true);});}
 else if(b.id==='menu-ps5-game'){openPs5Game();}
 else if(b.id==='menu-cd-inspect'){dialog.close();jumpTo('playroom',false,()=>openCdModal($('#menu-button')),true);}
 else if(b.id==='menu-afterlife-concert'){dialog.close();void readyForVisit().then(ready=>{if(ready)enterOtherWorld('concert');});}
 else if(b.dataset.followEscort){dialog.close();enterOtherWorld('terrace');world?.followEscort();}
 else if(b.id==='menu-reading')toggleRead(true);
 else if(b.id==='menu-music')musicLibrary.open();
 else if(b.dataset.nightPlace){void visitNightPlace(b.dataset.nightPlace);}
 else if(b.dataset.studyVisit){dialog.close();void visitStudy(b.dataset.studyVisit);}
 else if(b.dataset.underworldPlace){dialog.close();void readyForVisit().then(ready=>{if(ready)enterOtherWorld(b.dataset.underworldPlace as UnderworldDest);});}
 else if(b.id==='menu-sources'){openDetail('sources');}
 else if(b.id==='menu-about'){openDetail('about');}
 else if(b.id==='motion-toggle'){ambient=!ambient;world?.setMotion(ambient);b.setAttribute('aria-pressed',String(ambient));b.lastElementChild!.textContent=ambient?'On':'Off';$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';}
 else if(b.id==='sound-toggle')toggleSound();
 else if(b.id==='restore-memory'){
  memory=memorySession.restore();if(!memory)return;afterlifeStory.beginLantern(memory.dedication);syncAfterlifeActivities();world?.setLanternName(memory.dedication);world?.setMemory(true);
  $<HTMLInputElement>('#dedication').value=memory.dedication;$('.saved-dedication').textContent=memory.dedication;$('#memory-saved').hidden=false;$('#saved-memory-notice').hidden=true;
  $('#memory-status').textContent='Saved dedication restored for this visit. Remember remains off until you choose it.';
 }
 else if(b.id==='clear-memory'||b.id==='forget-saved-memory'){
  const cleared=memorySession.clear();memory=null;afterlifeStory.beginLantern('');syncAfterlifeActivities();world?.setMemory(false);world?.setLanternName('');
  $('#memory-saved').hidden=true;$('#saved-memory-notice').hidden=true;$<HTMLInputElement>('#dedication').value='';$<HTMLInputElement>('#remember-memory').checked=false;
  $('#memory-status').textContent=cleared?'The dedication has been cleared from this visit and browser.':'The dedication is cleared for this visit. Browser storage could not be changed; use browser settings to remove saved site data.';
  $<HTMLButtonElement>('#memory-form button').firstChild!.textContent='Light & release lantern ';announce('The dedication has been cleared.');
 }
});
content.addEventListener('change',e=>{const el=e.target as HTMLSelectElement;if(el.id==='quality'){quality=el.value;$('#quality-status').hidden=true;world?.setQuality(quality);$<HTMLSelectElement>('#dock-quality').value=quality;}});
content.addEventListener('submit',e=>{
 if((e.target as HTMLElement).id!=='memory-form')return;e.preventDefault();const result=memorySession.save($<HTMLInputElement>('#dedication').value,$<HTMLInputElement>('#remember-memory').checked);memory=result.memory;afterlifeStory.beginLantern(memory.dedication);syncAfterlifeActivities();world?.setMemory(true);world?.setLanternName(memory.dedication);$('#memory-saved').hidden=false;$('.saved-dedication').textContent=memory.dedication;$('#memory-status').textContent=result.saved?'Your dedication is saved on this browser and your lantern is ready.':result.saveFailed?'Your lantern is ready for this visit. This browser could not save the dedication.':'Your dedication is private to this page visit and your lantern is ready.';announce('Your remembrance candle and lantern are glowing.');
 if(!readingMode){dialog.close();if(world?.exploringUnderworld){world.replayEscort();world.followEscort();syncEscortTracker();}else if(memoryDeparture||currentChapter==='garden')beginCrossing();else jumpTo('garden',true,beginCrossing,true);}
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
function worldError(message:string){retryWorldButton.hidden=false;if(!startupFailure)startupFailure=message;worldFailed=true;worldAvailable=false;disableWorldEntries('3D unavailable for this visit');disableWorldDestinations(content,'3D is unavailable for this visit. The reading view is available.');$('#loading').hidden=true;$('#world-error p').textContent=message;$('#world-error').hidden=false;}
async function startFreeRoam(){
 if(!await readyForVisit())return;
 stopScenicSession();
 if(academicActive)leaveClassroom(false);
 setStudyGameMode(false);setGuide(false);presenterOpen=false;renderPresenterPanel();
 if(progress<townGate.exit&&!world?.exploringUnderworld&&!ending)beginTownEntry(()=>setExplore(true));
 else if(ending||world?.exploringUnderworld)jumpTo('street',false,()=>setExplore(true));
 else if(!exploring)setExplore(true);
}

siteMenu=createSiteMenu({
 mode:()=>academicActive?'academic':'journey',
 startAcademic:startAcademicJourney,
 startFree:startFreeRoam,
 showWorld:async()=>{if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();return !!world&&worldAvailable&&!readingMode;},
 visitStop:async(stop:string)=>{if(academicActive)leaveClassroom(false);if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();if(!world||!worldAvailable||readingMode)return false;if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();if(world.studying)closeStudy();jumpTo(stop,false,()=>{syncChapter(true);checkpointDelay?.kill();},true);return true;},
 visitAfterlife:async(place:string)=>{if(academicActive)leaveClassroom(false);if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();if(!world||!worldAvailable||readingMode)return false;if(dialog.open)dialog.close();if(world.studying)closeStudy();enterOtherWorld((underworldOrder.includes(place as UnderworldDest)?place:'terrace') as UnderworldDest);return true;},
 inspect:visitStudy,
 openPlaces:()=>openMenu(),
 openCultureGuide:()=>toggleRead(true),
 pause:(value:boolean)=>{if(value){crossingAudioPause.hold(crossingActive()&&!scoreTourEnabled);checkpointDelay?.kill();if(checkpoint.open)checkpoint.close();cancelHostStory();if(scoreTourEnabled)pauseTour();heldTravel.clear();manualUntil=0;stopTravel();clearTouch();inputObserver?.disable();world?.setPaused(true);}else{crossingAudioPause.release(crossingActive()&&!document.hidden&&audioPreference.enabled&&playbackIntent!=='pause');if(!readingMode){world?.setPaused(scenicSessionPaused||classroomReadingPaused());if(!academicActive&&!dialog.open&&!checkpoint.open&&!exploring&&!world?.studying&&!world?.exploringUnderworld&&!ending)inputObserver?.enable();}}},
 place:()=>world?.exploringUnderworld?{realm:'dead',id:underworldDest,name:underworldLabels[underworldDest]}:{realm:'living',id:currentChapter,name:stops.find(s=>s.id===currentChapter)?.name??'the town'},
 announce,
});
visitControls.attachNavElement(document.getElementById('site-menu-button')!);
if(presenterWindow)void siteMenu.openPanel({view:'guide'});
syncChapter(true);
document.addEventListener('keydown',e=>{
 if(academicActive||classroomLessons?.open||lanternRaceOwnsPause)return;
 const target=e.target instanceof Element?e.target:null;
 const isPauseKey=e.code==='KeyP'||(e.code==='Space'&&!target?.closest('button,a,[role="button"]'));
 if(isPauseKey&&world&&!readingMode&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey
  &&!target?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),#visit-tools')
  &&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!cdModal.open&&!world.studying&&!fieldQuestions.active
  &&playroomTvPanel.hidden&&!townEntry&&!document.body.classList.contains('hub-open')){
  const control=scenicSession&&ending?'#scenic-crossing-pause':world.skyFlightActive?'#sky-flight-pause':scenicStory==='escort'||scenicStory==='opera'?'#scenic-finale-pause':
   (!ending&&(!exploring||world.exploringUnderworld||districtTour)?'#tour-play':null);
  if(control){e.preventDefault();if(!e.repeat)$(control).click();return;}
 }
 if(e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.body.classList.contains('hub-open')&&!fieldQuestions.active&&worldAvailable&&!readingMode&&!ending&&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!cdModal.open&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLSelectElement)){
  const jBtn=document.getElementById('district-jump-toggle');
  if(jBtn&&!jBtn.hidden){e.preventDefault();jBtn.click();return;}
 }
 if(afterlifeAutoTour&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){stopAfterlifeAutoTour();announce('Guided tour paused for free walking.');return;}
 if(document.body.classList.contains('hub-open')||fieldQuestions.active||!world||e.ctrlKey||e.metaKey||e.altKey||world.studying||world.exploringUnderworld||readingMode||ending||exploring||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||(e.target instanceof Element&&!!e.target.closest('#visit-tools')))return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();jumpTo(e.key==='Home'?'threshold':'garden',false,undefined,true);return;}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();if(scoreTourEnabled){detachMusicTour();resumeSoundtrackIfAllowed();}pauseTour();cancelHostStory();gsap.killTweensOf(window);arrival=undefined;heldTravel.add(e.key);manualUntil=0;}
});
document.addEventListener('keyup',e=>{if(heldTravel.delete(e.key)){e.preventDefault();if(!heldTravel.size)stopTravel();}});
function isExplicitPauseControl(target:EventTarget|null){
 return target instanceof Element&&!!target.closest('#tour-play,#concert-quick-play,#score-play,#sky-flight-pause,#scenic-finale-pause,#scenic-crossing-pause');
}
window.addEventListener('pointermove',e=>{
 if(!tourPlaying&&!cursorPausedTour)return;
 if(isExplicitPauseControl(e.target))return;
 if(lastPointerX<0||Math.hypot(e.clientX-lastPointerX,e.clientY-lastPointerY)>=1.5){lastPointerX=e.clientX;lastPointerY=e.clientY;cursorHoldUntil=performance.now()+1000;}
},{passive:true});
let playroomDownX=0,playroomDownY=0;
window.addEventListener('pointerdown',e=>{
 lastPointerX=e.clientX;lastPointerY=e.clientY;
 playroomDownX=e.clientX;playroomDownY=e.clientY;
 if(isExplicitPauseControl(e.target))return;
 pointerIsDown=true;if(tourPlaying||cursorPausedTour||afterlifeAutoTour)cursorHoldUntil=performance.now()+1000;
},{passive:true});
let playroomHoverAt=0;
$('#world').addEventListener('pointermove',e=>{
 const now=performance.now();if(now-playroomHoverAt<110)return;playroomHoverAt=now;
 if(!world||readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world.studying||world.exploringUnderworld){$('#world').style.cursor='';return;}
 const act=townEntry?.phase==='gate'?world.pickTownGate(e.clientX,e.clientY):world.pickPlayroomAction(e.clientX,e.clientY);
 $('#world').style.cursor=act?'pointer':'';
},{passive:true});
$('#world').addEventListener('click',e=>{
 if(!world||readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world.studying||world.exploringUnderworld)return;
 if(Math.hypot(e.clientX-playroomDownX,e.clientY-playroomDownY)>8)return;
 if(townEntry?.phase==='gate'){if(world.pickTownGate(e.clientX,e.clientY))openTownGate();return;}
 const act=world.pickPlayroomAction(e.clientX,e.clientY);
 if(act==='cd')openCdModal($('#playroom-cd-chip'));
 else if(act==='ps5')openCdModal($('#playroom-cd-chip'));
});
const clearPointerHold=()=>{pointerIsDown=false;};
window.addEventListener('pointerup',clearPointerHold,{passive:true});
window.addEventListener('pointercancel',clearPointerHold,{passive:true});
window.addEventListener('blur',()=>{clearPointerHold();heldTravel.clear();manualUntil=0;if(!tourPlaying&&!afterlifeAutoTour&&!districtTour&&!townEntry)stopTravel();});
const narrative={distance:0};let timeline:gsap.core.Timeline|undefined;
async function readyForVisit(){
 if(threeDisabled||worldFailed)return false;
 if(readingMode)await enterWorld();
 else if(!worldAvailable)await prepareWorld();
 return !!world&&worldAvailable&&!readingMode;
}
let launchStarted=0;
function prepareWorld(){
 if(!worldReady){
  launchStarted=performance.now();
  experience.setAttribute('aria-busy','true');$('#loading').hidden=false;
  // Paint the entry screen and loading status before creating all town geometry.
  worldReady=new Promise<boolean>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>void startWorld().then(resolve))));
 }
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
function setStartupStage(stage:string,message:string){
 startupStage=stage;
 $('#loading-stage').textContent=message;
}
async function startWorld(){
 try{
  setStartupStage('Loading 3D code','Loading the 3D engine…');
  const host=$('#world');
  const moduleStarted=performance.now();
  recordVisitPhase(host,'loadingPaint',launchStarted,moduleStarted);
  const {createWorld}=await import('./world/runtime');
  recordVisitPhase(host,'module',moduleStarted);
  setStartupStage('Creating renderer and town','Building the town…');
  world=createWorld(host,worldError,message=>{
   quality='balanced';
   const select=document.querySelector<HTMLSelectElement>('#quality');
   if(select)select.value='balanced';
   const status=document.querySelector<HTMLElement>('#quality-status');
   if(status){status.textContent=message;status.hidden=false;}
   announce(message);
  },edition);
  setStartupStage('Applying visit settings','Applying your settings…');
  world.setQuality(quality);
  world.setMemory(!!memory);
  world.setRemembranceProgress(afterlifeStory.completed.length/afterlifeStopOrder.length);
  ambient=savedVisit?ambient:!reduced.matches;
  world.setMotion(ambient);
  world.setGuide(guideTour.enabled);
  world.setStudyMode(studyGameMode);
  setStartupStage('Preparing the first frame','Preparing the first view…');
  await world.ready;
  const controlsStarted=performance.now();
  setStartupStage('Connecting visit controls','Connecting the visit controls…');
  world.onStudy(openStudy,piece=>project.piece(piece),(id,choice)=>{
   const task=trailTasks.find(item=>item.id===id);
   return task&&task.correct===choice?'correct':'wrong';
  });
  world.onActivityAnswer(choice=>project.choose(choice));
  project.sync();
  $<HTMLSelectElement>('#dock-quality').value=quality;
  $('#dock-motion').setAttribute('aria-pressed',String(ambient));
  $('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';
  syncAfterlifeActivities();
  const hotspotRange=(id:string)=>world?.exploringUnderworld?(id==='afterlife-alebrije'?88:28):11;
  const hotspotButtons=world.hotspots.map(h=>{const button=document.createElement('button');button.className='world-hotspot';button.dataset.object=h.id;button.innerHTML=`<span class="hotspot-dot"></span><span>${h.label}</span>`;button.onclick=()=>{if(!button.hidden&&world&&world.project(h.position,h.id).distance<hotspotRange(h.id)&&world.hasHotspotSight(h.position,h.id))openDetail(h.id);};button.hidden=true;$('#hotspots').append(button);return {h,button,width:0,height:44};});
  const hotspots=$('#hotspots');
  const measureHotspots=(ids:number[])=>{
   if(!ids.length)return;
   const probes=ids.map(i=>{
    const probe=hotspotButtons[i].button.cloneNode(true) as HTMLButtonElement;
    probe.hidden=false;probe.style.visibility='hidden';return probe;
   });
   hotspots.append(...probes);
   probes.forEach((probe,i)=>{
    const rect=probe.getBoundingClientRect(),hotspot=hotspotButtons[ids[i]];
    hotspot.width=rect.width;hotspot.height=rect.height;
   });
   probes.forEach(probe=>probe.remove());
  };
  // Entry does not show interaction labels, so don't lay out every label twice before the first walk.
  const invalidateHotspotSizes=()=>{for(const item of hotspotButtons)item.width=0;hotspotLayoutAt=0;};
  window.addEventListener('resize',invalidateHotspotSizes);void document.fonts.ready.then(invalidateHotspotSizes);
  world.onExploreInput(()=>{if(scenicStory==='escort')finishScenicFinale();if(districtTour?.realm==='afterlife'){stopEditionScenic();$('#touch-controls').hidden=false;syncOtherWorldButton();}if(afterlifeAutoTour)stopAfterlifeAutoTour();if(scoreTourEnabled){const inDead=world?.exploringUnderworld;detachMusicTour();if(!inDead)setExplore(true);if(!userStoppedSoundtrack)resumeSoundtrackIfAllowed();}if(hostUI.open)cancelHostStory();});
  let lastLanternPlaying:boolean|null=null,lastHudFrame=-Infinity;
  const bubble=$<HTMLElement>('#v79-cast-bubble');
  const bubbleTitle=bubble.querySelector('strong')!,bubbleLine=bubble.querySelector('span')!;
  const heardCast=new Set<string>();
  let activeCast:ReturnType<typeof findVisitCast>,castBegan=0;
  bubble.querySelector('button')!.onclick=()=>{castHoldUntil=0;activeCast=undefined;bubble.hidden=true;};
  function updateVisitCastBubble(now:number){
   if(!world||edition.id!=='original'||readingMode||world.studying||dialog.open||checkpoint.open||townEntry||ps5Modal.open||cdModal.open||!playroomTvPanel.hidden||ending){bubble.hidden=true;return;}
   const chapter=world.exploringUnderworld?'underworld':currentChapter;
   const atChapter=(person:NonNullable<ReturnType<typeof findVisitCast>>)=>world?.hotspots.some(h=>h.id==='visit-cast:'+person.id&&h.chapter===chapter);
   if(activeCast&&!atChapter(activeCast)){activeCast=undefined;bubble.hidden=true;}
   const candidates=activeCast?[activeCast]:visitCast.filter(person=>!heardCast.has(person.id)&&atChapter(person));
   if(!candidates.length){bubble.hidden=true;return;}
   const bounds=$('#world').getBoundingClientRect();
   const visible=candidates.flatMap(person=>{
    const hotspot=world?.hotspots.find(h=>h.id==='visit-cast:'+person.id);if(!world||!hotspot)return [];
    const screen=world.project(hotspot.position,hotspot.id);
    const framed=!!activeCast||(screen.x>=32&&screen.x<=bounds.width-32);
    return framed&&screen.visible&&screen.distance<=6&&world.hasHotspotSight(hotspot.position,hotspot.id)?[{person,hotspot,screen}]:[];
   });
   if(!visible.length){bubble.hidden=true;return;}
   const {person,hotspot,screen}=visible[0];
   if(!activeCast){
    activeCast=person;castBegan=now;heardCast.add(person.id);bubbleTitle.textContent=person.name;
    if(tourPlaying&&!world.exploringUnderworld&&!academicActive)castHoldUntil=now+9000;
   }
   const age=now-castBegan,lines=person.lines,index=age<4500?0:1;
   if(age>=9000){castHoldUntil=0;activeCast=undefined;bubble.hidden=true;return;}
   const words=lines[index].split(/\s+/),ageInLine=age-index*4500;
   const stringCount=Math.ceil(words.length/7),stringWidth=Math.ceil(words.length/stringCount),stringTime=4500/stringCount;
   const posInLine=reduced.matches?0:Math.min(stringCount-1,Math.floor(ageInLine/stringTime))*stringWidth;
   const shown=reduced.matches?words.length:Math.min(stringWidth,1+Math.floor((ageInLine%stringTime)/115));
   const line=words.slice(posInLine,posInLine+shown).join(' ');if(bubbleLine.textContent!==line)bubbleLine.textContent=line;
   bubble.hidden=false;bubble.dataset.speaker=hotspot.id;
   const width=bubble.offsetWidth,headX=bounds.left+screen.x;
   const preferredLeft=person.chapter==='street'&&innerWidth>=800?headX-width-45:headX-width/2;
   bubble.style.left=Math.max(12,Math.min(innerWidth-width-12,preferredLeft))+'px';
   bubble.style.top=Math.max(65,Math.min(innerHeight-bubble.offsetHeight-78,bounds.top+screen.y-bubble.offsetHeight-12))+'px';
  }
  const homeOfferingExtras=new Set(['water','flowers','candles','skull']);
  world.onFrame(()=>{const hudNow=performance.now();if(hudNow-lastHudFrame<42&&hotspotLayoutAt!==0)return;lastHudFrame=hudNow;updateVisitCastBubble(hudNow);syncSkyFlight();if(theatreArrivalPending){if(!world!.exploringUnderworld)theatreArrivalPending=false;else if(world!.escortStatus().arrived){theatreArrivalPending=false;enterOtherWorld('concert',true,true);announce('You have arrived at the Grand Opera Auditorium.');}else if(!world!.followingEscort)theatreArrivalPending=false;}bridgeCaption.hidden=!(ending&&world!.isReleasing);if(!bridgeCaption.hidden){const phase=$('#world').dataset.worldOfTheDead,caption=phase==='crossing'?'Across the marigold bridge':phase==='escort'||phase==='concert'?'A remembered life welcomes you':phase==='received'?'The Land of the Dead · a city of remembered lives':'Carry a light for someone you remember';if(bridgeCaption.textContent!==caption)bridgeCaption.textContent=caption;}updateWalkedPlace();persistVisit();refreshCityAudio();syncEscortTracker();syncContextAction();if(studyGameMode){project.sync();studyUI.sync();}
    else if(!academicActive&&!classroomLessons?.open){
      studyUI.hideDetails();
      const nearby=exploring&&!world!.exploringUnderworld&&!world!.studying&&
        !dialog.open&&!checkpoint.open&&!cdModal.open&&!ps5Modal.open&&!ending?world!.studyNearby(true):null;
      studyUI.nearby(nearby,!nearby);
    }
    fieldQuestions.update(null,true);const stop=stops.find(s=>s.id===currentChapter);guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:!!world!.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||cdModal.open||ps5Modal.open||document.hidden,now:performance.now()});const releasing=world!.isReleasing;if(lastLanternPlaying!==releasing){lastLanternPlaying=releasing;experience.classList.toggle('lantern-playing',releasing);}const showHotspots=!world!.skyFlightActive&&!world!.followingEscort&&directVisitTimer===undefined&&!world!.studying&&!readingMode&&!dialog.open&&!checkpoint.open&&!cdModal.open&&!ps5Modal.open&&playroomTvPanel.hidden&&!releasing&&(progress>.23||world!.exploringUnderworld);if(showHotspots){refreshHotspotLayout();
    const afterlife=world!.exploringUnderworld,eye=world!.camera.position,focused=document.activeElement;
    const projected=hotspotButtons.map(({h,button,width,height})=>{
     const range=hotspotRange(h.id);
     const chapterMatch=h.chapter==='underworld'?afterlife:(h.chapter==='any'||currentChapter===h.chapter||exploring||afterlife);
     const homeExtra=homeOfferingExtras.has(h.id)&&!afterlife&&focused!==button;
     if(!chapterMatch||(!bubble.hidden&&bubble.dataset.speaker===h.id)||(homeExtra&&!exploring)||
      !hotspotInViewingArea(h.id,afterlife,eye.x)||(h.id!=='afterlife-alebrije'&&eye.distanceToSquared(h.position)>=range*range)){
      return {x:0,y:0,distance:Infinity,width,height,focused:false,eligible:false};
     }
     // The guardian uses a moving scene anchor; all other labels have static anchors.
     const pt=world!.project(h.position,h.id);
     return {...pt,width,height,focused:focused===button,eligible:(!homeExtra||pt.distance<2.6)&&pt.visible&&pt.distance<range&&world!.hasHotspotSight(h.position,h.id)};
    });
    const needed=projected.flatMap((item,i)=>item.eligible&&!item.width?[i]:[]);
    measureHotspots(needed);
    for(const i of needed){const info=hotspotButtons[i];projected[i].width=info.width;projected[i].height=info.height;projected[i].eligible=info.width>0;}
    const stageBounds=world!.theatreViewBounds();const placed=placeHotspots(projected,{width:$('#world').clientWidth,height:$('#world').clientHeight},[...hotspotPanels,...stageBounds],8,stageBounds.length>0||(!world!.exploringUnderworld&&currentChapter==='home'));hotspotButtons.forEach(({button},i)=>{const pt=placed.get(i),shown=!!pt;if(button.hidden===shown)button.hidden=!shown;if(pt){const x=`${pt.x}px`,y=`${pt.y}px`;if(button.style.left!==x)button.style.left=x;if(button.style.top!==y)button.style.top=y;}});}else{for(const {button} of hotspotButtons)if(!button.hidden)button.hidden=true;}});
  const sizeRail=()=>{railSpan=Math.max(32000,route.length*TRAVEL.pixelsPerMeter)+innerHeight;rail.style.height=`${railSpan}px`;};sizeRail();
  timeline=gsap.timeline({scrollTrigger:{trigger:rail,start:'top top',end:'bottom bottom',scrub:true},onUpdate:()=>{if(world?.studying||world?.exploringUnderworld||fieldQuestions.active||tourPlaying||heldTravel.size||manualUntil||ending||exploring||readingMode||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||academicActive||classroomLessons?.open||performance.now()<programmaticScrollUntil)return;desiredDistance=Math.max(0,Math.min(route.length,Math.max(travel.distance-1,Math.min(travel.distance+1,narrative.distance))));manualUntil=performance.now()+110;}});
  timeline.fromTo(narrative,{distance:0},{distance:route.length,duration:1,ease:'none',immediateRender:true},0);stops.forEach(s=>timeline!.addLabel(s.id,route.distanceAt(s.progress)/route.length));
  inputObserver=Observer.create({target:window,type:'wheel,touch',preventDefault:true,allowClicks:true,lockAxis:true,ignore:'dialog,#entry-stage,#town-gate,#reading,#world-study,#inspect-discovery,#host-story,#bottom-dock-shell,#visit-dock,#dock-more,#visit-tools,#presenter-panel,#escort-tracker,#checkpoint-hud,#concert-player,#touch-controls,#sky-flight-controls,input,textarea,select,.journey-stops',onStopDelay:.09,onStop:()=>{if(manualUntil&&!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onRelease:()=>{if(!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onChangeY:self=>{
    if(townEntry||districtTour||academicActive||classroomLessons?.open||fieldQuestions.active||world?.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||world?.exploringUnderworld)return;if(hostUI.open)cancelHostStory();const delta=self.event.type==='wheel'?self.deltaY:-self.deltaY;if(Math.abs(delta)<2)return;if(progress>.9995&&delta>0){finishJourney();return;}pauseTour();heldTravel.clear();manualUntil=performance.now()+110;gsap.killTweensOf(window);arrival=undefined;
    desiredDistance=Math.max(0,Math.min(route.length,scrollIntent(travel.distance,desiredDistance,delta*tourSpeed)));scrollWindowTo(scrollForDistance(desiredDistance));ScrollTrigger.update();
  }});
  gsap.ticker.add(advanceJourney);
  window.addEventListener('resize',()=>{hotspotLayoutAt=0;if(readingMode)return;const desired=desiredDistance;sizeRail();ScrollTrigger.refresh();scrollWindowTo(scrollForDistance(desired));ScrollTrigger.update();});
  if(readingMode){world.setPaused(true);inputObserver.disable();timeline.scrollTrigger?.disable(false);}else{scrollWindowTo(0);ScrollTrigger.refresh();}
  worldAvailable=true;
  syncChapter(true);
  experience.setAttribute('aria-busy','false');
  document.querySelectorAll<HTMLButtonElement>('.intro-actions button,#tour-play').forEach(button=>button.disabled=false);
  $('#loading').hidden=true;
  host.classList.remove('world-cover');
  if(new URLSearchParams(location.search).has('qa'))(window as unknown as {__world:unknown}).__world=world;
  const usableAt=performance.now();
  recordVisitPhase(host,'controls',controlsStarted,usableAt);
  recordVisitPhase(host,'launch',launchStarted,usableAt);
  return true;
 }catch(error){startupFailure=error instanceof Error?error.name+': '+error.message:String(error);worldFailed=true;worldAvailable=false;experience.setAttribute('aria-busy','false');console.error('3D initialization failed',error);toggleRead(true,false);worldError('The 3D journey could not start in this browser. The reading view is ready. Open Places & Settings for startup details.');$<HTMLButtonElement>('#return-world').disabled=true;$('#return-world').textContent='3D unavailable for this visit';$('#loading').hidden=true;return false;}
}
if(threeDisabled||reduced.matches||location.hash==='#read'){
 experience.setAttribute('aria-busy','false');toggleRead(true,false);$('#loading').hidden=true;
 if(threeDisabled)disableWorldEntries('3D is disabled for this visit');
}
reduced.addEventListener('change',e=>{
 ambient=!e.matches&&(savedVisit?.settings.motion??true);world?.setMotion(ambient);
 if(e.matches&&academicActive&&academicTarget!==undefined)beginAcademicStation(true);
});
document.addEventListener('visibilitychange',()=>{if(townEntry)townEntry.lastTick=undefined;if(document.hidden){cityAudio.silenceScenicCue();clearTouch();musicLibrary.stopExternal();stopFilmMusic();heldTravel.clear();manualUntil=0;if(!tourPlaying&&!afterlifeAutoTour&&!districtTour&&!townEntry)stopTravel();cancelHostStory();}refreshCityAudio();});
window.addEventListener('pagehide',e=>{scenicSoundtrack.stop();if(lanternRaceSession){const race=lanternRaceSession;academicActive=false;directLanternRace=false;race.close();}musicLibrary.stopExternal();readingMotion.leave();stopFilmMusic();stopConcertMusic();cancelHostStory();if(e.persisted)return;inputObserver?.kill();gsap.ticker.remove(advanceJourney);timeline?.scrollTrigger?.kill();timeline?.kill();world?.dispose();cityAudio.dispose();});

// Inspect the actual scene pose and media clock without granting write access to the world.
Object.defineProperty(window,'tourStatus',{value:()=>{
 const host=$('#world'),afterlife=!!world?.exploringUnderworld;
 const stop=afterlife?underworldDest:currentChapter;
 const stopIndex=afterlife?underworldOrder.indexOf(underworldDest):stops.findIndex(place=>place.id===currentChapter);
 const audio=document.querySelector<HTMLAudioElement>('#scenic-soundtrack-audio');
 return {
  stop,stopIndex:stopIndex<0?null:stopIndex+1,
  scenicPaused:scenicSession?scenicSessionPaused:null,
  scenePaused:world?host.dataset.paused==='true':null,
  distanceMeters:afterlife?afterlifeTravel.distance:travel.distance,
  camera:world?.camera.position.toArray()??null,
  soundtrack:audio?{url:audio.currentSrc||audio.src,paused:audio.paused,seconds:audio.currentTime,readyState:audio.readyState}:null,
  soundtrackError:host.dataset.scenicMusicError?{message:host.dataset.scenicMusicError,url:host.dataset.scenicMusicErrorSource}:null,
 };
}});
const entryParams=new URLSearchParams(location.search),requestedStudio=entryParams.get('studio');
if(requestedStudio==='fr'||requestedStudio==='de')queueMicrotask(()=>project.languages(requestedStudio));
else if(!presenterWindow&&entryParams.get('dde')==='journal')queueMicrotask(()=>openDetail('invitation-brochure'));
else if(!presenterWindow&&entryParams.get('dde')==='race')queueMicrotask(()=>void launchDirectLanternRace());
else if(!presenterWindow&&entryParams.get('dde')==='math')queueMicrotask(()=>void openPs5Game($('#enter-world-game'),true));

function persistVisitSettings(){const value=savedVisit??{version:1,world:'living',checkpoint:'street',discovered:[]};saveCurrentVisit({...value,settings:{quality,motion:ambient,challenges:studyGameMode}});}
document.addEventListener('change',e=>{if(['quality','dock-quality'].includes((e.target as HTMLElement).id))persistVisitSettings();});
document.addEventListener('click',e=>{if(['dock-motion','motion-toggle'].includes((e.target as HTMLElement).closest('button')?.id||''))persistVisitSettings();});
