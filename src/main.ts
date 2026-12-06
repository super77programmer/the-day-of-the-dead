/// <reference types="vite/client" />
import {CAST} from './academics/cast.mjs';
import {atlasHTML,bindAtlas} from './world-atlas';
import {classroomArrival} from './academics/arrival.mjs';
import {advanceAfterlifeTour,rejoinAfterlifeTour} from './world/afterlife-layout.mjs';
import {disableWorldDestinations,restoreDrawerFocus,createWorldRetryButton} from './world-entry-ui.mjs';
declare const __APP_BUILD__:string;
const buildStamp='Build '+__APP_BUILD__;
const germanBonusFilm='/project/interviews/german-bonus-final-d8aad342.mp4';
import {bindCinemaFilm} from './cinema-film';
import {placeHotspots,hotspotInViewingArea} from './hotspot-layout.mjs';
import {createCrossingAudioPause} from './crossing-audio-pause.mjs';
import {createAfterlifeJourney,afterlifeStopOrder} from './afterlife-journey.mjs';
import {createSiteMenu,saveMode} from './academics/site-menu';
import {plazaBandSound} from './world/plaza-band-settings';
import {readVisit,writeVisit,normaliseVisit,checkpointForPosition,directPlaceForCheckpoint} from './visit-checkpoint.mjs';
import {createLocalMediaLibrary} from './local-media';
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
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ScrollToPlugin} from 'gsap/ScrollToPlugin';
import {Observer} from 'gsap/Observer';
import {offerings,regions,activities} from './content';
import {readMemory,saveMemory,clearMemory} from './memories.mjs';
import {chapterAt,journeyPose,stops,adjacentStop} from './world/journey.mjs';
import {afterlifeStops,afterlifePose,afterlifeChapterAt} from './world/afterlife-layout.mjs';
import {createRouteMeasure,advanceTravel,advanceSchoolRail,advanceManualTravel,scrollIntent,TRAVEL} from './world/travel.mjs';
import {checkpoints} from './world/checkpoints';
import {hostStories} from './guide-stories';
import {groupRoster} from './academics/data.mjs';
import {classCastAt,classCastById,classPlayer} from './class-cast.mjs';
import {npcConversationHTML,bindNpcConversation} from './npc-conversation-ui';
import {createClassEncounter} from './class-encounter-ui';
import {classEncounters} from './class-encounters.mjs';
import {renderReadingGuide,initializeReadingGuide} from './reading-guide';
import {createGuideTour} from './guide-tour.mjs';
import {createCityAudio} from './city-audio';
import {createMusicLibrary} from './music-library';
import {concertEmbedUrl,concertSongs,musicTracks} from './music-scores.mjs';
import {nightPlaces} from './world/night-locations.mjs';
import {createHostStoryUI} from './host-story-ui';
import {documentedEventsHTML} from './documented-events';
import {createTourPlayback,guidedCheckpointIndex} from './tour-playback.mjs';
import {createTourSession,TOUR_PHASE} from './tour2/session.mjs';
import {CELEBRATION,framingScale} from './tour2/choreography.mjs';
import {touchMotion} from './explore-input.mjs';
import {createVisitControls} from './visit-controls';
import {exhibitById} from './world-learning-data.mjs';
import {trailTasks} from './learning-trail.mjs';
import {createWorldStudyUI,learningCollectionHTML} from './world-study-ui';
import {createProjectController} from './project-adventure';
import type {Ps5RacingSession} from './ps5-racing-game';
import {classroomRoute,requiredClassroomRoute,createClassroomProgress} from './academics/classroom-route.mjs';
import {resolveAcademicRunnerURL} from './runner-tour-gate.mjs';
import type {ClassroomStation} from './academics/classroom.lessons';
import './academics/classroom.css';
import {createReadingMotion} from './reading-motion';
import {presentationTopics,presentationTopicFor} from './presentation-notes';
import {createShadowPacer} from './tour2/film-budget.mjs';
import {createAcademicTourFlow} from './academic-tour-flow.mjs';
import {tour2Stops,tour2StopById} from './tour2/stops';
import {createInteractionSystem,createInteractionInput,createDriveModel} from './interact/system.mjs';
import './immersive-controls.css';
import './reading-editorial.css';
import './minimal-visit.css';
import './video-mode.css';
import type {World} from './world/runtime';
import type {createNightOfMemoriesApp} from './adventure/ui';
gsap.registerPlugin(ScrollTrigger,ScrollToPlugin,Observer);
const qaParams=new URLSearchParams(location.search);
const icon=(name:string)=>{
  const paths:Record<string,string>={arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',book:'<path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',flower:'<path d="M12 9c-5-8-11-1-5 3-9 3-3 11 2 5 1 9 10 6 7 0 8 1 9-8 1-8 3-8-5-11-5 0Z"/><circle cx="12" cy="13" r="2"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'};
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??paths.flower}</svg>`;
};
const escHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]!));
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<a class="skip-link" href="#reading-title">Skip to the reading view</a>
<div id="mode-chooser" class="mode-chooser" tabindex="-1" role="dialog" aria-modal="true" aria-label="Choose how to explore the project">
 <div class="chooser-card">
  <p class="chooser-kicker">Día de Muertos</p>
  <h1><span>Paths of</span><em>Remembrance</em></h1>
  <p class="chooser-lead">On Día de Muertos, families remember loved ones with photos, flowers, food and stories. Follow Lucía from an empty frame to the lantern-lit Grand Opera.</p>
  <nav class="mode-list" aria-label="Choose a mode">
   <button type="button" data-mode="academic-tour" class="mode-btn" aria-pressed="true">
    <strong>Academic Tour</strong><span class="mode-desc">Walk all 24 town stops, visit the school exhibits and cross to the Grand Opera.</span>
   </button>
   <button type="button" data-mode="free-roam" class="mode-btn">
    <strong>Free Roam</strong>
   </button>
   <button type="button" data-mode="data-files" class="mode-btn">
    <strong>Classroom &amp; destinations</strong>
   </button>
  </nav>
  <div class="chooser-options">
   <button type="button" id="chooser-cinema" class="quiet-button">Watch videos</button>
   <label><input type="checkbox" id="chooser-lighter"> Lighter graphics</label>
  </div>
  <div class="chooser-students" aria-label="Class 10E Group 2 students">
   <p>Made by Class 10E Group 2</p>
   <ul class="student-list">${groupRoster.map(s=>`<li>${escHtml(s.name)}</li>`).join('')}</ul>
  </div>
 </div>
</div>
<div id="data-files" role="region" aria-label="Data / Files" hidden>
 <div class="dfiles-frame">
  <header class="dfiles-header">
   <h1 class="dfiles-title">Data / Files</h1>
   <button id="dfiles-close" class="dfiles-close" aria-label="Close Data / Files">✕</button>
   <p class="dfiles-lead">Project files, PDFs and videos by subject · downloads · no 3D needed</p>
   <div class="dfiles-jump"><a href="#df-math">Maths</a><a href="#df-english">English</a><a href="#df-social">Social Studies</a><a href="#df-french">French</a><a href="#df-german">German</a><a href="#df-ict">ICT</a><a href="#df-bio-chem">Biology &amp; Chemistry</a></div>
  </header>
  <div class="dfiles-shell"></div>
 </div>
</div>
<div id="world" class="world world-cover" aria-hidden="true"></div><div class="world-shade" aria-hidden="true"></div>
<div id="tour2-hud"></div>
<div id="journey-rail" aria-hidden="true"></div>
<div id="experience" data-chapter="threshold" aria-busy="false">
 <header class="world-header"><a class="wordmark" href="#threshold" aria-label="Día de Muertos, return to the entrance">${icon('flower')}<span>Día de<br>Muertos</span></a><nav aria-label="Experience controls"><button id="guide-button" class="quiet-button" aria-label="Toggle the arrival guide" aria-pressed="false">${icon('compass')}<span>Guide</span></button><button id="read-button" class="quiet-button">${icon('book')}<span>Read</span></button><button id="menu-button" class="quiet-button">${icon('menu')}<span>Worlds</span></button></nav></header>
 <section class="entry-welcome" aria-label="Class 10E project">
  <p class="entry-kicker">Class 10E · Group 2 · Integrated project</p><h1>Paths of<br>Remembrance</h1>
  <p>A town built around one story. Choose how to walk through it.</p>
 </section>
 <p id="class-player-badge"><span>Playing as</span> ${escHtml(classPlayer.name)} · ${classPlayer.role}</p>
 <aside id="presenter-panel" hidden aria-label="Live presentation notes"></aside>
 <div id="escort-tracker" hidden role="status" aria-live="polite"><span id="escort-status-text">🏮 Lantern entering the World of the Dead</span><details class="escort-options"><summary>Opera &amp; Tour</summary><div class="escort-actions"><button id="escort-auto-tour" type="button">▶ World of the Dead Tour</button><button id="escort-follow" type="button">Follow Loved One</button><button type="button" data-uw-jump="sky-overlook">El Mirador</button><button type="button" data-uw-jump="spirit-street">Calle de los Espíritus</button><button type="button" data-uw-jump="foyer">Grand Entrance</button><button type="button" data-uw-jump="concert">Opera Parterre</button><button type="button" data-uw-jump="upper-galleries">Highest Galleries</button><button type="button" data-uw-jump="sky-crown">Sky Crown Belvedere</button><button id="escort-replay" type="button">Replay Walk</button><button id="sky-flight-start" type="button">Fly above the Opera</button><p id="sky-flight-message" hidden role="status" aria-live="polite"></p></div></details></div>
 <section id="sky-flight-controls" hidden aria-label="Flying tour controls"><span id="sky-flight-status" role="status" aria-live="polite" aria-atomic="true">Flying above the city</span><button id="sky-flight-pause" type="button" aria-pressed="false">Pause and look around</button><button id="sky-flight-end" type="button">Return to walking</button><p>Pause to look around: drag the view or use the arrow keys.</p></section>
 <button id="interact-chip" hidden type="button"></button>
 <button id="playroom-cd-chip" hidden type="button">Inspect game disc</button>
 <button id="altar-objects" hidden type="button">Explore ofrenda objects</button>
 <section class="chapter-caption" aria-live="polite" aria-atomic="true"><h1 id="chapter-title">Follow the light.</h1><p id="chapter-description"></p><p id="academic-guide-line" hidden></p><button id="chapter-action" class="text-link" hidden></button><button id="academic-next-room" type="button" class="text-link" hidden>Continue to the family neighborhood</button><button id="hear-host" class="text-link" hidden aria-controls="host-story">Hear the host ${icon('book')}</button></section>
 <p class="sr-only" lang="en">Welcome to the Day of the Dead. <span lang="es">Bienvenidos al Día de Muertos.</span></p>
 <div id="hotspots" class="hotspots"></div>
 <div class="journey-footer"><button id="previous" class="round-button" aria-label="Previous place">${icon('back')}</button><div class="tour-controls"><button id="tour-play" aria-pressed="false" disabled>Tour</button><label>Speed <select id="tour-speed"><option value="1">1×</option><option value="1.8" selected>1.8×</option><option value="2.5">2.5×</option><option value="3">3×</option></select></label></div><div class="journey-position"><span id="place-name">The threshold</span><div class="journey-stops" aria-label="Places in the journey">${stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id==='threshold'?' aria-current="step"':''}><span></span></button>`).join('')}</div></div><button id="next" class="round-button" aria-label="Enter the neighborhood">${icon('arrow')}</button></div>
 <div class="movement-tools"><button id="explore" type="button" class="quiet-button" hidden>${icon('compass')}<span>Explore</span></button><button id="music-button" type="button" class="quiet-button" aria-pressed="false" aria-label="Original music"><span aria-hidden="true">♪</span><span>Music</span></button><select id="dock-track" aria-label="Original soundtrack"><option value="auto">Auto (by place)</option>${musicTracks.map(t=>`<option value="${t.id}">${t.title}</option>`).join('')}</select><button id="sound-library" type="button" class="quiet-button" aria-haspopup="dialog" aria-controls="drawer" aria-label="Listening room: volume and original music">Listening room</button><button id="present-button" type="button" class="quiet-button" aria-label="Toggle presentation notes" aria-pressed="false" aria-controls="presenter-panel">Notes</button><button id="dock-motion" type="button" class="quiet-button" aria-pressed="true">Motion: On</button><select id="dock-quality" aria-label="3D quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select><button id="film-music" type="button" class="quiet-button">♫ Godfather</button><button id="concert-music" type="button" class="quiet-button" aria-pressed="false">♪ Soundtrack</button><button id="other-world-button" type="button" class="quiet-button">✨ Other World</button><span id="movement-hint">Scroll to follow the light</span></div>
 <div id="touch-controls" hidden aria-label="Walking controls"><button data-walk="left" aria-label="Turn left">${icon('back')}</button><div><button data-walk="forward" aria-label="Walk forward">${icon('arrow')}</button><button data-walk="back" aria-label="Walk backward">${icon('back')}</button></div><button data-walk="right" aria-label="Turn right">${icon('arrow')}</button></div>

 <section id="classroom-progress" hidden aria-label="Academic journey progress">
  <p id="classroom-progress-label" role="status" aria-live="polite" aria-atomic="true"></p><button type="button" id="leave-classroom">Leave tour</button>
  <progress id="classroom-progress-meter" aria-label="Academic stations completed"></progress>
 </section>
 <button id="finish-journey" class="primary-button" hidden>Cross the Marigold Bridge ${icon('arrow')}</button>
 <button id="skip-finale" class="quiet-button" hidden>Skip crossing</button>
 <button id="exit-underworld" class="quiet-button" hidden>← Living World</button>
 <div id="checkpoint-hud" hidden role="navigation" aria-label="World checkpoints"><button id="cp-prev" type="button" aria-label="Previous checkpoint">‹</button><button id="cp-label" type="button" title="View all checkpoints">1/${stops.length}</button><button id="cp-next" type="button" aria-label="Next checkpoint">›</button></div>
 <section id="farewell" hidden aria-labelledby="farewell-title" tabindex="-1"><h2 id="farewell-title">Welcome to the World of the Dead.</h2><p class="sr-only" lang="es">Gracias por acompañarnos.</p><p>Your lantern has reached the Arrival Terrace. Meet your remembered companion and walk together into the Grand Opera.</p><div><button id="farewell-underworld" class="primary-button">Enter Grand Opera &amp; World of the Dead ${icon('compass')}</button><button id="farewell-replay" class="quiet-button">Begin again ${icon('arrow')}</button><button id="farewell-garden" class="text-link">Return to the memorial</button></div></section>
</div>
<div id="film-player" class="background-soundtrack" hidden aria-hidden="true"><div id="film-frame"></div></div>
<div id="concert-player" class="concert-dock-player minimized" hidden role="region" aria-label="Local soundtrack player"><div class="concert-player-bar"><span id="concert-player-title">♫ Track 1</span><div><button id="concert-quick-play" type="button" aria-label="Pause soundtrack" aria-pressed="true">Pause</button><button id="concert-next" type="button" title="Switch Track 1 / Track 2" aria-label="Next track">⏭</button><a id="concert-youtube-link" href="https://youtu.be/S2eXKEOw1BU" target="_blank" rel="noopener" aria-label="Open the artist’s original page">↗</a><button id="concert-player-toggle" type="button" aria-expanded="false" aria-label="Expand player">▴</button><button id="concert-player-close" type="button" aria-label="Stop soundtrack">×</button></div></div><div id="concert-frame"></div></div>
<div id="loading" role="status" aria-live="polite" hidden><span class="loading-spin" aria-hidden="true"></span><span class="loading-label">Preparing the town…</span><span class="loading-detail"></span></div>
<small id="build-id" aria-hidden="true">${buildStamp}</small>
<div id="world-error" hidden role="status" aria-live="polite"><p></p><button id="error-read" type="button">Continue in the reading view</button><button id="reload" type="button">Reload 3D</button></div>
<div id="render-error" hidden role="status" aria-live="polite"><p id="render-error-msg"></p><button id="render-error-retry" type="button">Retry 3D</button><button id="render-error-files" type="button">Open Data / Files</button><button id="render-error-read" type="button">Continue in the reading view</button></div>
<main id="reading" class="culture-guide" hidden></main>
<dialog id="drawer" aria-labelledby="drawer-title"><button class="drawer-close round-button" aria-label="Close details">${icon('close')}</button><div id="drawer-content"></div></dialog>
<dialog id="checkpoint" aria-labelledby="checkpoint-title"><button id="checkpoint-close" class="round-button" aria-label="Close this story">${icon('close')}</button><div id="checkpoint-content"></div></dialog>
<dialog id="ps5-modal" aria-label="PS5 Sunset Drive 3D Racing Mini-Game"><div id="ps5-mount"></div></dialog>
<dialog id="cd-inspect-modal" aria-label="Game disc cover and case"><div id="cd-inspect-mount"></div></dialog>
<dialog id="class-encounter" aria-labelledby="class-encounter-title">
 <div class="class-encounter-top"><p data-cast-speaker></p><span data-cast-step aria-label="Lines in this scene"></span></div>
 <h2 id="class-encounter-title" data-cast-title></h2>
 <div class="cast-accessible-line" aria-live="polite" aria-atomic="true"><p data-cast-caption></p><p data-cast-translation hidden></p></div>
 <aside class="cast-speech-bubble" data-cast-bubble aria-hidden="true" hidden><span class="cast-bubble-name">Karim Mokhles</span><p data-cast-bubble-text></p></aside>
 <div class="class-encounter-actions"><button type="button" class="hub-btn is-primary" data-cast-next>Continue tour</button><button type="button" class="hub-btn" data-cast-skip>Skip scene</button><button type="button" class="hub-btn" data-cast-full hidden>Read full line</button><button type="button" class="hub-btn" data-cast-voice hidden>Replay voice</button></div>
 <audio preload="none"></audio>
</dialog>
<dialog id="academic-theater-modal" aria-label="Academic Tour theater — films">
 <button type="button" class="drawer-close round-button" id="theater-close" aria-label="Continue to project video">✕</button>
 <div class="academic-cinema">
  <p class="academic-cinema-intro">Watch the French interview or the German comic bonus film.</p>
  <div class="academic-cinema-grid">
   <section class="academic-cinema-card" aria-labelledby="cinema-french-title">
    <strong id="cinema-french-title">French interview</strong>
    <div class="academic-cinema-player" id="cinema-french-player">
     <video controls playsinline preload="none" data-poster="/project/interviews/fr.jpg" aria-label="French interview with captions"><source src="/project/interviews/fr.mp4" type="video/mp4"><track kind="captions" srclang="fr" label="Français" src="/project/interviews/fr.vtt"></video>
     <div class="academic-cinema-controls" data-film-controls hidden>
      <button type="button" data-film-play>Play</button>
      <input type="range" min="0" max="0" step="any" data-film-seek aria-label="Seek in the French interview" disabled>
      <output data-film-clock>0:00 / 0:00</output>
      <button type="button" data-film-mute>Mute</button>
      <button type="button" data-film-fullscreen>Full screen</button>
     </div>
     <p data-film-status role="status" hidden></p>
    </div>
    <p>Journalist&ndash;tourist interview, captioned in French.</p>
   </section>
   <section class="academic-cinema-card" aria-labelledby="cinema-german-title">
    <strong id="cinema-german-title">German comic and bonus film</strong>
    <a class="academic-cinema-comic" href="/academics/german-comic.jpg" target="_blank" rel="noopener" aria-label="Open the full-size German comic"><img data-src="/academics/german-comic.jpg" alt="Eine Zitrone f&uuml;r Oma German comic"></a>
    <p>${CAST.malek} &amp; ${CAST.karimMokhless}&rsquo; 8-panel comic &ldquo;Eine Zitrone f&uuml;r Oma&rdquo;.</p>
    <button type="button" class="hub-btn" id="theater-german-film">Watch the German comic bonus film</button>
   </section>
  </div>
  <section class="academic-cinema-player academic-cinema-card" id="cinema-german-player" aria-label="German comic bonus film" hidden>
   <strong>Eine Zitrone f&uuml;r Oma</strong>
   <video id="theater-german-video" controls playsinline preload="none" aria-label="German comic bonus film with captions"></video>
   <div class="academic-cinema-controls" data-film-controls hidden>
    <button type="button" data-film-play>Play</button>
    <input type="range" min="0" max="0" step="any" data-film-seek aria-label="Seek in the German comic bonus film" disabled>
    <output data-film-clock>0:00 / 0:00</output>
    <button type="button" data-film-mute>Mute</button>
    <button type="button" data-film-fullscreen>Full screen</button>
   </div>
   <p data-film-status role="status" hidden></p>
  </section>
  <div class="academic-cinema-footer">
   <button class="hub-btn" id="theater-group-film" type="button">Group film</button>
   <button type="button" class="hub-btn is-primary" id="theater-continue">Continue to project video</button>

  </div>
 </div>
</dialog>
<dialog id="academic-video-placeholder-modal" aria-label="Academic Tour closing — group video">
 <button type="button" class="drawer-close round-button" id="video-placeholder-close" aria-label="End Academic Tour">✕</button>
 <div class="group-film-card">
  <h2 id="group-film-title">Class 10E group film</h2>
  <p id="group-film-pending">The final group film is awaiting upload.</p>
  <video id="group-film-player" controls playsinline preload="none" hidden></video>
  <p style="color:#a8a098;font-size:13px;margin-top:10px"><a href="/project/video-script.pdf" target="_blank" rel="noopener">Read the group’s filming script</a></p>
  <button type="button" class="hub-btn is-primary" id="video-placeholder-done" style="margin-top:14px">End Academic Tour</button>
 </div>
</dialog>
<div id="lantern-message" hidden role="status" aria-live="polite" aria-atomic="true"></div><p id="announcement" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p>`;
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const classEncounter=createClassEncounter($<HTMLDialogElement>('#class-encounter'),{
 shot:(position,zoom)=>world?.frameClassEncounter(position,zoom),
 anchor:point=>{
  if(!world)return null;
  const p=world.project(world.camera.position.clone().fromArray(point));
  const bounds=$('#world').getBoundingClientRect();
  return p.visible?{x:bounds.left+p.x,y:bounds.top+p.y}:null;
 },
 restore:()=>world?.clearClassEncounterFrame(),
 canPlayVoice:()=>!storedMusicMuted(),
 changed:()=>{experience.classList.toggle('class-encounter-open',classEncounter.active);refreshCityAudio(true);},
});
const dialog=$<HTMLDialogElement>('#drawer'),content=$('#drawer-content'),experience=$('#experience'),rail=$('#journey-rail'),reading=$('#reading');
const ps5Modal=$<HTMLDialogElement>('#ps5-modal'),ps5Mount=$('#ps5-mount');
const cdModal=$<HTMLDialogElement>('#cd-inspect-modal'),cdMount=$('#cd-inspect-mount');
let ps5Session:Pick<Ps5RacingSession,'dispose'>|null=null,ps5ClosingAt=0,ps5ReturnFocus:HTMLElement|null=null;
let ps5OnClosed:(()=>void)|undefined;
let ps5Load=0;
// Only enable the new 3D route when a bridge-equipped build is supplied.
// Never auto-select the standalone Canvas prototype.
const configuredAcademicRunner=resolveAcademicRunnerURL(import.meta.env.VITE_ACADEMIC_RUNNER_URL,location.href);
let cdReturnFocus:HTMLElement|null=null;
let pendingDiscInsertion:{tourRun:number}|undefined;
function academicPlayroomPending(){return tourMode==='academic-tour'&&academicTour.stage==='rally';}
function openCdModal(opener?:HTMLElement){
 if(cdModal.open||ps5Modal.open||(tourMode==='academic-tour'&&pendingDiscInsertion?.tourRun===academicTour.runs))return;
 cdReturnFocus=opener??(document.activeElement instanceof HTMLElement?document.activeElement:null);
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 checkpointDelay?.kill();pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 world?.setPaused(true);
 cdMount.innerHTML=`<div class="cd-modal-shell"><header class="cd-modal-head"><div><p style="margin:0;font:700 11px 'Source Sans 3',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#a64d09">ICT · GIMP Cover &amp; Playroom 3D Disc</p><h2>Paths of Remembrance · Game CD</h2></div><button type="button" class="hub-btn" id="cd-close" aria-label="Close CD inspection">✕ Close</button></header><img class="cd-modal-disc" src="/project/game-disc.png" alt="Finished Paths of Remembrance game disc"><div class="cd-modal-stage"><figure class="cd-modal-card"><img src="/project/cd-front.png" alt="Front cover of Paths of Remembrance Game CD"><figcaption>Front Cover · 120 × 120 mm (300 ppi)</figcaption></figure><figure class="cd-modal-card"><img src="/project/cd-back.png" alt="Back inlay of Paths of Remembrance Game CD"><figcaption>Back Inlay &amp; Spines · 150 × 118 mm</figcaption></figure></div><div class="cd-modal-actions"><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="hub-btn" href="/project/cd-proof.pdf" download>Download CD Proof PDF ↓</a><button type="button" class="hub-btn" id="cd-read-ict">Open Full ICT Notes</button></div><button type="button" class="hub-btn is-primary" id="cd-insert-ps5">Insert CD &amp; open DDE 6 🎮</button></div></div>`;
 if(academicPlayroomPending()&&configuredAcademicRunner)cdMount.querySelector<HTMLButtonElement>('#cd-insert-ps5')!.textContent='Insert CD & play the 3D maths runner';
 if(academicPlayroomPending()){
  const exit=document.createElement('button');
  exit.type='button';exit.className='hub-btn';exit.textContent='Leave Academic Tour for Free Roam';
  exit.onclick=()=>{
   setTourMode('free-roam');cdModal.close();world?.setPaused(false);setExplore(true);
   announce('You left the Academic Tour; the maths activity was not marked complete.');
  };
  if(!configuredAcademicRunner){
   const skip=document.createElement('button');
   skip.type='button';skip.className='hub-btn';skip.textContent='Continue tour without the ICT game';
   skip.onclick=()=>{
    if(!academicPlayroomPending()||!academicTour.skipLegacyGame())return;
    guidedStopsSeen.add('playroom');cdModal.close();
    announce('ICT game skipped. No maths game completion was recorded.');
    resumeGuidedAcademic();
   };
   cdMount.querySelector('.cd-modal-actions')!.append(skip);
  }
  cdMount.querySelector('.cd-modal-actions')!.append(exit);
 }
 if(!cdModal.open)cdModal.showModal();
 cdMount.querySelector<HTMLButtonElement>('#cd-close')!.onclick=()=>cdModal.close();
 cdMount.querySelector<HTMLButtonElement>('#cd-read-ict')!.onclick=()=>{cdModal.close();void siteMenu?.openPanel({view:'read',subject:'ict'});};
 cdMount.querySelector<HTMLButtonElement>('#cd-insert-ps5')!.onclick=()=>{
  if(tourMode!=='academic-tour'){cdModal.close();openPs5Game();return;}
  if(pendingDiscInsertion?.tourRun===academicTour.runs)return;
  const ticket={tourRun:academicTour.runs};
  pendingDiscInsertion=ticket;
  cdModal.close();
  const start=()=>{
   if(pendingDiscInsertion!==ticket)return;
   pendingDiscInsertion=undefined;
   if(tourMode==='academic-tour'&&academicTour.runs===ticket.tourRun&&academicTour.stage==='rally')openAcademicTourDde6($('#playroom-cd-chip'));
  };
  const animate=!!world&&ambient&&!reduced.matches;
  world?.insertPlayroomDisc(animate);
  if(animate){
   announce('Inserting the game disc.');
   window.setTimeout(start,1050);
  }else start();
 };
}
function openAcademicTourDde6(opener?:HTMLElement|null){
 if(academicTour.stage!=='rally'){void openPs5Game(opener,true);return;}
 const run=academicTour.runs;
 let completed=false;
 void openPs5Game(opener,true,{
  runner:true,
  complete:()=>{if(completed||academicTour.runs!==run||academicTour.stage!=='rally')return;completed=true;academicBridgeDone=true;world?.triggerRallyFireworks();closePs5Game();},
  closed:()=>{
   if(tourMode!=='academic-tour'||academicTour.runs!==run||academicTour.stage!=='rally')return;
   if(!completed){world?.resetPlayroomDisc();openCdModal($('#playroom-cd-chip'));return;}
   finishGuidedPlayroom();
  },
 });
}
// Stage order and the finale decision live in src/academic-tour-flow.mjs (see the Game CD contract).
function advanceAcademicTour(){
 const step=academicTour.advance();
 if(step.next==='theater')openTheaterModal();
 else if(step.next==='video')openGroupVideoPlaceholder();
 else if(step.next==='finale')void showAcademicTourFinale();
}
// The thank-you screen: the academic summary, reached only after the video stop (the final required stop).
async function showAcademicTourFinale(afterlifeOnly=false){
 announce('Academic Tour complete — thank you for joining the Class 10E journey.');
 try{await loadClassroom();}catch{return;}
 if(!classroomLessons)return;
 world?.setPaused(true);
 classroomLessons.summary(afterlifeOnly?typedAfterlifeStops.length:stops.length,{
  restart:()=>{classroomLessons?.close(false);world?.setPaused(false);startAcademicTour();},
  presentation:()=>{classroomLessons?.close(false);academicTour.exit();world?.setPaused(false);void siteMenu?.openPanel({view:'guide'});},
  film:()=>{classroomLessons?.close(false);openGroupVideoPlaceholder(true,afterlifeOnly);},
  leave:()=>{classroomLessons?.close(false);academicTour.exit();world?.setPaused(false);if(!world?.exploringUnderworld)setExplore(true);announce('Back to walking. The Academic Tour is complete; you can start it again from the menu.');},
  exit:()=>{classroomLessons?.close(false);academicTour.exit();world?.setPaused(false);leaveClassroom(false);setTourMode(null);hideWorldShell();announce('Thank you for walking the Academic Tour. Choose a visit to continue.');},
 },{intro:afterlifeOnly?'You’ve reached the end of the World of the Dead tour.':'You visited the town exhibits and reached the Grand Opera.'});
}

cdModal.addEventListener('click',e=>{if(e.target===cdModal)cdModal.close();});
function openTheaterModal(onContinue:()=>void = advanceAcademicTour){
  const m=$<HTMLDialogElement>('#academic-theater-modal')!;
  const frenchFilm=m.querySelector<HTMLVideoElement>('video[data-poster]')!;
  frenchFilm.poster=frenchFilm.dataset.poster!;
  const comic=m.querySelector<HTMLImageElement>('img[data-src]')!;
  comic.src=comic.dataset.src!;
  world?.setPaused(true);
  const germanFilmBtn=m.querySelector<HTMLButtonElement>('#theater-german-film')!;
  const continueBtn=m.querySelector<HTMLButtonElement>('#theater-continue')!;
  const closeBtn=m.querySelector<HTMLButtonElement>('#theater-close')!;
  const previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  germanFilmBtn.onclick=()=>{
    const player=m.querySelector<HTMLElement>('#cinema-german-player')!;
    const video=player.querySelector('video')!;
    if(!video.getAttribute('src'))video.src=germanBonusFilm;
    player.hidden=false;
    player.querySelector<HTMLButtonElement>('[data-film-play]')!.focus();
  };
  const finish=()=>{
    m.querySelectorAll('video').forEach(video=>video.pause());
    m.close();
    refreshCityAudio(true);
    onContinue();
    restoreDrawerFocus(previousFocus,document);
  };
  continueBtn.textContent=tourMode==='academic-tour'?'Continue tour':'Close cinema';
  closeBtn.setAttribute('aria-label',continueBtn.textContent);
  continueBtn.onclick=finish;
  closeBtn.onclick=finish;
  const groupFilmBtn=$<HTMLButtonElement>('#theater-group-film');
  groupFilmBtn.hidden=tourMode==='academic-tour';
  groupFilmBtn.onclick=()=>{
   m.querySelectorAll('video').forEach(video=>video.pause());m.close();
   openGroupVideoPlaceholder(true,false,()=>openTheaterModal(onContinue));
  };
  m.oncancel=event=>{event.preventDefault();if(tourMode!=='academic-tour')finish();};
  m.showModal();
  refreshCityAudio(true);
}
bindCinemaFilm($('#cinema-french-player'));
bindCinemaFilm($('#cinema-german-player'),'German comic bonus film');
$('#chooser-cinema').onclick=()=>openTheaterModal(()=>undefined);
function openGroupVideoPlaceholder(standalone=false,afterlifeOnly=false,onClose?:()=>void){
  const m=$<HTMLDialogElement>('#academic-video-placeholder-modal')!;
  world?.setPaused(true);
  const closeBtn=m.querySelector<HTMLButtonElement>('#video-placeholder-close')!;
  const doneBtn=m.querySelector<HTMLButtonElement>('#video-placeholder-done')!;
  const video=$<HTMLVideoElement>('#group-film-player');
  const pending=$('#group-film-pending');
  const source=import.meta.env.VITE_GROUP_FILM_URL;
  if(source&&!video.getAttribute('src')){
   video.src=source;video.hidden=false;pending.hidden=true;
   video.onerror=()=>{video.hidden=true;pending.hidden=false;pending.textContent='The group film could not be loaded.';};
  }
  doneBtn.textContent=onClose?'Back to cinema':standalone?'Back to tour summary':'End Academic Tour';
  const finish=()=>{
   video.pause();m.close();refreshCityAudio(true);
   if(onClose)onClose();else if(standalone)void showAcademicTourFinale(afterlifeOnly);else advanceAcademicTour();
  };
  closeBtn.onclick=finish;
  doneBtn.onclick=finish;
  m.oncancel=event=>{event.preventDefault();if(tourMode!=='academic-tour')finish();};
  m.showModal();refreshCityAudio(true);
}
cdModal.addEventListener('close',()=>{
 world?.setPaused(readingMode||dialog.open||checkpoint.open||ps5Modal.open||classroomReadingPaused());
 if(!readingMode&&!academicActive&&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!exploring&&!world?.exploringUnderworld&&!ending)inputObserver?.enable();
 if(!ps5Modal.open)restoreDrawerFocus(cdReturnFocus,document);
 cdReturnFocus=null;refreshCityAudio();
});
function cleanupPs5Game(){
 if(ps5Modal.open)return;
 ps5Load++;
 ps5ClosingAt=performance.now();
 ps5Session?.dispose();ps5Session=null;
 ps5Mount.replaceChildren();
 document.body.classList.remove('ps5-open');
 ps5Modal.classList.remove('academic-runner-open');
 ps5Modal.setAttribute('aria-label','PS5 Sunset Drive 3D Racing Mini-Game');
 world?.setPaused(readingMode||dialog.open||checkpoint.open||cdModal.open||classroomReadingPaused());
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
async function openPs5Game(opener?:HTMLElement|null,startMath=false, academic?:{complete:()=>void;closed:()=>void;runner?:boolean}){
 if(ps5Modal.open)return;
 if(academicPlayroomPending()&&!academic){openCdModal(opener??undefined);return;}
 // The tracked console exclusively owns the dialog once it begins.
 if(cdModal.open)cdModal.close();
 ps5ReturnFocus=opener??(document.activeElement instanceof HTMLElement?document.activeElement:null);
 ps5OnClosed=academic?.closed;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 checkpointDelay?.kill();pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 world?.setPaused(true);
 document.body.classList.add('ps5-open');
 const runnerURL=academic?.runner?configuredAcademicRunner:null;
 const name=runnerURL?'the 3D maths runner':'DDE 6';
 if(runnerURL){
  ps5Modal.classList.add('academic-runner-open');
  ps5Modal.setAttribute('aria-label','Path of Remembrance 3D maths runner');
 }
 ps5Mount.innerHTML='<div class="class-shell"><p role="status">Opening '+name+'…</p><button type="button" class="quiet-button" data-close-race>Return</button></div>';
 ps5Mount.querySelector<HTMLButtonElement>('[data-close-race]')!.onclick=closePs5Game;
 ps5Modal.showModal();
 refreshCityAudio();
 const request=++ps5Load;
 try{
  if(runnerURL&&academic){
   const {mountAcademicRunnerFrame}=await import('./academic-runner-frame');
   if(request!==ps5Load||!ps5Modal.open)return;
   ps5Session=mountAcademicRunnerFrame(ps5Mount,runnerURL,{complete:academic.complete,close:closePs5Game});
   return;
  }
  const {mountPs5RacingGame}=await import('./ps5-racing-game');
  if(request!==ps5Load||!ps5Modal.open)return;
  ps5Session=mountPs5RacingGame(ps5Mount,closePs5Game,{startMath,completeAcademic:academic?.complete});
  const playButton=ps5Mount.querySelector<HTMLButtonElement>('#ps5-mode-play');
  if(!startMath&&!playButton?.disabled)playButton?.focus({preventScroll:true});
  announce(startMath||playButton?.disabled?'DDE 6 bridge activity is open. Drive the six-function bridge.':'DDE 6 Sunset Drive started. Use A / D or ← / → to steer, W / ↑ for nitro boost, S / ↓ to brake and Space to jump.');
 }catch{
  if(request!==ps5Load||!ps5Modal.open)return;
  ps5Mount.innerHTML='<div class="class-shell"><p role="status">'+name+' could not open in this browser.</p><button type="button" class="quiet-button" data-close-race>Return</button></div>';
  const back=ps5Mount.querySelector<HTMLButtonElement>('[data-close-race]')!;
  back.onclick=closePs5Game;back.focus();
 }
}
ps5Modal.addEventListener('cancel',()=>{ps5ClosingAt=performance.now();});
ps5Modal.addEventListener('close',cleanupPs5Game);
// Touring must remain reachable even while the entrance hides its destination strip.
const visitControls=createVisitControls(experience,()=>{hotspotLayoutAt=0;clearTouch();heldTravel.clear();manualUntil=0;stopTravel();world?.clearInput();});
const readingMotion=createReadingMotion(reading);
const touchPointers=new Map<number,string>();
function clearTouch(){touchPointers.clear();world?.setTouch(0,0);}
const checkpoint=$<HTMLDialogElement>('#checkpoint'),seenCheckpoints=new Set<string>();let checkpointDelay:gsap.core.Tween|undefined,wordMotion:gsap.core.Timeline|undefined;
let siteMenu:ReturnType<typeof createSiteMenu>|undefined;
let nightOfMemories:ReturnType<typeof createNightOfMemoriesApp>|undefined;
let pendingAcademicEntry:(()=>void)|undefined;
type ModeId='academic-tour'|'free-roam'|'data-files';
let tourMode:ModeId|null=null;
let world:World|undefined,progress=0,currentChapter='threshold',exploring=false,readingMode=false,ambient=true,quality='auto',returnFocus:HTMLElement|null=null,tour2Director:any;
let crossingRequest=0, memoryDeparture=false, theatreCrossingPending=false;
let ending=false,tourPlaying=false,tourSpeed=1.8,manualUntil=0,programmaticScrollUntil=0;
let directVisitTimer:number|undefined;
let hotspotLayoutAt=0,hotspotPanels:DOMRect[]=[];
const audioPosition=[0,1.75,0];
function refreshHotspotLayout(){if(hotspotLayoutAt)return;hotspotLayoutAt=1;hotspotPanels=['.world-header','.chapter-caption','#host-story','#presenter-panel','#escort-tracker','#interact-chip','#altar-objects','#sky-flight-controls','#farewell','#dock-expand-tray','#dock-peek','#touch-controls','#world-study','#afterlife-journey'].flatMap(selector=>{const element=document.querySelector<HTMLElement>(selector);if(!element)return[];const rect=element.getBoundingClientRect();return rect.width&&rect.height&&getComputedStyle(element).visibility!=='hidden'?[rect]:[];});}
let worldReady:Promise<boolean>|undefined,worldAvailable=false,worldFailed=false,worldEntryRequest=0;
let startupStage='Not started',startupFailure='';
const presenterWindow=new URLSearchParams(location.search).has('presenter');if(presenterWindow)document.body.classList.add('presenter-window');
const threeDisabled=presenterWindow||new URLSearchParams(location.search).has('no3d');
let returnWorldLabel='';
let retryWorldButton:HTMLButtonElement|undefined;
function disableWorldEntries(message:string){mountReadingGuide();const button=$<HTMLButtonElement>('#return-world');button.disabled=true;button.removeAttribute('aria-busy');button.textContent=message;reading.querySelectorAll<HTMLButtonElement>('[data-culture-visit],[data-study-visit]').forEach(b=>{b.disabled=true;b.title=message+'. The complete reading view is available.';});}
function cancelDirectVisit(){if(directVisitTimer!==undefined){clearTimeout(directVisitTimer);directVisitTimer=undefined;}$('#world').style.opacity='1';document.body.classList.remove('checkpoint-transition');}
const heldTravel=new Set<string>();
const route=createRouteMeasure(journeyPose);
const guidedStopDistances=stops.map(s=>route.distanceAt(s.progress));
const stopDwellMs:Record<string,number>={
  threshold:3000,crossing:3200,plazuela:3600,'everyday-street':3600,
  street:4200,'music-salon':4600,'hearth-parlor':4800,
  playroom:4600,overlook:4800,market:4600,
  'artisan-courtyard':4500,
  workshop:4400,kitchen:4600,preparation:4600,avenue:4200,cemetery:4800,graves:4600,
  home:5600,family:5800,celebration:5800,plaza:6000,tomb:5800,tombs:5600,garden:6000,
};
const autoTour=createTourPlayback(stops.map(s=>({distance:route.distanceAt(s.progress),dwellMs:stopDwellMs[s.id]??4500})));
// Unlike ad-hoc scenic playback, each Academic arrival is required in authored order.
const academicPlayback=createTourPlayback(stops.map(s=>({id:s.id,distance:route.distanceAt(s.progress),dwellMs:stopDwellMs[s.id]??4500})),{sequential:true});
const afterlifeRoute=createRouteMeasure(afterlifePose);
type AfterlifeStopItem={id:string;name:string;progress:number;start:number;dwellMs:number;checkpointId?:string};
const typedAfterlifeStops=afterlifeStops as AfterlifeStopItem[];
const afterlifeAutoPlayback=createTourPlayback(typedAfterlifeStops.map(s=>({distance:afterlifeRoute.distanceAt(s.progress),dwellMs:Math.min(4800,s.dwellMs)})));
let afterlifeTravel={distance:0,velocity:0},afterlifeDesiredDistance=0;
let cursorHoldUntil=0,pointerIsDown=false,cursorPausedTour=false,userPausedTour=false;
/**
 * The tour session: one place that knows what the tour is doing right now.
 *
 * It owns the pointer intent (the tracker always records the pointer sample,
 * so the distance check is made against the *previous* sample instead of
 * whatever position the pointer had before it entered a control — leaving the
 * "Continue tour" button used to look like a large jump and raised a one-second
 * hold, which paused the tour the visitor never asked to pause), and it tracks
 * the tour's identity: which stop the tour is at, how far along it is, and what
 * phase it is in. The world owns the camera; the session observes it.
 */
const tourSession=createTourSession({now:()=>performance.now(),onIdentity:identity=>{
  experience.dataset.tourStop=identity.stopId;
  experience.dataset.tourPhase=identity.phase;
}});
/** The pointer tracker inside the session, for the places that only need it. */
const pointerIntent=tourSession.pointer;
let afterlifeAutoTour=false,afterlifeAutoPaused=false,afterlifeAutoProgress=0,afterlifePausedCam:[number,number,number]|null=null;
function nearestAfterlifeProgress(){
 if(!world)return afterlifeAutoProgress;
 const c=world.camera.position;
 let best=afterlifeAutoProgress,bestD=Infinity;
 for(let i=0;i<=120;i++){
  const p=i/120,pos=afterlifePose(p).position;
  const d=Math.hypot(c.x-pos[0],(c.y-pos[1])*1.4,c.z-pos[2]);
  if(d<bestD){bestD=d;best=p;}
 }
 return best;
}
/** Camera lane: called when the tour settles on a district so the dolly-and-orbit
 * plays on the destination. Manual walking never calls it, so free-roam control is
 * never decorated with motion the visitor did not ask for.
 *
 * The framing decides how much the move may use: an interior stop gets a
 * fraction of the exterior swing, because the same dolly that reads as a slow
 * push on a street puts the lens through plaster in a three-metre parlour. */
let districtArrivalSide=1;
function announceDistrictArrival(stopId?:string){
 districtArrivalSide*=-1;
 const scale=stopId?framingScale(stopId):1;
 world?.announceArrival(districtArrivalSide,{scale});
}
/**
 * The score tour's own arrival beat.
 *
 * The music tour holds at each station for a moment, and the camera lane
 * decorates the destination on that settled frame. The station is found from
 * the distance the tour is at, and each station is announced once — the tour
 * holds long enough to arrive, and announcing again would replay the move.
 *
 * The threshold is skipped: the visitor begins there rather than arriving at
 * it, and the entrance belongs to the opening.
 */
let musicTourArrivedAt='';
/**
 * When the tour reached the Share an Evening courtyard.
 *
 * The courtyard is the busiest place in the town and the tour passes through
 * it twice. Its approach, hold and departure each have an authored duration, so
 * the camera is never guessing how long to rest there.
 */
let celebrationArrivedAt=0;
function announceMusicTourArrival(distance:number){
 const station=stops.find(s=>Math.abs(route.distanceAt(s.progress)-distance)<.5);
 if(!station)return;
 if(station.id===musicTourArrivedAt)return;
 musicTourArrivedAt=station.id;
 if(station.id==='threshold')return;
 announceDistrictArrival(station.id);
 if(station.id===CELEBRATION.id)celebrationArrivedAt=performance.now();
}
/**
 * Publish the tour's state for QA.
 *
 * A browser pass needs to be able to see, at any moment, who owns the camera
 * and how many camera resets carried no known reason. The sign's language is
 * published with it, so the bilingual handover can be checked against the
 * clock the tour is running on.
 */
function publishTourState(){
 const ownership=world?.cameraOwnership();
 if(!ownership)return;
 if(experience.dataset.cameraOwner!==ownership.owner)experience.dataset.cameraOwner=ownership.owner;
 const resets=String(ownership.resets);
 if(experience.dataset.cameraResets!==resets)experience.dataset.cameraResets=resets;
 const unintended=String(ownership.unintended);
 if(experience.dataset.cameraUnintended!==unintended)experience.dataset.cameraUnintended=unintended;
 const lettering=world?.letteringState();
 if(lettering&&experience.dataset.textLanguage!==lettering.language)experience.dataset.textLanguage=lettering.language;
 if(lettering&&experience.dataset.spatialText!==lettering.chapter)experience.dataset.spatialText=lettering.chapter;
 if(celebrationArrivedAt){
  const celebration=tourSession.celebrationState((performance.now()-celebrationArrivedAt)/1000);
  if(experience.dataset.celebration!==celebration.phase)experience.dataset.celebration=celebration.phase;
 }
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
 afterlifeAutoPlayback.pause();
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
  if(moved>1.2)afterlifeAutoProgress=nearestAfterlifeProgress();
 }else if(!afterlifeAutoPaused){
  afterlifeAutoProgress=nearestAfterlifeProgress();
 }
 afterlifeAutoPaused=false;
 afterlifeTravel={distance:afterlifeRoute.distanceAt(afterlifeAutoProgress),velocity:0};
 afterlifeDesiredDistance=afterlifeTravel.distance;
 afterlifeAutoPlayback.start();
 afterlifeAutoTour=true;cursorHoldUntil=0;pointerIsDown=false;cursorPausedTour=false;userPausedTour=false;
 $('#tour-speed').parentElement!.hidden=false;
 $('#touch-controls').hidden=true;
 experience.dataset.touring='true';syncOtherWorldButton();
 announce('World of the Dead spirit tour started. Use Pause or move to walk freely.');
}
function pauseTour(byUser=true){userPausedTour=byUser;cursorPausedTour=false;stopAfterlifeAutoTour();if(scoreTourEnabled)concertPlayer.pause();autoTour.pause();academicPlayback.pause();tourPlaying=false;cursorHoldUntil=0;pointerIsDown=false;experience.dataset.touring='false';experience.dataset.cursorHold='false';$('#tour-play').setAttribute('aria-pressed','false');tourSession.setPhase(TOUR_PHASE.PAUSED);if(scoreTourEnabled)$('#tour-play').textContent='Resume tour';else syncOtherWorldButton();}
$('#tour-play').onclick=()=>{
 cursorHoldUntil=0;pointerIsDown=false;cursorPausedTour=false;userPausedTour=false;
 if(world?.exploringUnderworld){
  detachMusicTour();
  if(afterlifeAutoTour)stopAfterlifeAutoTour();else startAfterlifeAutoTour(afterlifeAutoProgress>=.99);
  return;
 }
 if(tourMode==='academic-tour'){
  if(tourPlaying)pauseTour(true);
  else if(currentChapter==='playroom'&&academicTour.stage==='rally')openCdModal($('#tour-play'));
  else continueAcademicTown();
  return;
 }
 if(scoreTourEnabled&&tourPlaying&&concertPlayer.clock.state===1)pauseTour(true);
 else startMusicTour();
};
$('#tour-speed').onchange=e=>{tourSpeed=Number((e.target as HTMLSelectElement).value);};
let travel={distance:0,velocity:0},desiredDistance=0,inputObserver:Observer|undefined,arrival:(()=>void)|undefined;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storage:Storage|null=null;try{storage=localStorage;}catch{}
let memory=readMemory(storage),sound=false,readingMusicConsent=false,studyGameMode=false;
// Persisted mute/volume for license-clean procedural music (no external audio)
try{
 const v=Number(storage?.getItem('dia-city-volume'));
 if(Number.isFinite(v)) {/* volume will be applied to cityAudio after creation */}
 const m=storage?.getItem('dia-city-muted');
 if(m==='0') sound=false; else if(m==='1') sound=false; // start muted until user gesture; restore preference after first interaction
 // Respect prefers-reduced-motion: do not auto-enable sound if user prefers reduced motion
 if(typeof window!=='undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  // keep sound off initially; user can still enable via Listening Room
 }
}catch{}
let savedVisit=readVisit(storage),visitSaveAt=0;
const bridgeCaption=document.createElement('p');bridgeCaption.id='afterlife-bridge-caption';bridgeCaption.hidden=true;experience.append(bridgeCaption);
const afterlifeStory=createAfterlifeJourney(storage);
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
const studyUI=createWorldStudyUI({mount:experience,world:()=>world,open:openStudy,close:closeStudy,show:showDrawer,announce,legacyQuiz:()=>false,returnQuestion:()=>{const id=clueQuestion;closeStudy();if(id)fieldQuestions.open(id);},record:()=>courseRecorder.toggle(),languages:()=>project.languages('fr'),openNotes:subject=>{if(!guidedStudyDone)closeStudy();void siteMenu?.openPanel({view:'read',subject});}});
const project=createProjectController({storage,world:()=>world,visit:visitStudy,show:showDrawer,announce,finish:()=>{dialog.close();closeStudy();finishJourney();},onStart:()=>setStudyGameMode(true)});
function openAfterlifeDiscovery(){const id=underworldStoryId(),story=hostStories[id];if(!story)return;showDrawer(`<h2 id="drawer-title">${story.title}</h2><p>${story.en}</p><p lang="es">${story.es}</p><button id="afterlife-offer-light" class="primary-button">Leave a remembrance light</button><p id="afterlife-light-status" role="status"></p><button id="afterlife-listen" class="primary-button">Read · English / Español</button><p>Fictional setting · <a href="${story.source}" target="_blank" rel="noreferrer">Cultural source</a></p>`);document.getElementById('afterlife-offer-light')!.onclick=()=>{world?.triggerInteraction('candle');document.getElementById('afterlife-light-status')!.textContent='Your remembrance light glows inside the Grand Opera.';};document.getElementById('afterlife-listen')!.onclick=()=>{dialog.close();showHostStory(id);};}
function openAfterlifeMap(){showDrawer(`<h2 id="drawer-title">World of the Dead · City &amp; Grand Opera</h2><p>Explore Arrival Terrace, El Mirador, Calle de los Espíritus and its open workshops, Lantern Court, Procession Court, Cascadas de Cempasúchil, and climb the Grand Imperial Staircases to the Highest Clerestory Gallery and Sky Crown Belvedere.</p><div class="project-mission-list">${underworldOrder.map((id,i)=>`<button data-afterlife-map="${id}">${i+1}. ${underworldLabels[id]}</button>`).join('')}</div>`);document.querySelectorAll<HTMLButtonElement>('[data-afterlife-map]').forEach(b=>b.onclick=()=>{dialog.close();enterOtherWorld(b.dataset.afterlifeMap as UnderworldDest);});}
const fieldQuestions=createFieldQuestions({mount:experience,storage,model:project.model,world:()=>world,prepare:()=>{visitControls.close();pauseTour();stopTravel();cancelHostStory();clearTouch();world?.clearInput();},inspect:id=>{openStudy(id);clueQuestion=id;studyUI.showQuestionReturn(true);},show:showDrawer,announce,requirements:()=>project.coverage()});
let courseRecordingURL:string|undefined;
const courseRecorder=createCourseRecorder(()=>world,announce,(blob,name)=>{if(courseRecordingURL)URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=URL.createObjectURL(blob);showDrawer(`<h2 id="drawer-title">Your course recording</h2><video class="language-film" src="${courseRecordingURL}" controls playsinline></video><a class="study-file" href="${courseRecordingURL}" download="${name}">Download my recording</a>`);});
dialog.addEventListener('close',()=>{if(courseRecordingURL){URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=undefined;}});
const backupUI=createJourneyBackupUI({storage,snapshot:()=>({application:'dia-de-muertos',version:1,data:{project:JSON.parse(project.model.export()),found:fieldQuestions.found,evidence:JSON.parse(project.exportTaskEvidence()),afterlife:readAfterlifeProgress(storage),visit:readVisit(storage),story:{version:1,completed:afterlifeStory.completed}}}),show:showDrawer,reload:()=>location.reload()});
for(const [id,label,run] of [['journey-backup','Save & restore',backupUI.open],['project-requirements','Project tasks',project.coverage],['discoveries-button','Discoveries',fieldQuestions.notebook]] as const){const b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=run;document.querySelector('#visit-tools .visit-meta-grid')!.append(b);}
const mapButton=document.createElement('button');mapButton.textContent='Afterlife map';mapButton.onclick=openAfterlifeMap;document.querySelector('#visit-tools .visit-meta-grid')!.append(mapButton);
function mountReadingGuide(){
 if(retryWorldButton)return;
 reading.innerHTML=renderReadingGuide({documentedEventsHTML:documentedEventsHTML(),learningHTML:learningCollectionHTML()});
 initializeReadingGuide(reading,{visit:(id:string)=>{void enterWorld(id);}});
 const returnButton=$<HTMLButtonElement>('#return-world');
 returnWorldLabel=returnButton.innerHTML;
 retryWorldButton=createWorldRetryButton(returnButton,()=>location.reload());
 returnButton.onclick=()=>void enterWorld();
 $('#reading-music').onclick=()=>musicLibrary.open();
 $('#reading-candle').onclick=()=>openDetail('remember');
 $('#reading-sources').onclick=()=>openDetail('sources');
 const readingAcademic=document.createElement('button');
 readingAcademic.className='cg-start';readingAcademic.textContent='Academic journey';
 readingAcademic.onclick=()=>void startAcademicJourney();reading.querySelector('.cg-hero-actions')!.append(readingAcademic);
 const readingBackup=document.createElement('button');readingBackup.className='cg-start';readingBackup.textContent='Save & restore journey';readingBackup.onclick=backupUI.open;reading.querySelector('.cg-hero-actions')!.append(readingBackup);
}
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
function closeStudy(){const resume=guidedStudyDone;guidedStudyDone=undefined;$('#study-close').textContent='Done';courseRecorder.stop();clueQuestion='';studyUI.showQuestionReturn(false);if(!world?.studying)return;world.closeStudy();experience.dataset.study='none';studyUI.sync();project.sync();restoreDrawerFocus($('#menu-button'),document);if(!readingMode&&!dialog.open&&!exploring)inputObserver?.enable();resume?.();}
function openLegacyStudy(id:string,enableGameMode=true){if(!world||readingMode)return;fieldQuestions.close(false);clueQuestion='';studyUI.showQuestionReturn(false);if(enableGameMode&&!studyGameMode)setStudyGameMode(true);if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();inputObserver?.disable();world.setPaused(false);if(world.openStudy(id)){experience.dataset.study=id;studyUI.sync();project.sync();$('#study-next').focus({preventScroll:true});announce(`Inspecting ${exhibitById(id)?.name}. Use the page arrows, tap the model, or choose Notes and PDFs for text and sources.`);}}
function openStudy(id:string){
 if(studyGameMode){openLegacyStudy(id);return;}
 if(tourMode==='academic-tour'){openLegacyStudy(id,false);return;}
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

const academicProgress=createClassroomProgress(storage,{requiredOnly:true});
let academicActive=false,academicStarting=false,academicTarget:{distance:number;deadline:number}|undefined,academicVisit=0,academicCut=0;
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
 $('#classroom-progress').hidden=!academicActive;
 $('#classroom-progress-label').textContent=next?`${academicProgress.completed+1} of ${requiredClassroomRoute.length} · ${next.subject}`:'Academic journey complete';
 const meter=$<HTMLProgressElement>('#classroom-progress-meter');
 meter.max=requiredClassroomRoute.length;meter.value=academicProgress.completed;
}
function clearClassroomScene(){
 classroomLessons?.close(false);
 if(world?.studying){world.closeStudy();experience.dataset.study='none';}
 world?.setPaused(readingMode);
}
function leaveClassroom(walk=true){
 const wasActive=academicActive;
 academicActive=false;academicTarget=undefined;academicVisit++;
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
 stopConcertMusic();stopFilmMusic();
 academicStarting=true;
 const request=++academicVisit;
 if(navigator.userActivation?.isActive)startGuidedMusic();
 try{
  await loadClassroom();
  if(request!==academicVisit)return;
  if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
  if(worldAvailable&&!readingMode){
   if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore(false);
   if(exploring)setExplore(false);
  }
  setStudyGameMode(false);guideTour.reset();setGuide(true,false);stopConcertMusic();stopFilmMusic();pauseTour();stopTravel();inputObserver?.disable();
  presenterOpen=false;renderPresenterPanel();document.body.dataset.classroom='guided';
  academicActive=true;updateAcademicHud();siteMenu?.syncMode();
  // Open the lesson while WebGL prepares, or keep reading if WebGL is unavailable.
  beginAcademicStation(true);
  refreshCityAudio(true);
  if(!worldAvailable&&!threeDisabled&&!worldFailed){
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!academicActive||request!==academicVisit)return;
    void readyForVisit().then(ready=>{
     if(ready&&academicActive&&request===academicVisit&&classroomReadingPaused())world?.setPaused(true);
    });
   }));
  }
 }catch{announce('The academic material could not load. Select Academic 3D Journey to try again.');}
 finally{academicStarting=false;}
}
function beginAcademicStation(direct=false){
 academicTarget=undefined;clearClassroomScene();updateAcademicHud();
 const station=academicProgress.next;
 if(!station){
  world?.setPaused(true);
  classroomLessons?.summary(requiredClassroomRoute.length,{
   restart:()=>{academicProgress.restart();beginAcademicStation(true);},
   leave:()=>leaveClassroom(),
   presentation:()=>{leaveClassroom(false);void siteMenu?.openPanel({view:'guide'});},
   exit:()=>{leaveClassroom(false);setTourMode(null);hideWorldShell();announce('Thank you for walking the Academic Tour. Choose a visit to continue.');},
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
async function showAcademicStation(station:ClassroomStation, gameClosed=false){
 if(!classroomLessons){try{await loadClassroom();}catch{announce('The exhibit could not load. Try opening it again.');return;}}
 if(station.id==='math'&&!gameClosed){void launchAcademicGame();return;}
 const physicalBook=station.id==='story'&&worldAvailable&&!readingMode&&world?.openStudy('story',1);
 if(physicalBook)experience.dataset.study='story';
 else world?.setPaused(true);
 classroomLessons!.show(station,{
  guided:{number:academicProgress.completed+1,total:requiredClassroomRoute.length},
  physicalBook:physicalBook?{turn:delta=>world?.studyPage(delta)}:undefined,
  done:()=>finishAcademicStation(station.id),
  leave:()=>leaveClassroom(),
  launchGame:()=>{classroomLessons?.close(false);void launchAcademicGame();},
 });
}
function launchAcademicGame(){
 if(!academicActive)return;
 let passed=false;
 return openPs5Game($('#leave-classroom'),true,{
  runner:true,
  complete:()=>{passed=true;closePs5Game();},
  closed:()=>{
   if(!academicActive||academicProgress.next?.id!=='math')return;
   if(passed)finishAcademicStation('math');
   else showAcademicStation(academicProgress.next,true);
  },
 });
}
async function openOptionalClassroomLesson(station:ClassroomStation){
 if(academicActive||classroomLessons?.open)return;
 optionalFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
 const request=++academicVisit;
 try{await loadClassroom();}catch{announce('The exhibit could not load. Try opening it again.');return;}
 if(request!==academicVisit||academicActive)return;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();world?.clearInput();inputObserver?.disable();
 const physicalBook=station.id==='story'&&!readingMode&&worldAvailable&&world?.openStudy('story');
 document.body.dataset.classroom='optional';
 if(physicalBook)experience.dataset.study='story';else world?.setPaused(true);
 classroomLessons?.show(station,{
  physicalBook:physicalBook?{turn:delta=>world?.studyPage(delta)}:undefined,
  done:()=>leaveClassroom(),
  leave:()=>leaveClassroom(),
  launchGame:()=>{const opener=optionalFocus;leaveClassroom(false);void openPs5Game(opener,true);},
 });
}
reading.addEventListener('click',event=>{const b=event.target instanceof Element?event.target.closest<HTMLElement>('[data-study-visit]'):null;if(b?.dataset.studyVisit)void visitStudy(b.dataset.studyVisit);});
function stopFilmMusic(){$('#film-frame').replaceChildren();$('#film-player').hidden=true;const button=$('#film-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play The Godfather in the background');button.textContent='♫ Godfather';}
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
$('#experience').append(resumeVisit);
function syncResumeVisit(){
 resumeVisit.hidden=!savedVisit;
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
resumeVisit.onclick=async()=>{if(!savedVisit||!await readyForVisit()||!world)return;const visit=savedVisit;detachMusicTour();pauseTour();userStoppedSoundtrack=true;stopConcertMusic();setStudyGameMode(visit.settings.challenges);quality=visit.settings.quality;ambient=visit.settings.motion&&!reduced.matches;world.setQuality(quality);world.setMotion(ambient);$<HTMLSelectElement>('#dock-quality').value=quality;$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';if(visit.world==='afterlife')enterOtherWorld(visit.checkpoint as UnderworldDest);else if(visit.directPlace){jumpTo(visit.checkpoint,false);void visitNightPlace(visit.directPlace);}else jumpTo(visit.checkpoint,false,()=>setExplore(true));};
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
 panel.innerHTML=`<div class="presenter-head"><span>10E Group Presentation · 7 Members</span><button id="presenter-close" type="button" aria-label="Close presentation notes">×</button></div><div class="presenter-tabs" role="tablist" aria-label="Presentation speakers">${presentationTopics.map(t=>`<button type="button" role="tab" id="ptab-${t.id}" data-ptopic="${t.id}" aria-selected="${t.id===topic.id}" tabindex="${t.id===topic.id?0:-1}" aria-controls="presenter-tabpanel">${t.topic}</button>`).join('')}</div><div id="presenter-tabpanel" role="tabpanel" aria-labelledby="ptab-${topic.id}"><div class="presenter-speaker-meta"><strong>${topic.speaker}</strong> · <span>${topic.role}</span> · <time>${topic.timing}</time></div><h3 class="presenter-title">${topic.heading}</h3><p class="presenter-lead"><strong>Focus:</strong> ${topic.leadQuestion}</p><blockquote class="presenter-script">${topic.spokenScript}</blockquote><ul class="presenter-points">${topic.talkingPoints.map(pt=>`<li>${pt}</li>`).join('')}</ul><div class="presenter-qa"><span class="presenter-qa-label">Q&amp;A Check:</span>${topic.qaPrompt.map((q,i)=>`<details${i===0?' open':''}><summary>${q.question}</summary><p>${q.answer}</p></details>`).join('')}</div><div class="presenter-actions"><button type="button" id="presenter-overlook" class="quiet-button">Visit Grand Opera Auditorium 🎭</button></div></div>`;
}
$('#present-button').onclick=()=>{presenterOpen=!presenterOpen;if(presenterOpen)presenterTopicId='';renderPresenterPanel();if(presenterOpen)$('#presenter-panel').querySelector<HTMLElement>('#presenter-close')?.focus({preventScroll:true});};
$('#presenter-panel').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.id==='presenter-close'){presenterOpen=false;renderPresenterPanel();restoreDrawerFocus($('#present-button'),document);}
 else if(b.dataset.ptopic){presenterTopicId=b.dataset.ptopic;renderPresenterPanel();$('#presenter-panel').querySelector<HTMLElement>(`[data-ptopic="${presenterTopicId}"]`)?.focus({preventScroll:true});}
 else if(b.id==='presenter-overlook'){if(!world)return;enterOtherWorld('concert');}
});
$('#presenter-panel').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();presenterOpen=false;renderPresenterPanel();restoreDrawerFocus($('#present-button'),document);return;}
 const tab=(e.target as HTMLElement).closest<HTMLButtonElement>('[role="tab"]');if(!tab)return;
 if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
 const tabs=Array.from($('#presenter-panel').querySelectorAll<HTMLButtonElement>('[role="tab"]'));
 const idx=tabs.indexOf(tab);if(idx<0)return;
 e.preventDefault();
 const nextIdx=e.key==='Home'?0:e.key==='End'?tabs.length-1:(idx+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+tabs.length)%tabs.length;
 presenterTopicId=tabs[nextIdx].dataset.ptopic||'';
 renderPresenterPanel();
 $('#presenter-panel').querySelector<HTMLElement>(`[data-ptopic="${presenterTopicId}"]`)?.focus({preventScroll:true});
});
$('#escort-auto-tour').onclick=()=>{const details=document.querySelector<HTMLDetailsElement>('.escort-options');if(details)details.open=false;if(afterlifeAutoTour)stopAfterlifeAutoTour();else startAfterlifeAutoTour(afterlifeAutoProgress>=1);};
$('#escort-follow').onclick=()=>{world?.followEscort();announce('Following your remembered loved one and lantern into the Grand Opera Auditorium.');};
$('#escort-tracker').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-uw-jump]');if(b?.dataset.uwJump)enterOtherWorld(b.dataset.uwJump as UnderworldDest);});
$('#interact-chip').onclick=()=>{
 if(world?.exploringUnderworld){openAfterlifeDiscovery();return;}
 const act=contextAction();if(!act||!world)return;
 if(act.livingNeighbor){const neighbor=act.livingNeighbor;showDrawer(heading('A neighborhood conversation',`<p class="detail-lead">A moment together</p><p>You: ${neighbor.question}</p><p>Neighbor: ${neighbor.answer}</p><p class="source-note">An imagined conversation with a neighbor in the living town.</p>`));return;}
 if(act.kind==='ps5'){openPs5Game();return;}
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
 if(active&&world){const paused=world.skyFlightPaused,button=$<HTMLButtonElement>('#sky-flight-pause'),label=paused?'Resume flight':'Pause and look around',status=paused?'Flight paused · look around':'Flying above the city';if(button.textContent!==label)button.textContent=label;if(button.getAttribute('aria-pressed')!==String(paused))button.setAttribute('aria-pressed',String(paused));if($('#sky-flight-status').textContent!==status)$('#sky-flight-status').textContent=status;}
}
$('#sky-flight-start').onclick=()=>{if(!world)return;clearTouch();const message=$('#sky-flight-message');if(!world.startSkyFlight()){message.textContent='Turn Motion on in More controls to take the flight.';message.hidden=false;message.scrollIntoView({block:'nearest'});announce(message.textContent);return;}message.hidden=true;visitControls.close();$('#touch-controls').hidden=true;const details=document.querySelector<HTMLDetailsElement>('.escort-options');if(details)details.open=false;syncSkyFlight();$('#sky-flight-pause').focus({preventScroll:true});announce('Flying above the city. Pause to look around, or return to walking.');};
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
function contextAction():RoomAction|null{
 if(readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world?.studying||world?.skyFlightActive)return null;
 if(world?.exploringUnderworld){
  if(underworldDest==='concert')return {label:'🎸 Ring Concert Bell',kind:'music',message:'Marigold concert glow shimmers across the Grand Opera Auditorium.'};
  return {label:'🕯️ Light Spirit Lamp',kind:'candle',message:'Your remembrance lamp brightens across the World of the Dead.'};
 }
 if(exploring&&world){const neighbor=world.nearbyLivingNeighbor();if(neighbor)return {livingNeighbor:neighbor,label:'Talk to a neighbor',kind:'shop',message:neighbor.answer};}
 if((!exploring&&(currentChapter==='playroom'||progress>=0.623&&progress<0.686))||(exploring&&(currentChapter==='playroom'||world&&Math.hypot(world.camera.position.x+22.1,world.camera.position.y-4.9,world.camera.position.z+12.35)<5.0)))return {label:'🎮 Play DDE 6 on PS5',kind:'ps5',message:'Launching PS5 Sunset Drive mini-game.'};
 if(['home','preparation','kitchen','cemetery','tomb','tombs','garden'].includes(currentChapter))return {label:'🕯️ Light Altar Candle',kind:'candle',message:'The warm altar candlelight flares gently in response to your presence.'};
 if(['hearth-parlor','family','overlook'].includes(currentChapter))return {label:'🔥 Warm Hearth Glow',kind:'hearth',message:'Embers brighten across the family hearth.'};
 if(currentChapter==='workshop')return {label:'🏺 Spin Potter’s Wheel',kind:'wheel',message:'Beeswax & kiln light gleam warmly inside the craft studio.'};
 if(currentChapter==='plaza')return {label:'🎺 Hear the Plaza Band',kind:'music',message:'Trumpet, violin, guitarrón and vihuela play with the site music beside the bandstand.'};
 if(['music-salon','celebration','artisan-courtyard'].includes(currentChapter))return {label:'🎸 Strum Serenata',kind:'music',message:'Warm courtyard strings echo across the doorway.'};
 return null;
}
let contextActionAt=0;
$('#altar-objects').onclick=()=>openDetail('bread');
$('#playroom-cd-chip').onclick=()=>openCdModal();
function syncContextAction(force=false){
 const now=performance.now();if(!force&&now-contextActionAt<150)return;contextActionAt=now;
 const chip=$<HTMLButtonElement>('#interact-chip'),cdChip=$<HTMLButtonElement>('#playroom-cd-chip'),act=contextAction();
 const hide=!act||!worldAvailable;
 const showCd=!hide&&(act?.kind==='ps5'||currentChapter==='playroom');
 if(cdChip.hidden===showCd){cdChip.hidden=!showCd;hotspotLayoutAt=0;}
 const altar=$<HTMLButtonElement>('#altar-objects'),bread=world?.hotspots.find(h=>h.id==='bread'),showAltar=worldAvailable&&!!bread&&!!world&&world.camera.position.distanceTo(bread.position)<5&&!world.exploringUnderworld&&!readingMode&&!ending&&!dialog.open&&!checkpoint.open&&!world.studying;
 if(altar.hidden===showAltar){altar.hidden=!showAltar;hotspotLayoutAt=0;}
 if(lastInteractHidden!==hide){lastInteractHidden=hide;chip.hidden=hide;hotspotLayoutAt=0;}
 if(!hide&&act&&lastInteractText!==act.label){lastInteractText=act.label;chip.textContent=act.label;}
}
const livingDistrictJumps:[string,string][]=[['street','Entrance'],['home','Family Home'],['plazuela','Plazuela'],['plaza','Plaza & band'],['market','Market'],['artisan-courtyard','Artisans'],['cemetery','Cemetery'],['garden','Garden']];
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
 const idx=tourMode==='academic-tour'&&!exploring?guidedCheckpointIndex(guidedStopDistances,travel.distance):Math.max(0,stops.findIndex(s=>s.id===currentChapter));
 if(tray)tray.style.setProperty('--dock-progress',`${Math.round(((idx+1)/stops.length)*100)}%`);
 const stop=stops[idx]??stops[0];
 label.textContent=`${idx+1}/${stops.length} · ${shortName(stop.id)}`;label.title=`${idx+1} of ${stops.length} · ${stop.name}`;
 prev.disabled=idx<=0;prev.setAttribute('aria-label','Previous checkpoint');
 next.disabled=false;next.setAttribute('aria-label',stop.id==='garden'?'Cross into the World of the Dead':'Next checkpoint');
}
let walkedPlaceAt=0,walkedPlaceSignature='';
function updateWalkedPlace(){const now=performance.now();if(now-walkedPlaceAt<100)return;walkedPlaceAt=now;if(!world||world.studying||fieldQuestions.active||dialog.open)return;if(world.exploringUnderworld){if(!document.body.classList.contains('underworld-exploring')){document.body.classList.add('underworld-exploring');$('#touch-controls').hidden=afterlifeAutoTour;$('#exit-underworld').hidden=false;inputObserver?.disable();renderFooterStops('afterlife');syncOtherWorldButton();syncWorldSoundtrack(true);}if(!afterlifeAutoTour){const nearest=world.underworldPlaces.map(p=>({p,d:Math.hypot(world!.camera.position.x-p.position[0],(world!.camera.position.y-p.position[1])*2.2,world!.camera.position.z-p.position[2])})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<6.5&&!scoreTourEnabled)underworldDest=nearest.p.id as UnderworldDest;}const signature='afterlife:'+underworldDest;if(signature!==walkedPlaceSignature){walkedPlaceSignature=signature;$('#hear-host').hidden=false;$('#hear-host').textContent='Read about this place';$('#place-name').textContent=underworldShort[underworldDest];$('#chapter-title').textContent=underworldLabels[underworldDest];$('#chapter-description').textContent=hostStories[underworldStoryId()]?.en||'';syncFooterStopHighlight(underworldDest,true);syncCheckpointHud();}}else if(exploring||document.body.classList.contains('underworld-exploring')){if(document.body.classList.contains('underworld-exploring')){document.body.classList.remove('underworld-exploring');$('#exit-underworld').hidden=true;renderFooterStops('living');setExplore(true);syncOtherWorldButton();syncWorldSoundtrack(false);}let best='',distance=6;for(const stop of stops){const p=journeyPose(stop.progress).position,d=Math.hypot(world.camera.position.x-p[0],world.camera.position.y-p[1],world.camera.position.z-p[2]);if(d<distance){distance=d;best=stop.id;}}const leftDirect=!!best&&!!experience.dataset.nightPlace&&!directPlaceForCheckpoint(experience.dataset.nightPlace,best);if(leftDirect)delete experience.dataset.nightPlace;if(best&&currentChapter!=='playroom'&&(best!==currentChapter||leftDirect)){currentChapter=best;if(leftDirect)$('#place-name').textContent=stops.find(p=>p.id===best)!.name;$('#chapter-title').textContent=stops.find(p=>p.id===best)!.name;$('#chapter-description').textContent=hostStories[best]?.en||'';$('#hear-host').hidden=!hostStories[best];$('#hear-host').textContent='Read about this place';syncCheckpointHud();}}}
function syncOtherWorldButton(){const inDead=!!world?.exploringUnderworld&&!ending;const tour=$('#tour-play'),escortTour=$<HTMLButtonElement>('#escort-auto-tour');if(!scoreTourEnabled){tour.textContent=!inDead&&tourMode==='academic-tour'&&tourPlaying?'Pause':inDead?(afterlifeAutoTour?'Pause':afterlifeAutoProgress>.02&&afterlifeAutoProgress<.99?'Continue tour':'Afterlife tour'):currentChapter==='threshold'?'Tour':'Continue tour';tour.setAttribute('aria-pressed',String(inDead?afterlifeAutoTour:tourPlaying));tour.setAttribute('aria-label',inDead?'Start or pause the World of the Dead tour':'Continue the town tour from here');}escortTour.textContent=afterlifeAutoTour?'⏸ Pause Tour':'▶ World of the Dead Tour';escortTour.setAttribute('aria-pressed',String(afterlifeAutoTour));const btn=$('#other-world-button');btn.setAttribute('aria-pressed',String(inDead));btn.textContent=inDead?'← Living':'✨ Afterlife';btn.setAttribute('aria-label',inDead?'Return to the Living World':'Cross to the World of the Dead');}
function enterOtherWorld(focus:UnderworldDest='terrace',preservePose=false,_keepStory=false){
 fieldQuestions.close(false);
 if(!world)return;
 if(academicPlayroomPending()){jumpTo('playroom',false);return;}
 const arrivedFromCrossing=ending&&focus==='terrace'&&!(typeof theatreArrivalPending!=='undefined'&&theatreArrivalPending);
 detachMusicTour();

 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(exploring)setExplore(false);
 pauseTour();cancelHostStory();stopTravel();heldTravel.clear();manualUntil=0;
 if(ending){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;}
 if(progress<.215)placeAt(.91);
 world.setLanternName(memory?.dedication||'Nuestra Familia');
 underworldDest=focus;
 const targetStop=typedAfterlifeStops.find(s=>s.id===focus);
 if(targetStop){afterlifeAutoProgress=targetStop.progress;if(typeof afterlifeAutoTour!=='undefined'){afterlifeAutoPaused=false;afterlifePausedCam=null;}afterlifeTravel={distance:afterlifeRoute.distanceAt(afterlifeAutoProgress),velocity:0};afterlifeDesiredDistance=afterlifeTravel.distance;}
 if(preservePose)world.adoptAfterlifeInPlace();else world.visitUnderworldPlace(focus);
 syncWorldSoundtrack(true);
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
 $('#chapter-title').textContent=underworldLabels[focus];$('#chapter-description').textContent=(tourMode==='academic-tour'&&focus==='terrace'?groupRoster[0].name+' · “Welcome to the city of remembered lives. I’ll show you the way to the opera.” ': '')+(hostStories[underworldStoryId()]?.en||'');walkedPlaceSignature='afterlife:'+focus;
 $('#hear-host').hidden=false;$('#hear-host').textContent='Read about this place';
 if(presenterOpen){presenterTopicId='';renderPresenterPanel();}
 if(!preservePose)persistVisitCheckpoint(focus,'afterlife');
 if(arrivedFromCrossing&&typeof startAfterlifeAutoTour==='function'){
  if(tourMode==='academic-tour'&&academicTour.stage==='video'){
   world.setAfterlifePose(0);
   if(presentClassEncounter('arrival-terrace',()=>{world?.startMalekWalk();startAfterlifeAutoTour(true);}))return;
  }
  startAfterlifeAutoTour(true);
 }
 else announce(`World of the Dead: ${underworldLabels[focus]}. Walk with WASD or arrows and drag to look.`);
}
function syncConcertUI(){
 document.body.classList.toggle('concert-bar-open',concertIndex!==null);
}
function enterLivingTownConcert(playSong1=true){
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(world?.exploringUnderworld){world.cancelFinale();world.exploreUnderworld(false);document.body.classList.remove('underworld-exploring');renderFooterStops('living');$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncCheckpointHud();}
 if(ending)exitEnding();
 if(world)jumpTo('plaza',false,undefined,true);
 if(playSong1)playConcertMusic(0);else{syncWorldSoundtrack(false);syncConcertUI();}
}
function enterWorldOfDeadConcert(playSong2=true){
 enterOtherWorld('concert');
 if(playSong2)playConcertMusic(1);else syncConcertUI();
}
function syncWorldSoundtrack(afterlife=!!world?.exploringUnderworld){
 if(scoreTourEnabled||userStoppedSoundtrack||sound||tourMode==='academic-tour'||storedMusicMuted()||!$('#film-player').hidden)return;
 const index=afterlife?1:0;
 if(concertIndex!==index){
  if(playbackIntent==='pause'){playConcertMusic(index,true);concertPlayer.pause();playbackIntent='pause';}
  else playConcertMusic(index,true);
 }
}
function autoStartEntrySoundtrack(){
 if(academicStarting||academicActive||tourMode==='academic-tour'||storedMusicMuted())return;
 if(soundtrackAutoStarted||userStoppedSoundtrack||sound||!$('#film-player').hidden||concertIndex!==null||playbackIntent==='pause')return;
 // Respect prefers-reduced-motion and autoplay rules: do not auto-start soundtrack if user prefers reduced motion
 try{ if(typeof window!=='undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch{}
 soundtrackAutoStarted=true;
 syncWorldSoundtrack();
}
$('#concert-next').onclick=()=>{playConcertMusic(concertIndex===0?1:0);};
$('#concert-player-close').onclick=()=>{userStoppedSoundtrack=true;stopConcertMusic();};
$('#concert-player-toggle').onclick=()=>{const player=$('#concert-player'),min=player.classList.toggle('minimized'),btn=$('#concert-player-toggle');btn.textContent=min?'▴':'▾';btn.setAttribute('aria-expanded',String(!min));btn.setAttribute('aria-label',min?'Expand player':'Minimize player');hotspotLayoutAt=0;};
const scoreStatus=document.createElement('p');scoreStatus.id='score-status';scoreStatus.setAttribute('role','status');scoreStatus.textContent='Song 1 → Song 2 · choose Tour to follow the music.';
const scoreControls=document.createElement('div');scoreControls.className='score-controls';scoreControls.innerHTML='<button id="score-play" type="button">Play soundtrack</button><button id="score-restart" type="button">Restart song & tour</button><button id="score-free" type="button">Explore freely</button>';
$('#concert-player').append(scoreStatus,scoreControls);
const musicTour=createMusicTour(stops.map(p=>({id:p.id,distance:route.distanceAt(p.progress)})),route.length);
let scorePhase='',scoreCompleted=false,scoreAppliedKey='';
let pendingResumeDistance:number|null=null;
const soundtrackLibrary=createLocalMediaLibrary();
const localSoundtrackUI=createLocalSoundtrackUI({library:soundtrackLibrary,show:showDrawer});
const localMediaButton=document.createElement('button');localMediaButton.textContent='Soundtrack files';localMediaButton.onclick=()=>{void localSoundtrackUI.open();};scoreControls.append(localMediaButton);const soundcheck=document.createElement('a');soundcheck.href='/music.html';soundcheck.textContent='Open soundtrack player';soundcheck.className='text-link';scoreControls.append(soundcheck);
const concertPlayer=createConcertPlayer({library:soundtrackLibrary,energy:value=>world?.setMusicEnergy(value),mount:$('#concert-frame'),next:index=>scoreTourEnabled?(index===0?1:null):(world?.exploringUnderworld?1:0),track:index=>{concertIndex=index;$('#concert-player-title').textContent=(index===0?'Quiéreme mucho':'La Bruja');$<HTMLAnchorElement>('#concert-youtube-link').href=concertSongs[index].url;$('#concert-music').textContent='♫ Stop Song '+(index+1);},clock:clock=>{const playing=clock.state===1,label=playing?'Pause':clock.state===3?'Loading…':clock.state===-1?'Retry':'Play';$('#concert-quick-play').textContent=label;$('#concert-quick-play').setAttribute('aria-label',label+' soundtrack');$<HTMLButtonElement>('#concert-quick-play').disabled=clock.state===3;$('#concert-quick-play').setAttribute('aria-pressed',String(playing));if(scoreTourEnabled){tourPlaying=playing;experience.dataset.touring=String(playing);}$('#score-play').textContent=label+' soundtrack';$<HTMLButtonElement>('#score-play').disabled=clock.state===3;$('#score-play').setAttribute('aria-pressed',String(playing));if(scoreTourEnabled){$('#tour-play').textContent=playing&&tourPlaying?'Pause':'Resume tour';}},status:message=>{scoreStatus.textContent=message;},ended:()=>{scoreCompleted=true;tourPlaying=false;scoreTourEnabled=false;world?.releaseScore();if(world?.exploringUnderworld){world.adoptAfterlifeInPlace();$('#touch-controls').hidden=false;}$('#tour-play').textContent='Replay tour';scoreStatus.textContent='Both songs complete. Keep exploring or replay the music tour.';}});
const crossingAudioPause=createCrossingAudioPause(concertPlayer);
const toggleSoundtrackPlayback=()=>{if(concertPlayer.clock.state===1){userPausedTour=true;cursorPausedTour=false;concertPlayer.pause();playbackIntent='pause';}else{userPausedTour=false;cursorPausedTour=false;concertPlayer.resume();playbackIntent='play';}};
$('#score-play').onclick=toggleSoundtrackPlayback;$('#concert-quick-play').onclick=toggleSoundtrackPlayback;
$('#score-restart').onclick=()=>startMusicTour(true);
$('#score-free').onclick=()=>{const crossing=scorePhase==='crossing';detachMusicTour();if(crossing){world?.cancelFinale();world?.visitUnderworldPlace('terrace');syncWorldSoundtrack(true);}if(!world?.exploringUnderworld)setExplore(true);else{document.body.classList.add('underworld-exploring');$('#touch-controls').hidden=false;}concertPlayer.resume();};
function startMusicTour(restart=false){
 if(!world)return;
 stopAfterlifeAutoTour();
 if(world.exploringUnderworld&&!restart&&!scoreTourEnabled){startAfterlifeAutoTour(restart);return;}
 userPausedTour=false;cursorPausedTour=false;cursorHoldUntil=0;pointerIsDown=false;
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
 inputObserver?.disable();experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';if(!restarting)concertPlayer.resume();
 tourSession.setPhase(TOUR_PHASE.TOUR);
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
function detachMusicTour(){pendingResumeDistance=null;cursorPausedTour=false;userPausedTour=false;bridgeCaption.hidden=true;if(scorePhase==='crossing')$('#skip-finale').hidden=true;scoreTourEnabled=false;$('#tour-speed').parentElement!.hidden=false;scorePhase='';tourPlaying=false;world?.releaseScore(concertIndex!==null);autoTour.pause();experience.dataset.touring='false';$('#tour-play').textContent='Tour';tourSession.setPhase(TOUR_PHASE.IDLE);}
function advanceMusicTour(now:number){
 if(!world)return;const clock=concertPlayer.clock;
 if(concertIndex!==null&&clock.duration>0)world.setScoreTime(playbackTime(clock,now));
 if(world.studying||!scoreTourEnabled||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||readingMode||document.hidden){if(typeof lastCursorHold!=='undefined'&&lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}return;}
 if(![0,1,2].includes(clock.state)||clock.duration<=0)return;
 const cursorActive=typeof pointerIsDown!=='undefined'&&(pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen);
 if(typeof lastCursorHold!=='undefined'){const holdStr=cursorActive?'true':'false';if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}}
if(cursorActive){if(clock.state===1){cursorPausedTour=true;concertPlayer.pause();}}
  else if(typeof cursorPausedTour!=='undefined'&&cursorPausedTour&&!userPausedTour&&clock.state!==1){cursorPausedTour=false;concertPlayer.resume();}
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
 // The score tour drives the route itself, so it says "we have arrived" for
 // itself: the destination's own framing decides how much the camera may move
 // when the dolly-and-orbit plays on the stop.
 announceMusicTourArrival(frame.distance!);
}
function stopConcertMusic(){detachMusicTour();concertPlayer.stop();$('#concert-frame').replaceChildren();const player=$('#concert-player');player.hidden=true;player.classList.add('minimized');const btn=$('#concert-player-toggle');btn.textContent='▴';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','Expand player');concertIndex=null;const button=$('#concert-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play local soundtrack (Track 1 → Track 2)');button.textContent='♪ Soundtrack';const status=content.querySelector('#concert-status');if(status)status.textContent='Soundtrack stopped. Your soundtrack files are kept.';syncConcertUI();musicLibrary.sync();hotspotLayoutAt=0;}
function playConcertMusic(startIndex=0,minimized?:boolean){
 userStoppedSoundtrack=false;
 if(sound)suspendOriginalMusic();
 stopFilmMusic();
 musicLibrary.stopExternal();
 const player=$('#concert-player');
 const keepMinimized=minimized??(concertIndex===null?true:player.classList.contains('minimized'));
 concertIndex=startIndex;
 concertPlayer.play(startIndex);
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
$('#concert-music').onclick=()=>{if(concertIndex!==null){userStoppedSoundtrack=true;stopConcertMusic();return;}playConcertMusic(0);};
$('#film-music').setAttribute('aria-pressed','false');$('#film-music').setAttribute('aria-label','Play The Godfather in the background');
$('#film-music').onclick=()=>{if(!$('#film-player').hidden){stopFilmMusic();return;}stopConcertMusic();if(sound)suspendOriginalMusic();musicLibrary.stopExternal();const frame=document.createElement('iframe');frame.title='The Godfather background soundtrack';frame.src='https://www.youtube.com/embed/AJgE_dLWsuQ?autoplay=1&loop=1&playlist=AJgE_dLWsuQ&rel=0&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin);frame.allow='autoplay; encrypted-media';frame.tabIndex=-1;frame.referrerPolicy='strict-origin-when-cross-origin';$('#film-frame').replaceChildren(frame);$('#film-player').hidden=false;$('#film-music').setAttribute('aria-pressed','true');$('#film-music').setAttribute('aria-label','Stop The Godfather background music');$('#film-music').textContent='♫ Stop Godfather';visitControls.close();};
const cityAudio=createCityAudio({onState:(state:string)=>{$('#world').dataset.music=state;if(state==='unavailable'){sound=false;updateSoundButtons();musicLibrary.sync();announce('The music could not load. You can continue the full journey.');}}});
function storedMusicMuted(){
 try{return storage?.getItem('dia-city-muted')==='1';}catch{return false;}
}
function startGuidedMusic(){
 if(storedMusicMuted())return;
 if(readingMode)readingMusicConsent=true;
 if(!sound)toggleSound();
 else refreshCityAudio(true);
}
// URL entry has no browser gesture. A normal tour launch starts the score
// immediately; a deep link unlocks it on the first ordinary interaction.
function recoverGuidedMusic(event:Event){
 if(!event.isTrusted||navigator.userActivation?.isActive===false||sound||storedMusicMuted()||concertIndex!==null||!$('#film-player').hidden)return;
 if(!(tourMode==='academic-tour'||academicStarting||academicActive))return;
 if(event instanceof KeyboardEvent&&(event.repeat||event.key==='Escape'||event.altKey||event.ctrlKey||event.metaKey))return;
 if(event.target instanceof Element&&event.target.closest('#music-button,#dock-track,#sound-toggle,#sound-library,#concert-music,#film-music,#concert-player,#music-library,[data-local-track],[data-audio-muted],[data-audio-channel]'))return;
 startGuidedMusic();
}
document.addEventListener('click',recoverGuidedMusic);
document.addEventListener('keydown',recoverGuidedMusic);
let manualTrackSelected=false;
function recommendedTrackForWorld(){
 // World of the Dead music: warm marigold lantern feel — Ofrenda de Luz (guitarrón, marimba, warm strings, light percussion), 66 BPM, calm
 if(world?.exploringUnderworld)return 'lantern-overture';
 if(tourMode==='academic-tour'||academicStarting||academicActive)return 'courtyard';
 if(currentChapter==='market'||currentChapter==='crossing'||currentChapter==='plaza')return 'marigold';
 if(currentChapter==='celebration'||currentChapter==='plazuela')return 'courtyard';
 if(['home','family','playroom','overlook','cemetery','tomb','tombs','graves','garden'].includes(currentChapter))return 'candlelight';
 return 'courtyard';
}
const musicLibrary=createMusicLibrary({content,show:showDrawer,play:id=>{manualTrackSelected=true;readingMusicConsent=readingMode;stopFilmMusic();stopConcertMusic();cityAudio.selectTrack(id);if(!sound)toggleSound();else refreshCityAudio();},stop:()=>{manualTrackSelected=false;stopFilmMusic();stopConcertMusic();if(sound)toggleSound();},selected:()=>cityAudio.selected,playing:()=>sound,volume:()=>cityAudio.volume,setVolume:value=>cityAudio.setVolume(value),playConcert:idx=>playConcertMusic(idx),stopConcert:stopConcertMusic,concertActive:()=>concertIndex!==null,concertIndex:()=>concertIndex,visitConcert:place=>{if(place==='afterlife')enterWorldOfDeadConcert(false);else if(place==='plaza')enterLivingTownConcert(false);else{dialog.close();if(readingMode)toggleRead(false,false);jumpTo(place,true,undefined,true);}}});
$('#sound-library').onclick=()=>musicLibrary.open();
function updateSoundButtons(){for(const id of ['music-button','sound-toggle']){const button=document.querySelector<HTMLButtonElement>('#'+id);if(button){button.setAttribute('aria-pressed',String(sound));if(id==='sound-toggle'){button.lastElementChild!.textContent=sound?'On':'Off';button.setAttribute('aria-label',`Original music: ${sound?'On':'Off'}`);}}}}
let lastCityAudioAt=0;
function refreshCityAudio(force=false){const now=performance.now();if(!force&&now-lastCityAudioAt<(sound?120:400))return;lastCityAudioAt=now;const listening=(dialog.open&&!!content.querySelector('#music-library'))||(readingMode&&readingMusicConsent);if(listening){audioPosition[0]=-19.5;audioPosition[1]=1.75;audioPosition[2]=-31.2;}else if(world){const p=world.camera.position;audioPosition[0]=p.x;audioPosition[1]=p.y;audioPosition[2]=p.z;}else{const p=journeyPose(progress).position;audioPosition[0]=p[0];audioPosition[1]=p[1];audioPosition[2]=p[2];}if(sound&&!manualTrackSelected&&concertIndex===null&&!listening)cityAudio.selectTrack(recommendedTrackForWorld());cityAudio.update({position:audioPosition,paused:!$('#mode-chooser').hidden||tourMode==='data-files'||$('#academic-theater-modal').hasAttribute('open')||$('#academic-video-placeholder-modal').hasAttribute('open')||(readingMode&&!readingMusicConsent)||(dialog.open&&!content.querySelector('#music-library'))||checkpoint.open||ps5Modal.open||cdModal.open||document.hidden,ducked:hostUI.open||!!classroomLessons?.open||classEncounter.active,quiet:!listening&&!world?.exploringUnderworld&&(ending||['cemetery','tomb','tombs','graves','garden'].includes(currentChapter))});}
const hostUI=createHostStoryUI({mount:experience,prepare:()=>{stopTravel();checkpointDelay?.kill();seenCheckpoints.add(currentChapter);},closed:()=>{document.body.classList.remove('host-story-open');hotspotLayoutAt=0;restoreDrawerFocus($('#hear-host').hidden?$('#menu-button'):$('#hear-host'),document);}});
function cancelHostStory(){hostUI.cancel();document.body.classList.remove('host-story-open');hotspotLayoutAt=0;}
function showHostStory(id:string){if(scoreTourEnabled)pauseTour();if(checkpoint.open)checkpoint.close();hostUI.show(id);document.body.classList.add('host-story-open');hotspotLayoutAt=0;}
const guideTour=createGuideTour({show:(id:string)=>showHostStory(id)});
function setGuide(value:boolean,announceChange=true){guideTour.setEnabled(value);world?.setGuide(value);checkpointDelay?.kill();$('#guide-button').setAttribute('aria-pressed',String(value));if(announceChange)announce(value?'Guide enabled. Stories begin when you arrive at a place.':'Guide turned off.');if(!value)cancelHostStory();}
$('#guide-button').onclick=()=>setGuide(!guideTour.enabled);
async function ensureNightOfMemories(){
 if(threeDisabled||worldFailed)return null;
 if(!worldAvailable&&!await prepareWorld())return null;
 if(!world)return null;
 if(!nightOfMemories){
  const {createNightOfMemoriesApp}=await import('./adventure/ui');
  nightOfMemories=createNightOfMemoriesApp({
   worldContext:world.adventureContext,
   canvas:world.rendererDom,
   setCustomCameraDriver:driver=>world?.setCustomCameraDriver(driver),
   setGraphicsQuality:q=>{quality=q;world?.setQuality(q);const dq=document.querySelector<HTMLSelectElement>('#dock-quality');if(dq)dq.value=q;},
   setMotionEnabled:m=>{ambient=m;world?.setMotion(m);},
   worldDirector:{
    visitStop:(stopId,animate=true)=>new Promise<boolean>(resolve=>{
     if(!world||!worldAvailable){resolve(false);return;}
     if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();if(world.studying)closeStudy();
     jumpTo(stopId,animate,()=>{syncChapter(true);checkpointDelay?.kill();inputObserver?.disable();resolve(true);},!animate);
    }),
    visitAfterlife:async place=>{
     if(!world||!worldAvailable)return false;
     if(dialog.open)dialog.close();if(world.studying)closeStudy();
     enterOtherWorld((underworldOrder.includes(place as UnderworldDest)?place:'terrace') as UnderworldDest);
     inputObserver?.disable();
     return true;
    },
    visitNightPlace:async id=>{
     if(!world||!worldAvailable)return false;
     await visitNightPlace(id);
     inputObserver?.disable();
     return experience.dataset.nightPlace===id;
    },
    openMathCourse:()=>{void visitStudy('math').then(()=>{inputObserver?.disable();});},
    concert:realm=>{if(realm==='living')enterLivingTownConcert(sound);else enterWorldOfDeadConcert(sound);inputObserver?.disable();},
    replayCrossing:()=>{
     if(!world)return;
     if(crossingActive())cancelCrossing();
     if(world.exploringUnderworld)exitUnderworldExplore(false);
     if(world.studying)closeStudy();
     theatreCrossingPending=false;
     beginCrossing();
     inputObserver?.disable();
    },
    skipCrossing:()=>{skipCrossing();inputObserver?.disable();},
    escortReplay:()=>{
     if(!world)return;
     if(!world.exploringUnderworld)enterOtherWorld('terrace',true,false);
     world.replayEscort();world.followEscort();syncEscortTracker();
     inputObserver?.disable();
    },
    skyFlight:()=>{
     if(!world)return;
     if(!world.exploringUnderworld)enterOtherWorld('concert',false,true);
     world.startSkyFlight();syncSkyFlight();
     inputObserver?.disable();
    },
    pauseTour:()=>{pauseTour();arrival=undefined;stopTravel();stopAfterlifeAutoTour();},
    dismiss:()=>{
     if(!world)return false;
     if(world.studying){closeStudy();inputObserver?.disable();return true;}
     if(world.skyFlightActive){world.stopSkyFlight();syncSkyFlight();return true;}
     if(crossingActive()){cancelCrossing();inputObserver?.disable();return true;}
     if(afterlifeAutoTour){stopAfterlifeAutoTour();return true;}
     return false;
    },
    nudgeCamera:(right,forward,up)=>{
     if(!world)return;
     const cam=world.camera,horiz=cam.getWorldDirection(cam.position.clone()).setY(0);
     if(horiz.lengthSq()<1e-6)horiz.set(0,0,-1);else horiz.normalize();
     const rx=-horiz.z,rz=horiz.x;
     const p:[number,number,number]=[cam.position.x+rx*right+horiz.x*forward,cam.position.y+up,cam.position.z+rz*right+horiz.z*forward];
     const look=cam.getWorldDirection(cam.position.clone());
     world.qaView(p,[p[0]+look.x*6,p[1]+look.y*6,p[2]+look.z*6]);
    },
    setMasterVolume:v=>cityAudio.setVolume(v),
    getMasterVolume:()=>cityAudio.volume,
    toggleSiteSound:()=>toggleSound(),
    isSiteSoundOn:()=>sound,
    onModeVisibilityChange:(studioActive,deck)=>{
     if(studioActive){
      experience.hidden=deck==='shots';
      rail.hidden=true;
      inputObserver?.disable();
     }
    },
   },
   onExitAdventure:()=>{
    document.body.classList.remove('video-mode','video-guides');
    if(!readingMode){
     experience.hidden=false;
     rail.hidden=false;
     world?.setPaused(false);
     if(world?.studying)closeStudy();
     if(world?.skyFlightActive){world.stopSkyFlight();syncSkyFlight();}
     if(crossingActive())cancelCrossing();
     world?.exploreUnderworld(false);
     syncChapter(true);
     inputObserver?.enable();
    }
    siteMenu?.syncMode();
   },
  });
  if(new URLSearchParams(location.search).has('qa')){(window as unknown as {__adventure:unknown;__NOM_APP__:unknown}).__adventure=nightOfMemories;(window as unknown as {__NOM_APP__:unknown}).__NOM_APP__=nightOfMemories;}
 }
 return nightOfMemories;
}
async function launchNightOfMemories(chapterId?:string){
 const adv=await ensureNightOfMemories();
 if(!adv){announce('Night of Memories requires 3D WebGL. The reading view remains available.');return;}
 if(academicActive)leaveClassroom(false);
 siteMenu?.closeMenu();siteMenu?.closePanel();
 if(dialog.open)dialog.close();
 if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(world?.studying)closeStudy();
 pauseTour();detachMusicTour();stopTravel();heldTravel.clear();clearTouch();
 inputObserver?.disable();
 world?.setPaused(false);
 experience.hidden=true;
 rail.hidden=true;
 autoStartEntrySoundtrack();
 adv.enterAdventureMode({chapterId});
 siteMenu?.syncMode();
}
async function launchCinematicStudio(shotId?:string,initialDeck?:'shots'|'world'){
 const adv=await ensureNightOfMemories();
 if(!adv){announce('Cinematic & Video Studio requires 3D WebGL.');return;}
 if(academicActive)leaveClassroom(false);
 siteMenu?.closeMenu();siteMenu?.closePanel();
 if(dialog.open)dialog.close();
 if(checkpoint.open)checkpoint.close();
 if(readingMode)toggleRead(false,false);
 if(world?.studying)closeStudy();
 pauseTour();detachMusicTour();stopTravel();heldTravel.clear();clearTouch();
 inputObserver?.disable();
 world?.setPaused(false);
 experience.hidden=(initialDeck??(shotId?'shots':adv.studioDeck))==='shots';
 rail.hidden=true;
 adv.enterStudioMode(shotId,initialDeck);
 siteMenu?.syncMode();
}
$('#other-world-button').onclick=()=>{if(!world)return;theatreCrossingPending=false;if(world.exploringUnderworld&&!ending)returnToLivingWorld();else finishJourney();};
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
 tomb:{title:'Inside the guitarist’s tomb\n& altar.',description:'Look for the ivory-and-gold guitar beside the ofrenda. After the crossing, listen for its owner leading the band.',action:'Inspect the guitarist’s tomb'},
 tombs:{title:'Tombs & Tomb 4\nside altars.',description:'Marigold arches and matching side altars flank Tomb 4 along the quiet cemetery lane, lit by veladoras and surrounded by family offerings.',action:'Inspect Tomb 4 side altars'},
 graves:{title:'Love stays with us.',description:'Flowers, food, and candlelight can make remembrance personal. Walk beside the graves or cross straight into the World of the Dead beyond the bridge.',action:'Explore the cemetery'},
 plaza:{title:'Life fills\nthe streets.',description:'A singer, mariachis, and the Living Town Parade celebrate around the bandstand. A mariachi band plays on the west side, and couples dance on the south apron. Listen to Song 1 or cross anytime to Concert 2 in the World of the Dead.',action:'Concert 1 & Living Parade'},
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
const guidedChapterLines:Record<string,[string,string]>={
 playroom:[groupRoster[3].name,'This is DDE 6. Insert our disc, then try driving the six pieces of the bridge.'],
 'west-study':[groupRoster[5].name,'I’m putting together the frames and paper decorations you’ll see around town.'],
 celebration:[groupRoster[6].name,'The cinema has our French interview and the German comic bonus film.'],
 tomb:[groupRoster[4].name,'That ivory guitar belonged to the band’s guitarist. Look for it again on the other side of the bridge.'],
 graves:[groupRoster[4].name,'Tap a bone on the skeleton. Next we’ll look at the science behind bones and preservation.'],
};
function syncChapter(force=false){
 const chapter=chapterAt(progress);if(chapter.id===currentChapter&&!force){syncCheckpointHud();tourSession.setProgress(progress);return;}currentChapter=chapter.id;
 // The tour's identity is published from one place, so the chapter the visitor
 // sees, the place the tour is at and the camera's owner can never disagree.
 tourSession.setStop(chapter.id,progress,tourSession.phase);
 cancelHostStory();$('#hear-host').hidden=!hostStories[chapter.id];$('#hear-host').innerHTML='Read about this place '+icon('book');
 const copy=captions[chapter.id]??captions.cemetery;hotspotLayoutAt=0;experience.dataset.chapter=chapter.id;$('#chapter-title').textContent=copy.title;$('#chapter-description').textContent=copy.description;$('#chapter-action').textContent=chapter.id==='preparation'&&tourMode==='academic-tour'&&!exploring?'Read about this room':copy.action??'';$('#chapter-action').hidden=!copy.action;$('#academic-next-room').hidden=tourMode!=='academic-tour'||chapter.id!=='preparation';$('#place-name').textContent=chapter.name;
 $('.world-header .wordmark').tabIndex=chapter.id==='threshold'?-1:0;
 $('#previous').toggleAttribute('disabled',chapter.id==='threshold');$('#next').setAttribute('aria-label',chapter.id==='garden'?'Cross to the World of the Dead':'Next place');$('#explore').hidden=chapter.id==='threshold'||!!world?.exploringUnderworld;$('#finish-journey').hidden=chapter.id!=='garden'||ending||!!world?.exploringUnderworld;
 const guideLine=guidedChapterLines[chapter.id];
 const guideCaption=$('#academic-guide-line');
 guideCaption.hidden=tourMode!=='academic-tour'||!guideLine;
 guideCaption.textContent=guideLine?guideLine.join(' · '):'';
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
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore(false);
 pauseTour();cancelHostStory();
 if(id==='tomb'&&currentChapter!=='tomb')jumpTo('tomb',false);
 else if(progress<.215)jumpTo('street',false);
 setExplore(true);
 if(!world?.visitPlace(id)){setExplore(false);syncChapter(true);announce('This place could not be opened. You are back on the town route. Choose another place or explore from here.');return;}experience.dataset.nightPlace=id;$('#place-name').textContent=place.title;
 $('#explore').hidden=false;syncOtherWorldButton();syncCheckpointHud();syncEscortTracker();syncWorldSoundtrack(false);
 $('#chapter-title').textContent=place.title;$('#chapter-description').textContent=place.description;
 $('#chapter-action').hidden=true;$('#hear-host').hidden=true;persistVisit(true);announce(place.title+'. '+place.description);
}
function setExplore(value:boolean,{glide=true}:{glide?:boolean}={}){
 if(value){detachMusicTour();if(concertIndex!==null&&!userStoppedSoundtrack)concertPlayer.resume();}
 if(!value&&experience.dataset.nightPlace){delete experience.dataset.nightPlace;if(savedVisit?.directPlace)persistVisitCheckpoint(currentChapter,'living');syncChapter(true);}
 hotspotLayoutAt=0;clearTouch();pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(value&&progress<.215)jumpTo('street',false);stopTravel();exploring=value;experience.dataset.mode=value?'explore':'guided';world?.setMode(value?'explore':'guided',{glide});if(value)inputObserver?.disable();else if(!readingMode)inputObserver?.enable();
 $('#explore').innerHTML=`${icon(value?'arrow':'compass')}<span>${value?'Done':'Explore'}</span>`;$('#movement-hint').textContent=value?'WASD to walk · Shift to hurry · drag to look · Esc to return':'Scroll to keep walking';$('#touch-controls').hidden=!value;document.body.classList.toggle('exploring',value);if(value)announce('Walking mode. Use WASD or arrow keys to walk, drag to look, and Escape to return. Touch walking buttons are available on small screens.');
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
let lastTourScrollAt=0,lastRailTickAt=0;
function advanceJourney(_time:number,deltaMS:number){
 const now=performance.now(),wallDelta=(lastRailTickAt?now-lastRailTickAt:0)/1000;lastRailTickAt=now;
 if(!world||classEncounter.active)return;
 if(academicActive){advanceAcademicTravel(deltaMS);return;}
 if(afterlifeAutoTour){
  if(!world.exploringUnderworld||world.studying||ending||readingMode||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||document.hidden){
   if(lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}
   return;
  }
  const cursorActive=pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen;
  const holdStr=cursorActive?'true':'false';
  if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}
  const step=afterlifeAutoPlayback.update({distance:afterlifeTravel.distance,now,storyOpen:hostUI.open,cursorActive});
  if(step.closeStory)cancelHostStory();
  if(step.done){
   stopAfterlifeAutoTour();
   if(tourMode==='academic-tour'&&academicTour.stage==='video'){if(!$<HTMLDialogElement>('#academic-video-placeholder-modal').open)openGroupVideoPlaceholder();}
   else void showAcademicTourFinale(true);
   return;
  }
  if(step.hold){
   if(step.snap!==undefined){
    afterlifeTravel={distance:step.snap,velocity:0};
    afterlifeDesiredDistance=step.snap;
    afterlifeAutoProgress=afterlifeRoute.progressAt(step.snap);
    world.setAfterlifePose(afterlifeAutoProgress);
    announceDistrictArrival();
   }else{afterlifeTravel.velocity=0;afterlifeDesiredDistance=afterlifeTravel.distance;}
  }else{
   afterlifeDesiredDistance=step.target!;
   const speed=Math.min(3.5,tourSpeed*1.45);
   afterlifeTravel=tourMode==='academic-tour'&&$('#world').dataset.qualityPreset==='school'
     ?advanceSchoolRail(afterlifeTravel,afterlifeDesiredDistance,wallDelta,speed,4)
     :advanceTravel(afterlifeTravel,afterlifeDesiredDistance,deltaMS/1000,speed,4);
   if(Math.abs(afterlifeTravel.velocity)>.01&&hostUI.open)cancelHostStory();
   afterlifeAutoProgress=afterlifeRoute.progressAt(afterlifeTravel.distance);
   world.setAfterlifePose(afterlifeAutoProgress);
  }
  const railDistance=afterlifeTravel.distance.toFixed(2);
  if($('#world').dataset.afterlifeTravelDistance!==railDistance)$('#world').dataset.afterlifeTravelDistance=railDistance;
  const ch=afterlifeChapterAt(afterlifeAutoProgress);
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
 guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:tourMode==='academic-tour'||academicActive||!!classroomLessons?.open||!!nightOfMemories?.isActive||!!world.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||cdModal.open||ps5Modal.open||document.hidden,now});
 if(nightOfMemories?.isActive||world.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||document.hidden){if(lastCursorHold!=='false'){lastCursorHold='false';experience.dataset.cursorHold='false';}return;}
 if(tourPlaying){
   const cursorActive=pointerIsDown||now<cursorHoldUntil||!$('#visit-tools').hidden||presenterOpen;
   const holdStr=cursorActive?'true':'false';
   if(lastCursorHold!==holdStr){lastCursorHold=holdStr;experience.dataset.cursorHold=holdStr;}
   // Cursor movement must not pause the tour: keep touring regardless of cursor state.
   const playback=tourMode==='academic-tour'?academicPlayback:autoTour;
   const step=playback.update({distance:travel.distance,now,storyOpen:hostUI.open,cursorActive:false});
   if(step.closeStory)cancelHostStory();
   if(step.done){finishGuidedLivingTour();return;}
   if(step.hold){if(step.snap!==undefined){const stop=stops.find(s=>step.stopId?s.id===step.stopId:Math.abs(route.distanceAt(s.progress)-step.snap!)<.5);placeAt(stop?.progress??route.progressAt(step.snap));if(stop&&tourMode==='academic-tour'&&presentGuidedStop(stop.id))return;announceDistrictArrival(stop?.id);}else if(travel.velocity)stopTravel();return;}
   desiredDistance=step.target!;
 }else if(heldTravel.size){desiredDistance=Math.max(0,Math.min(route.length,travel.distance+(heldTravel.has('ArrowUp')||heldTravel.has('PageUp')?-6:6)));}
 else if(manualUntil&&now>manualUntil){manualUntil=0;stopTravel();return;}
 // Guided travel records the real arrival before opening the modal. The distance cap
 // only guards manual input, so the two paths cannot race within the last 2 cm.
 if(academicPlayroomPending()&&!tourPlaying){
  // Closing the case starts the disc animation; the stationary rail must not reopen it.
  if(pendingDiscInsertion?.tourRun===academicTour.runs)return;
  const gate=stops.find(s=>s.id==='playroom');
  if(gate){
   const gateDistance=route.distanceAt(gate.progress);
   if(desiredDistance>=gateDistance&&travel.distance>=gateDistance-.02){placeAt(gate.progress);openCdModal($('#playroom-cd-chip'));return;}
   desiredDistance=Math.min(desiredDistance,gateDistance);
  }
 }
 const previous=travel.distance;
 if(heldTravel.size||manualUntil)travel=advanceManualTravel(travel,desiredDistance,deltaMS/1000,tourSpeed,true);
 else if(tourPlaying&&tourMode==='academic-tour'&&$('#world').dataset.qualityPreset==='school')travel=advanceSchoolRail(travel,desiredDistance,wallDelta,tourSpeed);
 else travel=advanceTravel(travel,desiredDistance,deltaMS/1000,tourSpeed);
 if(Math.abs(travel.distance-previous)>.000001){if(hostUI.open)cancelHostStory();progress=route.progressAt(travel.distance);if(progress>.04)autoStartEntrySoundtrack();if(tourPlaying||heldTravel.size){if(now-lastTourScrollAt>=150){lastTourScrollAt=now;scrollWindowTo(scrollForDistance(travel.distance));}timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;}world.setProgress(progress);syncChapter();scheduleCheckpoint();const td=travel.distance.toFixed(2),ts=Math.abs(travel.velocity).toFixed(2);if(lastTravelDist!==td){lastTravelDist=td;$('#world').dataset.travelDistance=td;}if(lastTravelSpd!==ts){lastTravelSpd=ts;$('#world').dataset.travelSpeed=ts;}}
 if(arrival&&Math.abs(travel.distance-desiredDistance)<.002&&Math.abs(travel.velocity)<.02){const complete=arrival;arrival=undefined;complete();}
}
function jumpTo(id:string,animate=true,onComplete?:()=>void,direct=false){
 if(!world||experience.getAttribute('aria-busy')==='true'){announce('The town is still preparing. You can open the reading view while you wait.');return;}
 const gateIndex=stops.findIndex(s=>s.id==='playroom');
 const requestedIndex=stops.findIndex(s=>s.id===id);
 if(academicPlayroomPending()&&gateIndex>=0&&requestedIndex>=gateIndex){
  id='playroom';
  onComplete=()=>openCdModal($('#playroom-cd-chip'));
 }
 const wasScoreTour=scoreTourEnabled,resumeScoreTour=scoreTourEnabled&&(tourPlaying||cursorPausedTour)&&!userPausedTour;
 pauseTour(!resumeScoreTour);heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore();
 const stop=stops.find(s=>s.id===id)??stops[1];if(exploring)setExplore(false,{glide:false});stopTravel();
 const finishJump=()=>{
  if(wasScoreTour){
   pendingResumeDistance=route.distanceAt(stop.progress);
   if(resumeScoreTour){scoreTourEnabled=true;tourPlaying=true;experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';concertPlayer.resume();}
  }
  onComplete?.();
 };
 if(direct&&!reduced.matches){document.body.classList.add('checkpoint-transition');$('#world').style.opacity='0';directVisitTimer=window.setTimeout(()=>{directVisitTimer=undefined;placeAt(stop.progress);$('#world').style.opacity='1';document.body.classList.remove('checkpoint-transition');finishJump();},180);return;}
 if(animate&&!reduced.matches){arrival=finishJump;desiredDistance=route.distanceAt(stop.progress);narrative.distance=desiredDistance;scrollWindowTo(scrollForDistance(desiredDistance));timeline?.progress(desiredDistance/route.length,true);ScrollTrigger.update();}
 else{placeAt(stop.progress);finishJump();}
}
function toggleRead(value:boolean,focus=true){
 if(readingMode===value)return;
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
  mountReadingGuide();
  reading.hidden=false;experience.hidden=true;rail.hidden=true;
  document.body.classList.add('reading-mode');
  const menu=document.getElementById('site-menu-button');
  if(menu)document.body.append(menu);
  history.replaceState(null,'','#read');scrollWindowTo(0);
  readingMotion.enter();
  if(focus)$('#reading-title').focus();
 }else{
  readingMotion.leave();stopFilmMusic();stopConcertMusic();
  reading.hidden=true;rail.hidden=false;experience.hidden=false;
  document.body.classList.remove('reading-mode');
  const menu=document.getElementById('site-menu-button');
  if(menu&&!menu.classList.contains('site-menu-floating'))visitControls.attachNavElement(menu);
  history.replaceState(null,'',location.pathname);
  readingMode=false;
  scrollWindowTo(scrollForDistance(travel.distance));
  timeline?.scrollTrigger?.enable(false,false);timeline?.scrollTrigger?.refresh();
  world?.setPaused(dialog.open||checkpoint.open);
  if(!exploring&&!world?.exploringUnderworld&&!world?.studying&&!dialog.open&&!checkpoint.open)inputObserver?.enable();
  syncCheckpointHud();
  if(focus){if(typeof restoreDrawerFocus==='function')restoreDrawerFocus($('#menu-button'),document);else $('#menu-button')?.focus({preventScroll:true});}
 }
 $('#world-error').hidden=true;
 refreshCityAudio();
}
function showDrawer(html:string){
 if(scoreTourEnabled)pauseTour();
 fieldQuestions.close(false);
 visitControls.close();
 if(readingMode)worldEntryRequest++;
 heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();
 if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();clearTouch();if(!dialog.open)returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;stopTravel();content.innerHTML=html;if(worldFailed||threeDisabled)disableWorldDestinations(content,'3D is unavailable for this visit. The reading view is available.');world?.setPaused(true);if(!dialog.open)dialog.showModal();document.body.classList.add('details-open');refreshCityAudio();
 if(ambient&&!reduced.matches)gsap.fromTo(dialog,{x:32,opacity:.4},{x:0,opacity:1,duration:.3,ease:'power3.out',clearProps:'transform,opacity'});
}
const heading=(title:string,body:string)=>`<h2 id="drawer-title">${title}</h2>${body}`;
function openDetail(id:string){
 const castPost=classCastAt(id);
 if(castPost){
  const actor=classCastById(castPost.actor)!;
  const screen=actor.id==='class-journalist'?'<button type="button" class="hub-btn is-primary" data-class-cinema>Watch the films</button>':'';
  showDrawer(heading('Meet the class cast',npcConversationHTML(actor.id)+screen));
  bindNpcConversation(content,actor.id);
  content.querySelector<HTMLButtonElement>('[data-class-cinema]')?.addEventListener('click',()=>{
   dialog.addEventListener('close',()=>openTheaterModal(()=>world?.setPaused(false)),{once:true});dialog.close();
  });
  return;
 }
 if(id==='ps5-game'){openPs5Game();return;}
 if(id==='enter-other-world'){enterOtherWorld('terrace');return;}
 if(id.startsWith('night-')){void visitNightPlace(id.slice(6));return;}
 if(id.startsWith('host-')){showHostStory(id.slice(5));return;}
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
 if(id==='underworld-concert'){showDrawer(heading('Plaza de los Ancestros · Band & Gala',`<p class="detail-lead">Afterlife Concert Stage</p><p>The guitarist from Panteón del Cantor is playing the same ivory-and-gold guitar. Find him beside the singer at the front of the band.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button class="primary-button" data-concert-play="1">Play Track 2</button><button class="quiet-button" data-follow-escort="true">Follow Loved One</button></div>`));return;}
 if(id==='burial-vigil'){showDrawer(heading('Traditional Graveside Burial Vigil',`<p class="detail-lead">Fresh Tumba de Tierra</p><p>Before permanent masonry headstones are built, a freshly mounded earthen grave (<span lang="es">tumba de tierra</span>) is swept clean, adorned with a cross of fresh marigold blossoms, wooden <span lang="es">coronas</span> wreaths on easels, glowing veladoras, a smoking copal censer, and a woven <span lang="es">petate</span> mat where grieving loved ones kneel side by side through the night.</p><p class="source-note">Rooted in living cemetery customs across Oaxaca, Michoacán, and central Mexico.</p>`));return;}
 if(id==='tomb-shrine'){showDrawer(heading('The guitarist’s tomb & altar',`<p class="detail-lead">Inside Panteón del Cantor</p><p>Inspired by cinema’s candlelit musician shrines—including the iconic grave altar scene in <em>Coco</em>—this fictional mausoleum places the carved wooden coffin, an inlaid ivory-and-gold guitar, a framed portrait, a charro sombrero, pan de muerto, and glowing tiers of marigolds at the heart of one quiet room.</p><p>Walk all the way around the sarcophagus bier or look up into the vaulted dome and hanging paper banners. Look for this guitar again when the band takes the stage in the World of the Dead. In this story, its player is the same musician honoured here.</p><p class="source-note">Original imagined architecture for this site; real family mausoleums and cemetery vigils belong to the families who care for them.</p>`));return;}
 if(id==='mother-portrait'){showDrawer(heading('In quiet remembrance of Mama',`<p class="detail-lead">Upstairs family bedroom</p><p>Even amid a neighborhood alive with marigolds, music, and street arches, grief stays deeply personal behind closed doors. Upstairs in the quiet bedroom, a daughter sits by candlelight before the framed portrait of her late mother—silver braids, embroidered blouse, and orange shawl—holding a single marigold over her heart as tears fall.</p><p>Día de Muertos makes room for sorrow as honestly as celebration: weeping for someone we miss is part of loving and remembering them.</p>`));return;}
 if(id==='cemetery-altar'){showDrawer(heading('Community cemetery altars',`<p class="detail-lead">Light, marigolds, and shared vigils</p><p>Alongside decorated family graves, outdoor cemetery ofrendas bring together marigold arches, copal incense, sugar skulls, pan de muerto, water, and framed portraits. In places such as Lake Pátzcuaro and Mixquic, families gather beside candlelight and music through the night.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read about cemetery vigil traditions ${icon('arrow')}</a>`));return;}
 if(id==='alebrije'){showDrawer(heading('Spirit guides & alebrijes',`<p class="detail-lead">Guardians along the marigold path</p><p>Beside the cemetery gate sits a friendly Xoloitzcuintli—an ancient Mexican hairless dog associated in Mesoamerican tradition with guiding souls safely on their journey. Above the mausoleum arch perches a bright winged alebrije, a colorful chimeric folk-art creature first dreamed up by Mexico City artisan Pedro Linares and celebrated in Oaxacan woodcarving and animated storytelling.</p><p class="source-note">Inspired by Mexican folk art traditions and animated storytelling; this sculpture is an original 3D creation.</p>`));return;}
 const offering=offerings.find(o=>o.id===id);
 if(offering){showDrawer(heading(offering.name,`<p class="detail-lead">${offering.subtitle}</p><p>${offering.text}</p><p class="source-note">Objects and their meanings vary among families and communities.</p><div class="offering-switches">${offerings.map(o=>`<button data-offering="${o.id}" aria-pressed="${o.id===id}">${o.name}</button>`).join('')}</div>`));return;}
 if(id==='remember'){showMemory();return;}
 if(id==='events'){showDrawer(heading('Real places. Living traditions.',`${documentedEventsHTML()}<h3>Try it in the semester project</h3><p>These classroom activities are illustrative, with suggested project days.</p>${activities.map(a=>`<article class="board-activity"><h3>${a.name}</h3><span>${a.date} · ${a.duration}</span><p>${a.text}</p></article>`).join('')}`));return;}
 if(id==='regions'){showDrawer(heading('Many ways to remember.',`<p>One celebration, many local expressions. This imagined neighborhood brings you into the subject; it does not stand for every community.</p>${regions.map(r=>`<article class="regional-story"><h3>${r.name}</h3><p class="place">${r.place}</p><p>${r.text}</p><a href="${r.source}" target="_blank" rel="noreferrer">Cultural source ${icon('arrow')}</a></article>`).join('')}`));return;}
 if(id==='sources')showDrawer(heading('Made with remembrance.',`<p>An original, imagined neighborhood for The Day of the Dead semester project. The 3D models and environment are authored for the website.</p><h3>Cultural sources</h3><ul class="source-list"><li><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">UNESCO · Indigenous festivity dedicated to the dead</a></li><li><a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH · The origin of Día de Muertos</a></li><li><a href="https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos" target="_blank" rel="noreferrer">Secretaría de Cultura</a></li><li><a href="https://www.inali.gob.mx/detalle/2018-10-31-18-10-36" target="_blank" rel="noreferrer">INALI · Community traditions</a></li></ul><h3>Art & sound</h3><p>The framed Catrina illustration comes from the supplied project reference archive. It is illustrative artwork, not a documentary family portrait. The reading triptych and English storybook plates are original AI-generated project illustrations. Architecture, people and paper patterns were created for this site. Plaster and paving maps use CC0 materials from <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a>.</p><p>The listening room contains six original compositions: guitar and violin, quiet strings, eerie bells, a choral pad and synthesized brass. Its violin samples come from <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 Community Edition</a>, released under CC0. These original pieces do not use film melodies. The optional user-selected film track streams through its external provider. Every stop includes written English and Spanish cultural guidance.</p>`));
}
function showMemory(departing=false){
 memoryDeparture=departing;pauseTour();
 showDrawer(heading('Create & release a memory lantern.',`<p class="detail-lead">At the cemetery candle altar</p><p>Take as long as you need to write a name or memory. Nothing departs until you choose Release lantern. Follow its light into the city, meet your companion, and continue to the Grand Theatre.</p><p class="source-note">A dedication is optional. There is no countdown.</p><form id="memory-form"><label for="dedication">Who are you remembering? <span>(optional)</span></label><input id="dedication" name="dedication" maxlength="120" placeholder="A name, a memory, a little love" autocomplete="off"><button class="primary-button" type="submit">${memory?'Release named lantern across bridge':'Light & release lantern'} ${icon('arrow')}</button></form><div id="memory-saved"${memory?'':' hidden'}><p class="saved-label">A candle &amp; lantern is glowing for</p><p class="saved-dedication"></p><button id="clear-memory" class="text-link">Clear this dedication</button></div><p id="memory-status" role="status"></p>`));
 if(memory){$('.saved-dedication').textContent=memory.dedication;$<HTMLInputElement>('#dedication').value=memory.dedication;}
 $<HTMLInputElement>('#dedication').focus({preventScroll:true});
}
function openMenu(){
 const inAfterlife=!!world?.exploringUnderworld;
 showDrawer(heading('Worlds & Places',`
 ${atlasHTML({
  realm:inAfterlife?'dead':'living',
  living:stops.map(place=>({id:place.id,name:place.name,current:!inAfterlife&&currentChapter===place.id})),
  dead:underworldOrder.map(id=>({id,name:underworldLabels[id],current:inAfterlife&&underworldDest===id})),
  interiors:nightPlaces.map(place=>({id:place.id,name:place.title})),
 })}
 <div class="atlas-actions">
  <button id="menu-night-of-memories" class="primary-button">✦ Night of Memories (10 Chapters)</button>
  <button id="menu-cinematic-studio" class="quiet-button">▸ Cinematic Recording Studio</button>
  <button id="menu-other-world" class="primary-button">Cross with a lantern</button>
  <button id="menu-afterlife-tour" class="quiet-button">Tour the Afterlife</button>
  <button id="menu-afterlife-concert" class="quiet-button">Visit the Grand Opera</button>
  <button id="menu-ps5-game" class="quiet-button">Play DDE 6</button>
  <button id="menu-cd-inspect" class="quiet-button">Inspect 3D Game CD</button>
  <button id="menu-data-files" class="quiet-button">📁 Data / Files</button>
 </div>
 <div class="settings">
  <h3>Visit settings</h3>
  <button id="menu-tour" type="button" class="setting-row" ${worldAvailable?'':'disabled'}><span>${world?.exploringUnderworld?'World of the Dead guided tour':'Automatic town tour'}</span><span>${(tourPlaying||afterlifeAutoTour)?'Pause':'Start'}</span></button>
  <button id="menu-music" type="button" class="setting-row"><span>The listening room</span><span>6 originals ↗</span></button>
  <button id="motion-toggle" type="button" class="setting-row" aria-pressed="${ambient}"><span>Ambient motion</span><span>${ambient?'On':'Off'}</span></button>
  <button id="sound-toggle" type="button" class="setting-row" aria-pressed="${sound}" aria-label="Original music: ${sound?'On':'Off'}"><span>Original music</span><span aria-hidden="true">${sound?'On':'Off'}</span></button>
  <label class="setting-row" for="quality"><span>3D quality</span><select id="quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select></label>
  <p class="source-note">Explore: WASD to walk, arrows to turn, drag to look. Click the PS5 or CD case in the upstairs Playroom to play or inspect.</p>
  <button id="menu-reading" class="text-link">Open complete reading view ${icon('book')}</button>
  <button id="menu-coverage" class="text-link">Project tasks &amp; PDF deliverables ${icon('arrow')}</button>
  <a class="study-file" href="/game.html">Project showcase</a>
  <button id="menu-sources" class="text-link">Sources &amp; artwork ${icon('arrow')}</button>
 </div>`));
 bindAtlas(content);
 const build=document.createElement('p');build.className='source-note';build.textContent=buildStamp;content.append(build);
 if(worldFailed||threeDisabled){
  const note=document.createElement('p');note.setAttribute('role','status');note.textContent='3D places are unavailable for this visit. Reading, documents and music remain available. Reload 3D to try again.';content.prepend(note);
  disableWorldDestinations(content,note.textContent);
  if(startupFailure){const details=document.createElement('details'),summary=document.createElement('summary'),trace=document.createElement('pre');summary.textContent='3D startup details';trace.style.whiteSpace='pre-wrap';trace.textContent='Stage: '+startupStage+'\nBuild: '+__APP_BUILD__+'\n'+startupFailure;details.append(summary,trace);content.append(details);}
 }
 $<HTMLSelectElement>('#quality').value=quality;
 const qualityStatus=document.createElement('p');qualityStatus.id='quality-status';qualityStatus.className='source-note';qualityStatus.setAttribute('role','status');qualityStatus.hidden=true;$('#quality').closest('label')!.after(qualityStatus);
}
// Choosing another recording changes the active source, not the user's saved mute preference.
function suspendOriginalMusic(){sound=false;manualTrackSelected=false;updateSoundButtons();void cityAudio.setEnabled(false,{remember:false});}
function toggleSound(){stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();sound=!sound;try{ storage?.setItem('dia-city-muted', sound?'0':'1'); }catch{};if(sound&&!manualTrackSelected)cityAudio.selectTrack(recommendedTrackForWorld());updateSoundButtons();refreshCityAudio();if(sound)void cityAudio.enable();else{manualTrackSelected=false;void cityAudio.setEnabled(false);}musicLibrary.sync();}
$('#music-button').onclick=toggleSound;
$('#read-button').onclick=()=>void siteMenu?.openPanel({view:'read'});$('.skip-link').onclick=e=>{e.preventDefault();toggleRead(true);};
$('#hear-host').onclick=()=>showHostStory(world?.exploringUnderworld?underworldStoryId():currentChapter);
$('#menu-button').onclick=openMenu;$('#explore').onclick=()=>setExplore(!exploring);
$('.world-header .wordmark').onclick=e=>{e.preventDefault();jumpTo('threshold',true,undefined,true);};
$('#next').onclick=()=>{if(continueAcademicTown())return;autoStartEntrySoundtrack();if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx<underworldOrder.length-1)enterOtherWorld(underworldOrder[idx+1]);}else if(currentChapter==='garden')finishJourney();else jumpTo(adjacentStop(progress,1).id);};
$('#previous').onclick=()=>{if(world?.exploringUnderworld){const idx=underworldOrder.indexOf(underworldDest);if(idx>0)enterOtherWorld(underworldOrder[idx-1]);else returnToLivingWorld();}else jumpTo(adjacentStop(progress,-1).id);};
$('#cp-prev').onclick=()=>$('#previous').click();
$('#cp-next').onclick=()=>$('#next').click();
$('#academic-next-room').onclick=()=>continueAcademicTown();
$('#cp-label').onclick=openMenu;
$('#chapter-action').onclick=()=>{
 if(currentChapter==='preparation'&&tourMode==='academic-tour'&&!exploring){
  // The same authored story, without switching the camera to free roam.
  showHostStory('preparation');return;
 }
 if(currentChapter==='street')jumpTo('home');else if(currentChapter==='garden')finishJourney();else if(currentChapter==='market')void visitNightPlace('memorial-market');else if(currentChapter==='tomb')openDetail('tomb-shrine');else if(currentChapter==='tombs')openDetail('tomb-4-altars');else if(currentChapter==='playroom')openPs5Game();else if(['music-salon','hearth-parlor','family','overlook','celebration','plazuela','everyday-street','crossing','artisan-courtyard','workshop','kitchen','preparation','avenue','cemetery','graves'].includes(currentChapter))setExplore(true);else openDetail(currentChapter==='home'?'flowers':currentChapter==='plaza'?'concert':'remember');};
$('.journey-stops').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return;
 if(b.dataset.stop)jumpTo(b.dataset.stop,false,undefined,true);
 else if(b.dataset.afterlifeStop)enterOtherWorld(b.dataset.afterlifeStop as UnderworldDest);
});
$('.drawer-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});
dialog.addEventListener('close',()=>{if(dialog.open)return;if(!ending&&!world?.isReleasing)theatreCrossingPending=false;musicLibrary.stopExternal();document.body.classList.remove('details-open');world?.setPaused(readingMode||checkpoint.open||cdModal.open||ps5Modal.open||classroomReadingPaused());refreshCityAudio();if(checkpoint.open||cdModal.open||ps5Modal.open||classroomLessons?.open||hostUI.open)return;if(world?.studying){$('#study-next')?.focus({preventScroll:true});return;}if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}restoreDrawerFocus(returnFocus,document);});
$('#checkpoint-close').onclick=()=>checkpoint.close();
checkpoint.addEventListener('close',()=>{if(checkpoint.open)return;wordMotion?.kill();document.body.classList.remove('checkpoint-open');world?.setPaused(readingMode||dialog.open||cdModal.open||ps5Modal.open||classroomReadingPaused());refreshCityAudio();if(dialog.open||cdModal.open||ps5Modal.open||classroomLessons?.open||hostUI.open)return;if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}restoreDrawerFocus($('#menu-button'),document);});
$('#checkpoint-content').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;checkpoint.close();if(b.id==='checkpoint-other-world')enterOtherWorld('terrace');else if(b.id==='checkpoint-candle')showMemory();else if(b.id==='checkpoint-look')setExplore(true);else if(b.id==='checkpoint-continue'){if(currentChapter==='garden')finishJourney();else{const i=stops.findIndex(s=>s.id===currentChapter);jumpTo(stops[i+1].id);}}});
function exitUnderworldExplore(restoreSoundtrack=true){stopAfterlifeAutoTour();afterlifeAutoProgress=0;detachMusicTour();world?.cancelFinale();world?.exploreUnderworld(false);if(restoreSoundtrack)syncWorldSoundtrack(false);document.body.classList.remove('underworld-exploring');renderFooterStops('living');hotspotLayoutAt=0;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;syncEscortTracker();if(!readingMode&&!exploring)inputObserver?.enable();syncChapter(true);if(ending){$('#farewell').hidden=false;$('#farewell').focus({preventScroll:true});}}
function returnToLivingWorld(){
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
 if(scoreTourEnabled&&scorePhase==='crossing'){detachMusicTour();world.cancelFinale();enterOtherWorld('terrace');syncWorldSoundtrack(true);if(resumeAudio)concertPlayer.resume();else concertPlayer.pause();announce(`Crossing skipped. Arrival Terrace, stop 1 of ${afterlifeStopOrder.length}.`);return;}
 world.skipFinale();if(!resumeAudio)concertPlayer.pause();
}
/** Escape during a crossing returns to the walkable memorial with the Living World soundtrack. */
function cancelCrossing(){
 if(!world)return;const resumeAudio=[1,3].includes(concertPlayer.clock.state),musicLed=scoreTourEnabled&&scorePhase==='crossing';
 if(musicLed){detachMusicTour();world.setMode('guided');}world.cancelFinale();
 if(ending)exitEnding();
 document.body.classList.remove('underworld-exploring');renderFooterStops('living');$('#skip-finale').hidden=true;$('#exit-underworld').hidden=true;
 placeAt(1);setExplore(true);world.setPaused(false);syncWorldSoundtrack(false);if(!resumeAudio)concertPlayer.pause();if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncChapter(true);
 const target=$('#finish-journey').hidden?$('#menu-button'):$('#finish-journey');if(typeof restoreDrawerFocus==='function')restoreDrawerFocus(target,document);else target?.focus?.({preventScroll:true});
 announce('Crossing cancelled. You are at the Living World memorial. Use WASD or arrows to walk.');
}
function exitEnding(){crossingRequest++;ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;$('#exit-underworld').hidden=true;$('#touch-controls').hidden=true;document.body.classList.remove('underworld-exploring');hotspotLayoutAt=0;syncEscortTracker();world?.cancelFinale();if(!readingMode&&!exploring)inputObserver?.enable();syncOtherWorldButton();syncChapter(true);}
function persistVisitCheckpoint(id:string,realm:'living'|'afterlife'){
 const discovered=[...new Set([...(savedVisit?.discovered??[]),realm+':'+id])];
 saveCurrentVisit({version:1,world:realm,checkpoint:id,settings:{quality,motion:ambient,challenges:studyGameMode},discovered});
}
function finishGuidedLivingTour(){
 if(!world||ending||world.exploringUnderworld)return;
 if(academicPlayroomPending()){jumpTo('playroom',false);return;}
 placeAt(1);
 theatreCrossingPending=true;
 finishJourney();
}
function finishJourney(){
 if(!world||ending)return;if(academicPlayroomPending()){jumpTo('playroom',false);return;}detachMusicTour();concertPlayer.pause();visitControls.close();cancelHostStory();stopTravel();showMemory(true);
}
function beginCrossing(){
 const goToTheatre=typeof theatreCrossingPending!=='undefined'&&theatreCrossingPending;if(typeof theatreCrossingPending!=='undefined')theatreCrossingPending=false;
 persistVisitCheckpoint('garden','living');
 detachMusicTour();syncWorldSoundtrack(true);
 visitControls.close();
 cancelHostStory();
 if(ending||!world)return;pauseTour();if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);stopTravel();seenCheckpoints.add('garden');placeAt(1);world.setPaused(false);ending=true;inputObserver?.disable();document.body.classList.add('ending-mode');experience.classList.add('ending');$('#finish-journey').hidden=true;$('#skip-finale').hidden=true;syncCheckpointHud();syncEscortTracker();
 const request=++crossingRequest;const depart=()=>{if(!ending||request!==crossingRequest)return;void world!.prepareOtherWorld().then(()=>{if(ending&&request===crossingRequest){$('#skip-finale').hidden=!ambient||reduced.matches;if(goToTheatre){world!.startFinale(memory?.dedication??'',()=>{const givenName=memory?.dedication?.trim()||'Con amor';afterlifeStory.act('terrace','give:'+givenName);syncAfterlifeActivities();if(tourMode==='academic-tour'&&academicTour.stage==='video'){enterOtherWorld('terrace',true,false);return;}if(!ambient||reduced.matches){enterOtherWorld('concert',false,true);}else{theatreArrivalPending=true;enterOtherWorld('terrace',true,false);world?.replayEscort();world?.followEscort();syncEscortTracker();announce('Your lantern has reached the Arrival Terrace. Walking with '+givenName+' to the Grand Theatre.');}});}else world!.startFinale(memory?.dedication??'',()=>{enterOtherWorld('terrace',true,false);});}}).catch(()=>{if(ending&&request===crossingRequest){exitEnding();announce('The other realm could not load. You are safely back at the memorial; try crossing again.');}});};
 if(!reduced.matches){gsap.fromTo($('#world'),{opacity:0},{opacity:1,duration:.65,ease:'power2.out',onComplete:depart});}else depart();
}
$('#finish-journey').onclick=finishJourney;$('#skip-finale').onclick=skipCrossing;$('#farewell-underworld').onclick=()=>{enterOtherWorld('terrace');};$('#exit-underworld').onclick=returnToLivingWorld;$('#farewell-replay').onclick=()=>{guideTour.reset();persistVisitCheckpoint('threshold','living');jumpTo('threshold',true,()=>$('#tour-play').focus({preventScroll:true}),true);};$('#farewell-garden').onclick=()=>jumpTo('garden',true,undefined,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!classEncounter.active&&!nightOfMemories?.isActive&&!dialog.open&&!ps5Modal.open&&!cdModal.open&&!classroomLessons?.open&&performance.now()-ps5ClosingAt>120){if(academicActive){leaveClassroom();return;}if(world?.studying)closeStudy();else if(world?.skyFlightActive){world.stopSkyFlight();syncSkyFlight();restoreDrawerFocus($('#dock-more'),document);}else if(crossingActive())cancelCrossing();else if(afterlifeAutoTour){stopAfterlifeAutoTour();restoreDrawerFocus($('#tour-play'),document);}else if(world?.exploringUnderworld)returnToLivingWorld();else if(exploring)setExplore(false);else if(hostUI.open){cancelHostStory();restoreDrawerFocus($('#hear-host').hidden?$('#menu-button'):$('#hear-host'),document);}}});
content.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.dataset.jump){dialog.close();void readyForVisit().then(ready=>{if(ready)jumpTo(b.dataset.jump!,true,undefined,true);});}
 else if(b.dataset.openDetail){openDetail(b.dataset.openDetail);}
 else if(b.dataset.shoeRepair){const messages:Record<string,string>={sole:'Shoemaker: A new sole gives these shoes many more journeys. Gracias for helping!',laces:'Shoemaker: Fresh laces, ready for dancing. Gracias for helping!',polish:'Shoemaker: A little care brings the leather back to life. Gracias for helping!'};const message=messages[b.dataset.shoeRepair];if(message){$('#shoe-repair-status').textContent=message;announce(message);world?.triggerInteraction('shop');}}
 else if(!b.closest('#music-library')&&b.dataset.concertPlay!==undefined){const idx=Number(b.dataset.concertPlay);playConcertMusic(idx);}
 else if(!b.closest('#music-library')&&b.dataset.concertStop){stopConcertMusic();}
 else if(b.dataset.completeCheckpoint){enterWorldOfDeadConcert(true);}
 else if(b.dataset.visitLivingConcert){enterLivingTownConcert(true);}
 else if(b.dataset.localTrack){manualTrackSelected=true;stopFilmMusic();stopConcertMusic();musicLibrary.stopExternal();cityAudio.selectTrack(b.dataset.localTrack);if(!sound)toggleSound();else refreshCityAudio();announce(`Now playing ${b.dataset.localTrack}.`);}
 else if(b.dataset.openMusic){musicLibrary.open();}
 else if(b.dataset.offering){openDetail(b.dataset.offering);content.querySelector<HTMLButtonElement>(`[data-offering="${b.dataset.offering}"]`)?.focus();}
 else if(b.id==='menu-tour'){dialog.close();$('#tour-play').click();}
 else if(b.id==='menu-coverage'){project.coverage();}
 else if(b.id==='menu-other-world'){dialog.close();void readyForVisit().then(ready=>{if(ready){theatreCrossingPending=false;finishJourney();}});}
 else if(b.id==='menu-afterlife-tour'){dialog.close();void readyForVisit().then(ready=>{if(ready)startAfterlifeAutoTour(true);});}
 else if(b.id==='menu-ps5-game'){openPs5Game();}
 else if(b.id==='menu-cd-inspect'){dialog.close();void readyForVisit().then(ready=>{if(ready)jumpTo('playroom',false,()=>openCdModal($('#menu-button')),true);});}
 else if(b.id==='menu-data-files'){dialog.close();startDataFilesMode();}
 else if(b.id==='menu-night-of-memories'){dialog.close();void launchNightOfMemories();}
 else if(b.id==='menu-cinematic-studio'){dialog.close();void launchCinematicStudio();}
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
 else if(b.id==='clear-memory'){const cleared=clearMemory(storage);memory=null;afterlifeStory.beginLantern('');syncAfterlifeActivities();world?.setMemory(false);$('#memory-saved').hidden=true;$<HTMLInputElement>('#dedication').value='';$('#memory-status').textContent=cleared?'The dedication has been cleared.':'The light is cleared for this visit. Browser storage could not be changed.';$<HTMLButtonElement>('#memory-form button').firstChild!.textContent='Light the candle ';announce('The candle has been cleared.');}
});
content.addEventListener('change',e=>{const el=e.target as HTMLSelectElement;if(el.id==='quality'){quality=el.value;$('#quality-status').hidden=true;world?.setQuality(quality);$<HTMLSelectElement>('#dock-quality').value=quality;}});
content.addEventListener('submit',e=>{
 if((e.target as HTMLElement).id!=='memory-form')return;e.preventDefault();const result=saveMemory(storage,$<HTMLInputElement>('#dedication').value);memory=result.memory;afterlifeStory.beginLantern(memory.dedication);syncAfterlifeActivities();world?.setMemory(true);world?.setLanternName(memory.dedication);$('#memory-saved').hidden=false;$('.saved-dedication').textContent=memory.dedication;$('#memory-status').textContent=result.saved?'Your candle is glowing and ready to cross the Marigold Sky-Bridge.':'Your candle is glowing for this visit. This browser could not save it.';announce('Your remembrance candle and lantern are glowing.');
 if(!readingMode){dialog.close();if(world?.exploringUnderworld){world.replayEscort();world.followEscort();syncEscortTracker();}else if(memoryDeparture||currentChapter==='garden')beginCrossing();else jumpTo('garden',true,beginCrossing,true);}
 else if(!reduced.matches)gsap.fromTo('#memory-saved',{opacity:.2,y:8},{opacity:1,y:0,duration:.6,ease:'power3.out'});
});
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));document.querySelectorAll<HTMLElement>('.activity').forEach(el=>el.hidden=b.dataset.filter!=='All'&&el.dataset.category!==b.dataset.filter);});
document.querySelectorAll<HTMLButtonElement>('[data-walk]').forEach(b=>{
 const sync=()=>{const input=touchMotion(touchPointers.values());world?.setTouch(input.forward,input.turn);};
 const stop=(e:PointerEvent)=>{touchPointers.delete(e.pointerId);sync();};
 b.onpointerdown=e=>{if(!exploring&&!world?.exploringUnderworld)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}touchPointers.set(e.pointerId,b.dataset.walk!);sync();};
 b.onpointerup=stop;b.onpointercancel=stop;b.onlostpointercapture=stop;
});
window.addEventListener('blur',clearTouch);

$('#error-read').onclick=()=>toggleRead(true);$('#reload').onclick=()=>location.reload();$('#render-error-retry').onclick=()=>{$('#render-error').hidden=true;world?.recoverRender();world?.setPaused(false);};$('#render-error-files').onclick=()=>{$('#render-error').hidden=true;startDataFilesMode();};$('#render-error-read').onclick=()=>{$('#render-error').hidden=true;toggleRead(true);};
function worldError(message:string){mountReadingGuide();if(retryWorldButton)retryWorldButton.hidden=false;if(!startupFailure)startupFailure=message;worldFailed=true;worldAvailable=false;disableWorldEntries('3D unavailable for this visit');disableWorldDestinations(content,'3D is unavailable for this visit. The reading view is available.');$('#loading').hidden=true;$('#world-error p').textContent=message;$('#world-error').hidden=false;}
async function startFreeRoam(){
 if(!await readyForVisit())return;
 if(academicActive)leaveClassroom(false);
 setStudyGameMode(false);setGuide(false);presenterOpen=false;renderPresenterPanel();
 tour2Director.dismiss();
 if(ending||world?.exploringUnderworld||progress<.215)jumpTo('street',false,()=>setExplore(true));
 else if(!exploring)setExplore(true);
}

siteMenu=createSiteMenu({
 mode:()=>academicActive?'academic':'journey',
 startAcademic:async()=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();await startAcademicTour();},
 startFree:async()=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();await startFreeRoam();},
 showWorld:async()=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();return !!world&&worldAvailable&&!readingMode;},
 visitStop:async(stop:string)=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();if(academicActive)leaveClassroom(false);if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();if(!world||!worldAvailable||readingMode)return false;if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();if(world.studying)closeStudy();jumpTo(stop,false,()=>{syncChapter(true);checkpointDelay?.kill();},true);return true;},
 visitAfterlife:async(place:string)=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();if(academicActive)leaveClassroom(false);if(threeDisabled||worldFailed)return false;if(readingMode)await enterWorld();else if(!worldAvailable)await prepareWorld();if(!world||!worldAvailable||readingMode)return false;if(dialog.open)dialog.close();if(world.studying)closeStudy();enterOtherWorld((underworldOrder.includes(place as UnderworldDest)?place:'terrace') as UnderworldDest);return true;},
 inspect:async(study:string)=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();await visitStudy(study);},
 openPlaces:()=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();openMenu();},
 openCultureGuide:()=>{if(nightOfMemories?.isActive)nightOfMemories.exitToWebsite();toggleRead(true);},
 startAdventure:()=>{void launchNightOfMemories();},
 startCinematicStudio:()=>{void launchCinematicStudio();},
 videoMode:()=>{void launchCinematicStudio(undefined,'world');},
 isAdventureActive:()=>!!nightOfMemories?.isActive,
 pause:(value:boolean)=>{if(value){crossingAudioPause.hold(crossingActive()&&!scoreTourEnabled);checkpointDelay?.kill();if(checkpoint.open)checkpoint.close();cancelHostStory();if(scoreTourEnabled||tourPlaying)pauseTour();heldTravel.clear();manualUntil=0;stopTravel();clearTouch();inputObserver?.disable();world?.setPaused(true);}else{crossingAudioPause.release(crossingActive()&&!document.hidden&&playbackIntent!=='pause');if(!readingMode){world?.setPaused(classroomReadingPaused());if(!nightOfMemories?.isActive&&!academicActive&&!dialog.open&&!checkpoint.open&&!exploring&&!world?.studying&&!world?.exploringUnderworld&&!ending)inputObserver?.enable();}}},
 place:()=>world?.exploringUnderworld?{realm:'dead',id:underworldDest,name:underworldLabels[underworldDest]}:{realm:'living',id:currentChapter,name:stops.find(s=>s.id===currentChapter)?.name??'the town'},
 announce,
 sound:plazaBandSound,
});
 const siteMenuBtn=document.getElementById('site-menu-button');
 if(siteMenuBtn&&!siteMenuBtn.classList.contains('site-menu-floating'))visitControls.attachNavElement(siteMenuBtn);
if(presenterWindow)void siteMenu.openPanel({view:'guide'});
syncChapter(true);
document.addEventListener('keydown',e=>{
 if(nightOfMemories?.isActive||academicActive||classroomLessons?.open)return;
 if(e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.body.classList.contains('hub-open')&&!fieldQuestions.active&&worldAvailable&&!readingMode&&!ending&&!dialog.open&&!checkpoint.open&&!ps5Modal.open&&!cdModal.open&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLSelectElement)){
  const jBtn=document.getElementById('district-jump-toggle');
  if(jBtn&&!jBtn.hidden){e.preventDefault();jBtn.click();return;}
 }
 if(afterlifeAutoTour&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){stopAfterlifeAutoTour();announce('Guided tour paused for free walking.');return;}
 if(document.body.classList.contains('hub-open')||fieldQuestions.active||!world||e.ctrlKey||e.metaKey||e.altKey||world.studying||world.exploringUnderworld||readingMode||ending||exploring||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||(e.target instanceof Element&&!!e.target.closest('#visit-tools')))return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();jumpTo(e.key==='Home'?'threshold':'garden',false,undefined,true);return;}
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)&&!(e.target instanceof HTMLAnchorElement)){e.preventDefault();if(!e.repeat)$('#tour-play').click();return;}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();if(scoreTourEnabled){detachMusicTour();concertPlayer.resume();}pauseTour();cancelHostStory();gsap.killTweensOf(window);arrival=undefined;heldTravel.add(e.key);manualUntil=0;}
});
document.addEventListener('keyup',e=>{if(heldTravel.delete(e.key)){e.preventDefault();if(!heldTravel.size)stopTravel();}});
window.addEventListener('pointermove',e=>{
 if(!tourPlaying&&!cursorPausedTour)return;
 // The tour control is not a movement: the sample is still recorded so that leaving
 // it cannot look like a gesture, but crossing its boundary never raises a hold.
 const overControl=!!(e.target instanceof Element&&e.target.closest('#tour-play'));
 if(pointerIntent.move(e.clientX,e.clientY,overControl))cursorHoldUntil=pointerIntent.holdUntil;
},{passive:true});
let playroomDownX=0,playroomDownY=0;
window.addEventListener('pointerdown',e=>{
 playroomDownX=e.clientX;playroomDownY=e.clientY;
 if(e.target instanceof Element&&e.target.closest('#tour-play'))return;
 pointerIsDown=true;pointerIntent.press(true);
 if(tourPlaying||cursorPausedTour||afterlifeAutoTour)cursorHoldUntil=performance.now()+1000;
},{passive:true});
let playroomHoverAt=0;
$('#world').addEventListener('pointermove',e=>{
 const now=performance.now();if(now-playroomHoverAt<110)return;playroomHoverAt=now;
 if(nightOfMemories?.isActive||!world||readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world.studying||world.exploringUnderworld){$('#world').style.cursor='';return;}
 const act=world.pickPlayroomAction(e.clientX,e.clientY);
 $('#world').style.cursor=act?'pointer':'';
},{passive:true});
$('#world').addEventListener('click',e=>{
 if(nightOfMemories?.isActive||!world||readingMode||ending||dialog.open||checkpoint.open||ps5Modal.open||cdModal.open||world.studying||world.exploringUnderworld)return;
 if(Math.hypot(e.clientX-playroomDownX,e.clientY-playroomDownY)>8)return;
 const act=world.pickPlayroomAction(e.clientX,e.clientY);
 if(act==='cd')openCdModal($('#playroom-cd-chip'));
 else if(act==='ps5')openPs5Game();
});
const clearPointerHold=()=>{pointerIsDown=false;pointerIntent.press(false);};
window.addEventListener('pointerup',clearPointerHold,{passive:true});
window.addEventListener('pointercancel',clearPointerHold,{passive:true});
window.addEventListener('blur',()=>{clearPointerHold();pauseTour();heldTravel.clear();manualUntil=0;stopTravel();});
const narrative={distance:0};let timeline:gsap.core.Timeline|undefined;
async function readyForVisit(){
 if(threeDisabled||worldFailed)return false;
 if(readingMode)await enterWorld();
 else if(!worldAvailable)await prepareWorld();
 return !!world&&worldAvailable&&!readingMode;
}
function prepareWorld(){
 if(!worldReady){
  experience.setAttribute('aria-busy','true');$('#loading').hidden=false;
  // Paint the entry screen and loading status before creating all town geometry.
  worldReady=new Promise<boolean>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>void startWorld().then(resolve))));
 }
 return worldReady;
}
async function enterWorld(destination?:string){
 if(threeDisabled||worldFailed){announce('The complete reading view is available. 3D is unavailable for this visit.');return;}
 const request=++worldEntryRequest,button=document.querySelector<HTMLButtonElement>('#return-world');
 if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Preparing the town…';}
 const ready=worldAvailable||await prepareWorld();
 button?.removeAttribute('aria-busy');
 if(button&&!worldFailed){button.disabled=false;button.innerHTML=returnWorldLabel;}
 if(ready&&request===worldEntryRequest&&!dialog.open){toggleRead(false);if(destination)jumpTo(destination,false,undefined,true);}
}
async function setLoadingStage(stage:string){startupStage=stage;$('#loading .loading-label').textContent=stage;}
async function startWorld(){
 try{
  await setLoadingStage('Loading 3D code');
  const [{createWorld},{createTour2Director},{createTour2Guide},{createPalette}]=await Promise.all([
   import('./world/runtime'),import('./tour2/director'),import('./tour2/guide'),import('./world/materials'),
  ]);
  await setLoadingStage('Building the town');
  world=await createWorld($('#world'),worldError,message=>{quality='balanced';const select=document.querySelector<HTMLSelectElement>('#quality');if(select)select.value='balanced';const status=document.querySelector<HTMLElement>('#quality-status');if(status){status.textContent=message;status.hidden=false;}announce(message);},message=>{$('#render-error-msg').textContent=message;$('#render-error').hidden=false;world?.setPaused(true);},stage=>{void setLoadingStage(stage);},
    tourMode==='academic-tour'||qaParams.get('room')==='street'?()=>{
      $('#world').classList.remove('world-cover');
      $('#loading').classList.add('loading-build-ahead');
    }:undefined);
  await setLoadingStage('Applying visit settings');
  world.setQuality(quality);world.setMemory(!!memory);world.setRemembranceProgress(afterlifeStory.completed.length/afterlifeStopOrder.length);world.setMotion(savedVisit?ambient:!reduced.matches);world.setTourExhibits(document.body.dataset.mode==='academic-tour');world.setGuide(guideTour.enabled);world.setStudyMode(studyGameMode);ambient=savedVisit?ambient:!reduced.matches;
  await setLoadingStage('Preparing the first frame');
  await world.ready;
  await setLoadingStage('Connecting visit controls');
  // The session observes the world's camera rather than keeping a second
  // opinion about who owns it: the world is the only writer of the camera.
  const ownedWorld=world;
  tourSession.bindCamera({ownership:()=>ownedWorld.cameraOwnership(),recordReset:(reason:string)=>ownedWorld.recordCameraReset(reason)});
  world.onStudy(openStudy,piece=>project.piece(piece),(id,choice)=>{const t=trailTasks.find(x=>x.id===id);return t&&t.correct===choice?'correct':'wrong';});world.onActivityAnswer(choice=>project.choose(choice));project.sync();$<HTMLSelectElement>('#dock-quality').value=quality;$('#dock-motion').setAttribute('aria-pressed',String(ambient));$('#dock-motion').textContent=ambient?'Motion: On':'Motion: Off';experience.setAttribute('aria-busy','false');document.querySelectorAll<HTMLButtonElement>('#tour-play').forEach(b=>b.disabled=false);$('#loading').hidden=true;$('#loading').classList.remove('loading-build-ahead');$('#world').classList.remove('world-cover');syncAfterlifeActivities();if(new URLSearchParams(location.search).has('qa'))(window as unknown as {__world:unknown}).__world=world;
  // ── R35 tour2 hook wiring (integrator) ──
  const tour2Guide=createTour2Guide(world.qa.scene,createPalette());
  // The arrival film refreshes the sun's shadow map every few frames, not every frame.
  const filmShadows=createShadowPacer(world.qa.renderer);
  tour2Director=createTour2Director({
    camera:world.camera,
    arriveInWallTime:$('#world').dataset.qualityPreset==='school',
    host:$('#tour2-hud')!,
    guide:tour2Guide,
    onEvent:event=>{
      experience.dataset.tour2=event.type==='stop-presented'||event.type==='stop-arrive'?`stop:${event.stopId}`:event.type;
      if(event.type==='arrival-start')filmShadows.begin();
      else if(event.type==='arrival-end'){
        filmShadows.end();
        const enter=pendingAcademicEntry;pendingAcademicEntry=undefined;enter?.();
      }
      else if(event.type==='tour-dismiss'){if(tourMode!=='academic-tour'&&!exploring)setExplore(true);}
    },
    onExit:()=>{
      filmShadows.end();
      if(exploring)setExplore(false);
      pauseTour(true);setTourMode(null);hideWorldShell();
      announce('You left the guided tour. Choose a visit to continue.');
    },
  });
  (window as unknown as {__tour2:unknown}).__tour2=tour2Director;
  const hotspotButtons=world.hotspots.map(h=>{const button=document.createElement('button');const isCast=!!classCastAt(h.id);button.className=isCast?'world-hotspot class-cast-nameplate':'world-hotspot';button.dataset.object=h.id;if(isCast)button.setAttribute('aria-label','Talk with '+h.label);button.innerHTML=`<span class="hotspot-dot"></span><span>${h.label}</span>`;button.onclick=()=>{openDetail(h.id);if(!isCast)tour2Director.completeActiveObjective();};button.hidden=true;$('#hotspots').append(button);return {h,button,width:0,height:44};});
  const hotspots=$('#hotspots');
  const measureHotspots=()=>{
   const probes=hotspotButtons.map(({button})=>{
    const probe=button.cloneNode(true) as HTMLButtonElement;
    probe.hidden=false;probe.style.visibility='hidden';return probe;
   });
   hotspots.append(...probes);
   probes.forEach((probe,i)=>{
    const rect=probe.getBoundingClientRect();hotspotButtons[i].width=rect.width;hotspotButtons[i].height=rect.height;
   });
   probes.forEach(probe=>probe.remove());
   hotspotLayoutAt=0;
  };
  measureHotspots();window.addEventListener('resize',measureHotspots);void document.fonts.ready.then(measureHotspots);
  world.onExploreInput(()=>{if(afterlifeAutoTour)stopAfterlifeAutoTour();if(scoreTourEnabled){const inDead=world?.exploringUnderworld;detachMusicTour();if(!inDead)setExplore(true);if(!userStoppedSoundtrack)concertPlayer.resume();}if(hostUI.open)cancelHostStory();});
  // ── R35 interact hook wiring (integrator) ──
  const interactSystem=createInteractionSystem({onEvent:(ev:any)=>{announce(ev.label??ev.type);}} as any);
  const interactInput=createInteractionInput({system:interactSystem,getTarget:()=>null as any,onResult:(ev:any)=>{if(ev)announce(ev.label??ev.type);}} as any);
  document.addEventListener('keydown',(e:KeyboardEvent)=>interactInput.keydown(e));
  document.addEventListener('keyup',(e:KeyboardEvent)=>interactInput.keyup(e));
  const driveModel=createDriveModel();
  (window as unknown as {__interact:unknown;__drive:unknown}).__interact=interactSystem;(window as unknown as {__interact:unknown;__drive:unknown}).__drive=driveModel;
  let lastLanternPlaying:boolean|null=null,lastHudFrame=-Infinity;
  const homeOfferingExtras=new Set(['water','flowers','candles','skull']);
  world.onFrame(()=>{nightOfMemories?.captureRenderedFrame();const now=performance.now()/1000;if(world&&tour2Director){filmShadows.tick();tour2Director.update(now,world.camera.position);if(tour2Director.state==='tour')world.setProgress(tour2Director.tourProgress());}const hudNow=performance.now();if(hudNow-lastHudFrame<42&&hotspotLayoutAt!==0)return;lastHudFrame=hudNow;publishTourState();syncSkyFlight();if(theatreArrivalPending){if(!world!.exploringUnderworld)theatreArrivalPending=false;else if(world!.escortStatus().arrived){theatreArrivalPending=false;enterOtherWorld('concert',true,true);announce('You have arrived at the Grand Opera Auditorium.');}else if(!world!.followingEscort)theatreArrivalPending=false;}bridgeCaption.hidden=!!nightOfMemories?.isActive||!(ending&&world!.isReleasing);if(!bridgeCaption.hidden){const phase=$('#world').dataset.worldOfTheDead,caption=phase==='crossing'?'Across the marigold bridge':phase==='escort'||phase==='concert'?'A remembered life welcomes you':phase==='received'?'The Land of the Dead · a city of remembered lives':'Carry a light for someone you remember';if(bridgeCaption.textContent!==caption)bridgeCaption.textContent=caption;}updateWalkedPlace();persistVisit();refreshCityAudio();syncEscortTracker();syncContextAction();if(studyGameMode){project.sync();studyUI.sync();}
    else if(world!.studying){studyUI.sync();studyUI.nearby(null,true);}
    else if(!nightOfMemories?.isActive&&!academicActive&&!classroomLessons?.open){
      studyUI.hideDetails();
      const nearby=exploring&&!world!.exploringUnderworld&&
        !dialog.open&&!checkpoint.open&&!cdModal.open&&!ps5Modal.open&&!ending?world!.studyNearby(true):null;
      studyUI.nearby(nearby,!nearby);
    }
    fieldQuestions.update(null,true);const stop=stops.find(s=>s.id===currentChapter);guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:tourMode==='academic-tour'||academicActive||!!classroomLessons?.open||!!nightOfMemories?.isActive||!!world!.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||cdModal.open||ps5Modal.open||document.hidden,now:performance.now()});const releasing=world!.isReleasing;if(lastLanternPlaying!==releasing){lastLanternPlaying=releasing;experience.classList.toggle('lantern-playing',releasing);}const showHotspots=!nightOfMemories?.isActive&&!world!.skyFlightActive&&!world!.followingEscort&&directVisitTimer===undefined&&!world!.studying&&!readingMode&&!dialog.open&&!releasing&&(progress>.23||world!.exploringUnderworld||currentChapter==='threshold');if(showHotspots){refreshHotspotLayout();const projected=hotspotButtons.map(({h,button,width,height})=>{const pt=world!.project(h.position,h.id);const castPost=classCastAt(h.id);const castOnStage=!castPost||(castPost.realm==='living'?(castPost.id!=='class-guide:gate'||tourMode!=='academic-tour'||progress>=.268):castPost.id==='class-afterlife:terrace');const range=castPost?(world!.exploringUnderworld?10:12):world!.exploringUnderworld?(h.id==='afterlife-alebrije'?88:28):11;const chapterMatch=h.chapter==='underworld'?world!.exploringUnderworld:(h.chapter==='any'||currentChapter===h.chapter||exploring||world!.exploringUnderworld);const homeFocused=!homeOfferingExtras.has(h.id)||world!.exploringUnderworld||(exploring&&pt.distance<2.6)||document.activeElement===button;return {...pt,width,height,focused:document.activeElement===button,eligible:homeFocused&&castOnStage&&(progress>.23||world!.exploringUnderworld||!!castPost)&&(!castPost||castPost.realm===(world!.exploringUnderworld?'dead':'living'))&&pt.visible&&pt.distance<range&&chapterMatch&&hotspotInViewingArea(h.id,world!.exploringUnderworld,world!.camera.position.x)};});const stageBounds=world!.theatreViewBounds();const placed=placeHotspots(projected,{width:$('#world').clientWidth,height:$('#world').clientHeight},[...hotspotPanels,...stageBounds],8,stageBounds.length>0||(!world!.exploringUnderworld&&currentChapter==='home'));hotspotButtons.forEach(({button},i)=>{const pt=placed.get(i),shown=!!pt;if(button.hidden===shown)button.hidden=!shown;if(pt){const x=`${pt.x}px`,y=`${pt.y}px`;if(button.style.left!==x)button.style.left=x;if(button.style.top!==y)button.style.top=y;}});}else{for(const {button} of hotspotButtons)if(!button.hidden)button.hidden=true;}});
  const sizeRail=()=>{railSpan=Math.max(32000,route.length*TRAVEL.pixelsPerMeter)+innerHeight;rail.style.height=`${railSpan}px`;};sizeRail();
  timeline=gsap.timeline({scrollTrigger:{trigger:rail,start:'top top',end:'bottom bottom',scrub:true},onUpdate:()=>{if(nightOfMemories?.isActive||world?.studying||world?.exploringUnderworld||fieldQuestions.active||tourPlaying||heldTravel.size||manualUntil||ending||exploring||readingMode||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||academicActive||classroomLessons?.open||performance.now()<programmaticScrollUntil)return;desiredDistance=Math.max(0,Math.min(route.length,Math.max(travel.distance-1,Math.min(travel.distance+1,narrative.distance))));manualUntil=performance.now()+110;}});
  timeline.fromTo(narrative,{distance:0},{distance:route.length,duration:1,ease:'none',immediateRender:true},0);stops.forEach(s=>timeline!.addLabel(s.id,route.distanceAt(s.progress)/route.length));
  inputObserver=Observer.create({target:window,type:'wheel,touch',preventDefault:true,allowClicks:true,lockAxis:true,ignore:'dialog,#reading,#world-study,#inspect-discovery,#host-story,#bottom-dock-shell,#visit-dock,#dock-more,#visit-tools,#presenter-panel,#escort-tracker,#checkpoint-hud,#concert-player,#touch-controls,#sky-flight-controls,#night-of-memories-root,.nom-studio-bar,input,textarea,select,.journey-stops',onStopDelay:.09,onStop:()=>{if(manualUntil&&!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onRelease:()=>{if(!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onChangeY:self=>{
    if(nightOfMemories?.isActive||academicActive||classroomLessons?.open||fieldQuestions.active||world?.studying||ending||readingMode||exploring||dialog.open||checkpoint.open||cdModal.open||ps5Modal.open||world?.exploringUnderworld||tourPlaying||guideTour?.pending)return;if(hostUI.open)cancelHostStory();const delta=self.event.type==='wheel'?self.deltaY:-self.deltaY;if(Math.abs(delta)<2)return;if(progress>.9995&&delta>0){finishJourney();return;}pauseTour();heldTravel.clear();manualUntil=performance.now()+110;gsap.killTweensOf(window);arrival=undefined;
    desiredDistance=Math.max(0,Math.min(route.length,scrollIntent(travel.distance,desiredDistance,delta*tourSpeed)));scrollWindowTo(scrollForDistance(desiredDistance));ScrollTrigger.update();
  }});
  gsap.ticker.add(advanceJourney);
  window.addEventListener('resize',()=>{hotspotLayoutAt=0;if(readingMode)return;const desired=desiredDistance;sizeRail();ScrollTrigger.refresh();scrollWindowTo(scrollForDistance(desired));ScrollTrigger.update();});
  if(readingMode){world.setPaused(true);inputObserver.disable();timeline.scrollTrigger?.disable(false);}else{scrollWindowTo(0);ScrollTrigger.refresh();}
  worldAvailable=true;syncChapter(true);return true;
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
document.addEventListener('visibilitychange',()=>{lastRailTickAt=0;tour2Director?.resetFrameClock();if(document.hidden){clearTouch();musicLibrary.stopExternal();stopFilmMusic();if(!scoreTourEnabled)pauseTour();heldTravel.clear();manualUntil=0;stopTravel();cancelHostStory();}refreshCityAudio();});
window.addEventListener('pagehide',e=>{musicLibrary.stopExternal();readingMotion.leave();stopFilmMusic();stopConcertMusic();cancelHostStory();if(e.persisted)return;nightOfMemories?.dispose();inputObserver?.kill();gsap.ticker.remove(advanceJourney);timeline?.scrollTrigger?.kill();timeline?.kill();world?.dispose();cityAudio.dispose();});

const entryParams=new URLSearchParams(location.search),requestedStudio=entryParams.get('studio'),requestedMode=entryParams.get('mode');
if(requestedStudio==='fr'||requestedStudio==='de')queueMicrotask(()=>project.languages(requestedStudio));
else if(!presenterWindow&&entryParams.get('dde')==='math')queueMicrotask(()=>void openPs5Game($('#tour-play'),true));
else if(requestedMode==='adventure'||entryParams.get('adventure')==='1')queueMicrotask(()=>void launchNightOfMemories(entryParams.get('chapter')||undefined));
else if(!presenterWindow&&entryParams.has('film'))queueMicrotask(()=>void launchCinematicStudio(undefined,'world'));
else if(requestedMode==='studio'||entryParams.get('shot'))queueMicrotask(()=>void launchCinematicStudio(entryParams.get('shot')||undefined,entryParams.get('shot')?'shots':undefined));

function persistVisitSettings(){const value=savedVisit??{version:1,world:'living',checkpoint:'street',discovered:[]};saveCurrentVisit({...value,settings:{quality,motion:ambient,challenges:studyGameMode}});}
document.addEventListener('change',e=>{if(['quality','dock-quality'].includes((e.target as HTMLElement).id))persistVisitSettings();});
document.addEventListener('click',e=>{if(['dock-motion','motion-toggle'].includes((e.target as HTMLElement).closest('button')?.id||''))persistVisitSettings();});

/* ─── Three-mode controller ─── */
let academicBridgeDone=false;
let guidedStudyDone:(()=>void)|undefined;
const guidedStopsSeen=new Set<string>();
const academicTour=createAcademicTourFlow({rallyDone:()=>academicBridgeDone});
const chooserEl=$('#mode-chooser')!;
const dataFilesEl=$('#data-files');
const worldEl=$('#world')!;
const experienceEl=$('#experience')!;
function setTourMode(m:ModeId|null){
 if(m!==tourMode&&classEncounter.active){classEncounter.cancel();world?.setPaused(false);}
 if(m!=='academic-tour'&&m!=='data-files'&&tourMode==='academic-tour'){
  pendingAcademicEntry=undefined;guidedStudyDone=undefined;academicPlayback.pause();delete experience.dataset.academicArrival;academicTour.exit();
 }
 document.body.dataset.mode=m??'';tourMode=m;world?.setTourExhibits(m==='academic-tour');
}
/** Cross-fade helpers for entry-screen transitions. No hard cuts, no white flashes. */
const ENTRY_FADE_MS=350;
let entryFadeTimer:number|undefined;
/** Overlapping cross-fade: outEls fade out while inEls fade in simultaneously,
 *  both animating over ~0.35s. Opacity/transform only — no layout work during
 *  the fade. Caller must set inEls.hidden=false before calling so they're
 *  already in the layout; crossFade only animates opacity. */
function crossFade(outEls:HTMLElement[],inEls:HTMLElement[],onComplete?:()=>void){
  window.clearTimeout(entryFadeTimer);
  const outgoing=outEls.filter(el=>!el.hidden&&!inEls.includes(el));
  const finish=()=>{
    for(const el of outgoing){el.hidden=true;el.classList.remove('entry-fade-out');}
    for(const el of inEls)el.classList.remove('entry-fade-out');
    onComplete?.();
  };
  for(const el of inEls){el.hidden=false;el.classList.toggle('entry-fade-out',!reduced.matches);}
  if(reduced.matches){finish();return;}
  if(inEls[0])void inEls[0].offsetHeight;
  for(const el of inEls)el.classList.remove('entry-fade-out');
  for(const el of outgoing)el.classList.add('entry-fade-out');
  entryFadeTimer=window.setTimeout(finish,ENTRY_FADE_MS);
}
function showWorldShell(){
  worldEl.removeAttribute('aria-hidden');
  experienceEl.removeAttribute('aria-hidden');
  if(dataFilesEl)dataFilesEl.hidden=true;
  worldEl.hidden=false;
  experienceEl.hidden=false;
  crossFade([chooserEl],[worldEl,experienceEl],()=>refreshCityAudio(true));
}
function hideWorldShell(){
  worldEl.removeAttribute('aria-hidden');
  experienceEl.removeAttribute('aria-hidden');
  if(dataFilesEl)dataFilesEl.hidden=true;
  chooserEl.hidden=false;
  crossFade([worldEl,experienceEl],[chooserEl]);
}
let dataFilesFromWorld=false;
let dataFilesReturnMode:ModeId|null=null;
function showDataFilesShell(){
  if(!dataFilesEl)return;
  // Build the subject catalogue before the fade so nothing pops in mid-transition
  renderDataFiles();
  dataFilesEl.removeAttribute('aria-hidden');
  dataFilesEl.hidden=false;
  dataFilesEl.setAttribute('data-visible','true');
  const smb=document.getElementById('site-menu-button');
  if(smb)smb.hidden=true;
  crossFade([worldEl,experienceEl,chooserEl],[dataFilesEl],()=>$('#dfiles-close').focus({preventScroll:true}));
  refreshCityAudio(true);
}
function startAcademicTour(){if(academicActive)leaveClassroom(false);setTourMode('academic-tour');setStudyGameMode(false);guideTour.reset();setGuide(true,false);showWorldShell();if(navigator.userActivation?.isActive)startGuidedMusic();return beginAcademicTour();}
function startDataFilesMode(){dataFilesReturnMode=tourMode;dataFilesFromWorld=tourMode==='academic-tour'||tourMode==='free-roam';setTourMode('data-files');showDataFilesShell();}
function chooseTourMode(m:ModeId){if(m==='academic-tour')startAcademicTour();else if(m==='free-roam'){setTourMode('free-roam');showWorldShell();void startFreeRoam();}else startDataFilesMode();}
function continueAcademicTown(){
 if(classEncounter.active)return true;
 if(tourMode!=='academic-tour'||!world||world.exploringUnderworld||readingMode||ending)return false;
 if(academicPlayroomPending()&&currentChapter==='playroom'){openCdModal($('#playroom-cd-chip'));return true;}
 if(pendingAcademicEntry||guidedStudyDone||classroomLessons?.open||cdModal.open||ps5Modal.open||$<HTMLDialogElement>('#academic-theater-modal').open)return true;
 cancelHostStory();
 if(!tourPlaying)resumeGuidedAcademic();
 academicPlayback.continue();
 return true;
}
function resumeGuidedAcademic(){
 if(tourMode!=='academic-tour'||!world||readingMode)return;
 if(exploring)setExplore(false,{glide:false});
 stopTravel();world.setPaused(false);academicPlayback.start();tourPlaying=true;
 tourSession.setPhase(TOUR_PHASE.TOUR);
 experience.dataset.touring='true';syncOtherWorldButton();
}
function finishGuidedPlayroom(){
 if(academicTour.stage!=='rally')return;
 if(academicTour.advance().next==='theater'){guidedStopsSeen.add('playroom');resumeGuidedAcademic();}
}
function presentClassEncounter(id:string,after:()=>void){
 if(!world||!Object.hasOwn(classEncounters,id)||classEncounter.active)return false;
 const run=academicTour.runs;
 const scene=world;
 const wasPaused=scene.isPaused();
 scene.setPaused(true,false);
 const opened=classEncounter.show(id,()=>{
  scene.setPaused(false);
  if(tourMode==='academic-tour'&&academicTour.runs===run&&world===scene)after();
 });
 if(!opened&&!wasPaused)scene.setPaused(false);
 return opened;
}
function presentGuidedStop(id:string,afterCast=false){
 if(!world||guidedStopsSeen.has(id))return false;
 if(!afterCast&&Object.hasOwn(classEncounters,id)&&presentClassEncounter(id,()=>{
  if(!presentGuidedStop(id,true))resumeGuidedAcademic();
 })){pauseTour(false);return true;}
 experience.dataset.academicArrival=id;
 if(id==='playroom'&&academicPlayroomPending()){
  openCdModal($('#playroom-cd-chip'));
  return true;
 }
 guidedStopsSeen.add(id);
 if(id==='celebration'&&academicTour.stage==='theater'){
  pauseTour(false);
  openTheaterModal(()=>{academicTour.advance();resumeGuidedAcademic();});
  return true;
 }
 if(id==='home'||id==='tomb'||id==='preparation'){
  world.triggerInteraction('candle');
  cityAudio.playInteractionChime('candle');
 }
 if(id!=='street'&&id!=='graves'&&id!=='garden')return false;
 const stationId={street:'culture',graves:'anatomy',garden:'reflection'}[id]!;
 const station=classroomRoute.find(item=>item.id===stationId)!;
 pauseTour(false);
 const run=academicTour.runs;
 const resume=()=>{classroomLessons?.close(false);if(academicTour.runs===run)resumeGuidedAcademic();};
 const openLesson=async (lesson:ClassroomStation,next=resume)=>{
  try{await loadClassroom();}catch{announce('The exhibit could not open. Its notes are available in Subjects & Downloads.');next();return;}
  if(academicTour.runs!==run||tourMode!=='academic-tour')return;
  world?.setPaused(true);
  classroomLessons!.show(lesson,{
   guided:{number:stops.findIndex(stop=>stop.id===id)+1,total:stops.length},
   done:next,
   leave:()=>{classroomLessons?.close(false);academicTour.exit();setTourMode('free-roam');world?.setPaused(false);setExplore(true);},
   launchGame:()=>undefined,
  });
 };
 const next=id==='graves'
  ?()=>void openLesson(classroomRoute.find(item=>item.id==='chemistry')!)
  :resume;
 if(id==='street'||id==='graves'){
  announce(station.speaker+' presents '+station.title+'. Use the exhibit controls and choose Continue tour when ready.');
  openLegacyStudy(stationId,false);
  if(world.studying){guidedStudyDone=next;$('#study-close').textContent='Continue tour';studyUI.sync();return true;}
 }
 void openLesson(station,next);
 return true;
}
async function beginAcademicTour(){
 pendingAcademicEntry=undefined;guidedStudyDone=undefined;classEncounter.reset();guidedStopsSeen.clear();delete experience.dataset.academicArrival;
 academicBridgeDone=false;academicTour.begin();academicPlayback.reset(1);
 const run=academicTour.runs;
 pauseTour(false);
 const ready=!threeDisabled&&!worldFailed&&(worldAvailable||await prepareWorld());
 if(tourMode!=='academic-tour'||academicTour.runs!==run)return;
 if(!ready){toggleRead(true);readingMusicConsent=sound;void startAcademicJourney();return;}
 if(readingMode)toggleRead(false,false);
 if(exploring)setExplore(false,{glide:false});
 if(ending)exitEnding();else if(world?.exploringUnderworld)exitUnderworldExplore(false);
 world?.resetPlayroomDisc();
 placeAt(0);
 const begin=()=>{if(tourMode==='academic-tour'&&academicTour.runs===run&&!presentGuidedStop('threshold'))resumeGuidedAcademic();};
 if(reduced.matches)begin();
 else{pendingAcademicEntry=begin;tour2Director.start({afterFilm:'hold'});}
}
const chooserBtns=Array.from(chooserEl.querySelectorAll<HTMLButtonElement>('.mode-btn'));
const chooserLighter=$<HTMLInputElement>('#chooser-lighter');
chooserLighter.checked=quality==='low';
chooserLighter.onchange=()=>{
 quality=chooserLighter.checked?'low':'auto';
 $<HTMLSelectElement>('#dock-quality').value=quality;
 world?.setQuality(quality);
};
chooserBtns.forEach((btn,i)=>{
 btn.onclick=()=>{const m=btn.dataset.mode as ModeId;if(m)chooseTourMode(m);};
 btn.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();chooserBtns[(i+1)%chooserBtns.length].focus();}
  else if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();chooserBtns[(i-1+chooserBtns.length)%chooserBtns.length].focus();}
  else if(e.key==='Home'){e.preventDefault();chooserBtns[0].focus();}
  else if(e.key==='End'){e.preventDefault();chooserBtns[chooserBtns.length-1].focus();}
 });
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Tab'||chooserEl.hidden||document.body.classList.contains('site-menu-open')||document.body.classList.contains('hub-open')||document.querySelector('dialog[open]'))return;
 const menuBtn=document.getElementById('site-menu-button');
 const items=[...chooserBtns,$<HTMLButtonElement>('#chooser-cinema'),chooserLighter,...(menuBtn&&menuBtn.getClientRects().length>0?[menuBtn]:[])].filter(el=>!el.hasAttribute('disabled'));
 if(!items.length)return;
 const first=items[0],last=items[items.length-1];
 if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first.focus();}
});
// Deep links
if(location.search.includes('mode=data-files')){queueMicrotask(()=>startDataFilesMode());}else if(location.search.includes('mode=free-roam')){queueMicrotask(()=>{setTourMode('free-roam');showWorldShell();void startFreeRoam();});}else if(location.search.includes('mode=academic-tour')){queueMicrotask(()=>startAcademicTour());}else{chooserEl.hidden=false;setTourMode(null);queueMicrotask(()=>chooserEl.focus({preventScroll:true}));}

/* ─── Data / Files mode: catalogue every project asset, no WebGL ─── */
type DFile={subject:string;label:string;type:'pdf'|'video'|'image'}&
 ({href:string;missing?:false}|{pending:string;missing:true});
const dfSubjects:{id:string;name:string;color:string}[]=[
 {id:'math',name:'Mathematics',color:'#e86f15'},
 {id:'english',name:'English Language Arts',color:'#8a4fff'},
 {id:'social',name:'Social Studies',color:'#f4b353'},
 {id:'french',name:'French',color:'#06b6d4'},
 {id:'german',name:'German',color:'#10b981'},
 {id:'ict',name:'ICT',color:'#fb923c'},
 {id:'biology-chemistry',name:'Biology & Chemistry',color:'#34d399'},
];
const dfAssets:DFile[]=[
 {subject:'math',label:'Worked calculations for the bridge functions',href:'/project/math.pdf',type:'pdf'},
 {subject:'math',label:'Route graph (all six functions)',href:'/project/route-graph.pdf',type:'pdf'},
 {subject:'math',label:'Car & road measurements',href:'/project/car-road-math.pdf',type:'pdf'},
 {subject:'math',label:'Archived bridge-game sample (not the rally)',href:'/project/current-3d-course.mp4',type:'video'},
 {subject:'english',label:'English class video',pending:'class-video.mp4',type:'video',missing:true},
 {subject:'english',label:'English chapter index',pending:'english-chapters.pdf',type:'pdf',missing:true},
 {subject:'english',label:'Short story: The Lantern on the Marigold Bridge',href:'/project/story.pdf',type:'pdf'},
 {subject:'english',label:'Group presentation PDF',href:'/project/presentation.pdf',type:'pdf'},
 {subject:'english',label:'Group video script',href:'/project/video-script.pdf',type:'pdf'},
 {subject:'social',label:'Group 2 invitation pamphlet',href:'/project/brochure.pdf',type:'pdf'},
 {subject:'social',label:'Teacher guide',href:'/project/teacher-guide.pdf',type:'pdf'},
 {subject:'social',label:'Sources and verification notes',href:'/project/sources.pdf',type:'pdf'},
 {subject:'french',label:'French interview script',href:'/project/french-interview.pdf',type:'pdf'},
 {subject:'french',label:'French interview video',href:'/project/interviews/fr.mp4',type:'video'},
 {subject:'french',label:'French interview poster',href:'/project/interviews/fr.jpg',type:'image'},
 {subject:'german',label:'German interview script',href:'/project/german-interview.pdf',type:'pdf'},
 {subject:'german',label:'German comic bonus film',href:germanBonusFilm,type:'video'},
 {subject:'german',label:'German comic',href:'/academics/german-comic.jpg',type:'image'},
 {subject:'ict',label:'CD front cover',href:'/project/cd-front.png',type:'image'},
 {subject:'ict',label:'CD back cover',href:'/project/cd-back.png',type:'image'},
 {subject:'ict',label:'Finished game disc artwork',href:'/project/game-disc.png',type:'image'},
 {subject:'ict',label:'CD print proof',href:'/project/cd-proof.pdf',type:'pdf'},
 {subject:'biology-chemistry',label:'Science poster',href:'/project/science-poster.pdf',type:'pdf'},
 {subject:'biology-chemistry',label:'Biology and chemistry research',href:'/project/research.pdf',type:'pdf'},
];
function renderDataFiles(){
 const shell=document.querySelector<HTMLElement>('.dfiles-shell')!;
 shell.innerHTML='';
 let html='';
 for(const subj of dfSubjects){
  const match=dfAssets.filter(a=>a.subject===subj.id);
  const anchor=`df-${subj.id==='biology-chemistry'?'bio-chem':subj.id}`;const optional=subj.id==='english'?' <span class="dfiles-optional">(optional background)</span>':'';const items=match;html+=`<section class="dfiles-subject" id="${anchor}"><h3>${subj.name}${optional}</h3><div class="dfiles-list">${items.length?items.map(a=>`<article class="dfiles-item"><span>${a.label}${subj.id==='english'&&!a.missing&&a.href==='/project/story.pdf'?' <span class="dfiles-optional">· optional background</span>':''}</span><span class="dfiles-meta">${a.type.toUpperCase()}</span>${a.missing?'<span class="dfiles-empty">Not yet supplied</span>':`<a href="${a.href}"${a.type==='video'?'':' download'} target="_blank" rel="noopener">${a.type==='video'?'Watch':'Download'}</a>`}</article>`).join(''):`<p class="dfiles-empty">No files listed for this subject yet.</p>`}</div></section>`;
 }
 shell.innerHTML=html;
}
const dfClose=$('#dfiles-close');if(dfClose)dfClose.onclick=()=>{
  const fromWorld=dataFilesFromWorld,returnMode=fromWorld?dataFilesReturnMode:null;
  dataFilesFromWorld=false;dataFilesReturnMode=null;setTourMode(returnMode);
  const smb=document.getElementById('site-menu-button');
  if(smb)smb.hidden=false;
  if(fromWorld){
    worldEl.removeAttribute('aria-hidden');
    experienceEl.removeAttribute('aria-hidden');
    crossFade([dataFilesEl,chooserEl],[worldEl,experienceEl]);
  }else{
    crossFade([dataFilesEl,worldEl,experienceEl],[chooserEl],()=>chooserBtns[0]?.focus({preventScroll:true}));
  }
};
if(qaParams.get('qa')==='1'){
 void import('./qa-screenshot.mjs').then(({captureProductionStop})=>captureProductionStop(qaParams,{
  async open(){
   if(threeDisabled||worldFailed)return false;
   showWorldShell();
   const ready=worldAvailable||await prepareWorld();
   if(ready&&readingMode)toggleRead(false,false);
   return ready;
  },
  visit(id:string){
   if(id==='opera')return enterOtherWorld('concert');
   return jumpTo(id,false);
  },
  state:()=>({chapter:currentChapter,realm:$('#world').dataset.realm,destination:underworldDest}),
  frame:()=>world!.qa.captureFrame(),
 })).catch(error=>Object.assign(window,{__qaReady:false,__qaError:String(error)}));
}
