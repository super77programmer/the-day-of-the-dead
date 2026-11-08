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
import {nightPlaces} from './world/night-locations.mjs';
import {createHostStoryUI} from './host-story-ui';
import {documentedEventsHTML} from './documented-events';
import {createTourPlayback,highlightStops} from './tour-playback.mjs';
import {touchMotion} from './explore-input.mjs';
import {createLearningTrailUI} from './learning-trail-ui';
import './visit-polish.css';
import {createVisitControls} from './visit-controls';
import {exhibits,exhibitById} from './world-learning-data.mjs';
import {createWorldStudyUI,learningCollectionHTML} from './world-study-ui';
import {createProjectController} from './project-adventure';
import {createJourneyBackupUI} from './journey-backup-ui';
import {createCourseRecorder,saveRecording} from './project-recording';
import {createFieldQuestions} from './field-questions';
import {eastDestinations} from './world/east-district.mjs';
import {createReadingMotion} from './reading-motion';
import './immersive-controls.css';
import './reading-editorial.css';
import './audit-improvements.css';
import {townMapHTML} from './town-map';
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
<div id="experience" data-questions="false" data-chapter="threshold" aria-busy="true">
 <header class="world-header"><a class="wordmark" href="#threshold" aria-label="Día de Muertos, return to the entrance">${icon('flower')}<span>Día de<br>Muertos</span></a><nav aria-label="Experience controls"><button id="guide-button" class="quiet-button" aria-label="Toggle the arrival guide" aria-pressed="false">${icon('compass')}<span>Guide</span></button><button id="read-button" class="quiet-button" aria-label="Read the story and cultural guide">${icon('book')}<span>Read</span></button><button id="discoveries-button" class="quiet-button" aria-label="Open your discoveries">${icon('flower')}<span>Notebook</span></button><button id="menu-button" class="quiet-button" aria-label="Open the journey menu">${icon('menu')}<span>Journey</span></button></nav></header>
 <section class="chapter-caption" aria-live="polite" aria-atomic="true"><h1 id="chapter-title">Follow the light.</h1><p id="chapter-description"></p><button id="chapter-action" class="text-link" hidden></button><button id="hear-host" class="text-link" hidden aria-controls="host-story">Hear the host ${icon('book')}</button></section>
 <p class="sr-only" lang="en">Welcome to the Day of the Dead. <span lang="es">Bienvenidos al Día de Muertos.</span></p>
 <div id="hotspots" class="hotspots"></div><p class="walk-help">WASD / arrows to walk · drag to look<br><span class="question-walk-help">Find glowing ? markers · E or tap to interact</span><span class="world-walk-help">Explore at your pace · Map shows the landmarks</span></p>
 <div class="journey-footer"><button id="previous" class="round-button" aria-label="Previous place">${icon('back')}</button><div class="tour-controls"><button id="tour-play" aria-pressed="false" disabled>Tour</button><label>Speed <select id="tour-speed"><option value="1">1×</option><option value="1.8" selected>1.8×</option><option value="2.5">2.5×</option><option value="3">3×</option></select></label></div><div class="journey-position"><span id="place-name">The threshold</span><div class="journey-stops" aria-label="Places in the journey">${stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id==='threshold'?' aria-current="step"':''}><span></span></button>`).join('')}</div></div><button id="next" class="round-button" aria-label="Enter the neighborhood">${icon('arrow')}</button></div>
 <div class="movement-tools"><button id="explore" class="quiet-button" hidden>${icon('compass')}<span>Explore</span></button><button id="music-button" class="quiet-button" aria-pressed="false"><span aria-hidden="true">♪</span><span>Music</span></button><button id="film-music" class="quiet-button">♫ Godfather</button><span id="movement-hint">Scroll to follow the light</span></div>
 <div id="touch-controls" hidden aria-label="Walking controls"><button data-walk="left" aria-label="Turn left">${icon('back')}</button><div><button data-walk="forward" aria-label="Walk forward">${icon('arrow')}</button><button data-walk="back" aria-label="Walk backward">${icon('back')}</button></div><button data-walk="right" aria-label="Turn right">${icon('arrow')}</button></div>
 <div class="intro-actions"><button id="start-trail" class="primary-button trail-intro" disabled>Begin the six levels ${icon('flower')}</button><button id="enter-guided" class="text-link" disabled>Explore with guide & music ${icon('arrow')}</button><button id="skip-intro" class="text-link" disabled><span><strong>Explore the world</strong><small>Walk freely at your own pace</small></span> ${icon('arrow')}</button><button id="enter-questions" class="primary-button" disabled><span><strong>Explore with questions</strong><small>Find questions along your journey</small></span> ${icon('flower')}</button></div>
 <button id="finish-journey" class="primary-button" hidden>Release a lantern & finish ${icon('arrow')}</button>
 <button id="skip-finale" class="quiet-button" hidden>Skip to the farewell ${icon('arrow')}</button>
 <section id="farewell" hidden aria-labelledby="farewell-title" tabindex="-1"><h2 id="farewell-title">Thank you for sharing this journey.</h2><p class="sr-only" lang="es">Gracias por acompañarnos.</p><p>Carry the light of those you love with you.</p><div><button id="farewell-replay" class="primary-button">Begin again ${icon('arrow')}</button><button id="farewell-garden" class="text-link">Return to the memorial</button></div></section>
</div>
<div id="film-player" class="background-soundtrack" hidden aria-hidden="true"><div id="film-frame"></div></div>
<div id="loading" role="status"><span></span>Preparing a place for you…</div>
<div id="world-error" hidden role="status"><p></p><button id="error-read">Continue in the reading view</button><button id="reload">Reload 3D</button></div>
<main id="reading" class="culture-guide" hidden>${renderReadingGuide({documentedEventsHTML:documentedEventsHTML()})}</main>
<dialog id="drawer" aria-labelledby="drawer-title"><button class="drawer-close round-button" aria-label="Close details">${icon('close')}</button><div id="drawer-content"></div></dialog>
<dialog id="checkpoint" aria-labelledby="checkpoint-title"><button id="checkpoint-close" class="round-button" aria-label="Close this story">${icon('close')}</button><div id="checkpoint-content"></div></dialog>
<div id="lantern-message" hidden role="status"></div><p id="announcement" class="sr-only" role="status"></p>`;
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const dialog=$<HTMLDialogElement>('#drawer'),content=$('#drawer-content'),experience=$('#experience'),rail=$('#journey-rail'),reading=$('#reading');
// Touring must remain reachable even while the entrance hides its destination strip.
const visitControls=createVisitControls(experience,()=>{clearTouch();heldTravel.clear();manualUntil=0;stopTravel();world?.clearInput();});
const readingMotion=createReadingMotion(reading);
const touchPointers=new Map<number,string>();
function clearTouch(){touchPointers.clear();world?.setTouch(0,0);}
reading.querySelector('.cg-pages')!.insertAdjacentHTML('beforeend',learningCollectionHTML());
initializeReadingGuide(reading,{visit:(id:string)=>{void enterWorld(id);}});
const checkpoint=$<HTMLDialogElement>('#checkpoint'),seenCheckpoints=new Set<string>();let checkpointDelay:gsap.core.Tween|undefined,wordMotion:gsap.core.Timeline|undefined;
let world:World|undefined,progress=0,readingReturnProgress=0,currentChapter='threshold',exploring=false,readingMode=false,ambient=true,quality='auto',returnFocus:HTMLElement|null=null;
let questionMode=false,clueQuestion='';
let ending=false,tourPlaying=false,tourSpeed=1.8,manualUntil=0,programmaticScrollUntil=0;
let directVisitTimer:number|undefined;
let hotspotLayoutAt=0,hotspotPanels:DOMRect[]=[],lastWorldUI=0;
function refreshHotspotLayout(){const now=performance.now();if(now-hotspotLayoutAt<200)return;hotspotLayoutAt=now;hotspotPanels=['.world-header','.trail-hud','#level-arrival','#visit-dock','#visit-tools','#touch-controls','#world-study','#field-discovery','#field-question'].flatMap(selector=>{const element=document.querySelector<HTMLElement>(selector);if(!element)return[];const rect=element.getBoundingClientRect();return rect.width&&rect.height&&getComputedStyle(element).visibility!=='hidden'?[rect]:[];});}
function hotspotSpaceAvailable(x:number,y:number,width:number){return !hotspotPanels.some(r=>x+width/2>r.left-8&&x-width/2<r.right+8&&y+20>r.top-8&&y-20<r.bottom+8);}
let worldReady:Promise<boolean>|undefined,worldAvailable=false,worldFailed=false,worldEntryRequest=0;
const threeDisabled=new URLSearchParams(location.search).has('no3d');
const returnWorldLabel=$('#return-world').innerHTML;
function disableWorldEntries(message:string){const button=$<HTMLButtonElement>('#return-world');button.disabled=true;button.removeAttribute('aria-busy');button.textContent=message;reading.querySelectorAll<HTMLButtonElement>('[data-culture-visit],[data-study-visit]').forEach(b=>{b.disabled=true;b.title=message+'. The learning trail is available in reading mode.';});}
function cancelDirectVisit(){if(directVisitTimer!==undefined){clearTimeout(directVisitTimer);directVisitTimer=undefined;}$('#world').style.opacity='1';}
const heldTravel=new Set<string>();
const route=createRouteMeasure(journeyPose);
let tourRoute='full';
const selectedTourStops=()=>stops.filter(s=>tourRoute==='full'||highlightStops.includes(s.id));
let autoTour=createTourPlayback(selectedTourStops().map(s=>route.distanceAt(s.progress)));
$('#tour-route').onchange=event=>{pauseTour();stopTravel();tourRoute=(event.target as HTMLSelectElement).value;autoTour=createTourPlayback(selectedTourStops().map(s=>route.distanceAt(s.progress)));$('#tour-summary').textContent=tourRoute==='highlights'?'Eight landmarks, with brief fades between places. The full world stays open.':'Full town: a continuous walk through all 31 destinations.';};
$('#town-map').onclick=()=>showDrawer(townMapHTML(world?.camera.position.toArray()??journeyPose(progress).position,currentChapter,questionMode));
content.addEventListener('click',event=>{const button=event.target instanceof Element?event.target.closest<HTMLElement>('[data-map-stop]'):null;if(button?.dataset.mapStop){dialog.close();jumpTo(button.dataset.mapStop,false,undefined,true);}});
function pauseTour(){autoTour.pause();tourPlaying=false;experience.dataset.touring='false';$('#tour-play').setAttribute('aria-pressed','false');$('#tour-play').textContent='Tour';$('#tour-play').setAttribute('aria-label','Start automatic tour');}
function startSelectedTour(){if(!world)return;if(exploring)setExplore(false);heldTravel.clear();manualUntil=0;stopTravel();checkpointDelay?.kill();autoTour.start({includeFirst:progress<.001});tourPlaying=true;experience.dataset.touring='true';$('#tour-play').setAttribute('aria-pressed','true');$('#tour-play').textContent='Pause';$('#tour-play').setAttribute('aria-label','Pause automatic tour');visitControls.close();}
$('#tour-play').onclick=()=>{if(tourPlaying){pauseTour();stopTravel();}else startSelectedTour();};
$('#start-selected-tour').onclick=startSelectedTour;
$('#look-sensitivity').oninput=event=>world?.setLookSensitivity(Number((event.target as HTMLInputElement).value));
$('#tour-speed').onchange=e=>{tourSpeed=Number((e.target as HTMLSelectElement).value);};
let travel={distance:0,velocity:0},desiredDistance=0,inputObserver:Observer|undefined,arrival:(()=>void)|undefined;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storage:Storage|null=null;try{storage=localStorage;}catch{}
let memory=readMemory(storage),sound=false,narratorSpeaking=false,readingMusicConsent=false;
function arrivedTrailStop(){const stop=stops.find(s=>s.id===currentChapter);return !readingMode&&stop&&Math.abs(route.distanceAt(stop.progress)-travel.distance)<1.5&&Math.abs(travel.velocity)<.3?stop.id:null;}
const studyUI=createWorldStudyUI({mount:experience,world:()=>world,open:openStudy,close:closeStudy,show:showDrawer,announce,legacyQuiz:()=>learningTrail.active,returnQuestion:()=>{const id=clueQuestion;closeStudy();if(id)fieldQuestions.open(id);},record:()=>courseRecorder.toggle(),languages:()=>project.languages('fr')});
const project=createProjectController({storage,world:()=>world,visit:visitStudy,show:showDrawer,announce,finish:()=>{dialog.close();closeStudy();finishJourney();}});
const learningTrail=createLearningTrailUI({study:level=>{const ex=exhibits.find(e=>e.level===level);if(ex)openStudy(ex.id);},mount:experience,content,storage,show:html=>{pauseTour();showDrawer(html);},visit:id=>{dialog.close();if(readingMode)toggleRead(false,false);jumpTo(id,false,undefined,true);},arrival:arrivedTrailStop,isOpen:()=>dialog.open,reading:()=>readingMode,entries:[$<HTMLButtonElement>('#start-trail'),$<HTMLButtonElement>('#reading-trail')],levels:(active,states)=>{world?.setLevelProgress(active,states);hotspotLayoutAt=0;},finish:()=>{dialog.close();finishJourney();},leave:()=>dialog.close(),announce});
const fieldQuestions=createFieldQuestions({mount:experience,storage,model:project.model,world:()=>world,prepare:()=>{visitControls.close();pauseTour();stopTravel();cancelHostStory();clearTouch();world?.clearInput();},inspect:id=>{openStudy(id);clueQuestion=id;experience.dataset.clue='true';studyUI.showQuestionReturn(true);},show:showDrawer,announce,requirements:()=>project.coverage()});
let courseRecordingURL:string|undefined;
const courseRecorder=createCourseRecorder(()=>world,announce,(blob,name)=>{if(readingMode||dialog.open||!world?.studying){saveRecording(blob,name);return;}if(courseRecordingURL)URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=URL.createObjectURL(blob);showDrawer(`<h2 id="drawer-title">Your course recording</h2><video class="language-film" src="${courseRecordingURL}" controls playsinline></video><p>Review the actual course and its equations, then download your video before closing.</p><a class="study-file" href="${courseRecordingURL}" download="${name}">Download my course recording</a>`);});
dialog.addEventListener('close',()=>{if(courseRecordingURL){URL.revokeObjectURL(courseRecordingURL);courseRecordingURL=undefined;}});
const backupUI=createJourneyBackupUI({storage,snapshot:()=>({application:'dia-de-muertos',version:1,data:{project:JSON.parse(project.model.export()),found:fieldQuestions.found,evidence:JSON.parse(project.exportTaskEvidence())}}),show:showDrawer,reload:()=>location.reload()});
$('#journey-backup').onclick=backupUI.open;
const readingBackup=document.createElement('button');readingBackup.className='cg-start';readingBackup.textContent='Save & restore journey →';readingBackup.onclick=backupUI.open;reading.querySelector('.cg-hero-actions')!.append(readingBackup);
$('#project-requirements').onclick=()=>project.coverage();
$('#discoveries-button').hidden=true;
$('#discoveries-button').onclick=()=>fieldQuestions.notebook();
function beginVisit(withQuestions:boolean){questionMode=withQuestions;experience.dataset.questions=String(withQuestions);$('#discoveries-button').hidden=!withQuestions;world?.setQuestionsEnabled(withQuestions);learningTrail.pause();jumpTo('street',true,()=>setExplore(true));}
const explorationStops=stops.filter(s=>s.id!=='threshold').map(stop=>({stop,position:journeyPose(stop.progress).position}));
function updateExplorationPlace(){if(!exploring||!world||world.studying||fieldQuestions.active)return;const camera=world.camera.position;let nearest:typeof explorationStops[number]|undefined,distance=5.5;for(const station of explorationStops){const d=Math.hypot(camera.x-station.position[0],camera.y-station.position[1],camera.z-station.position[2]);if(d<distance){distance=d;nearest=station;}}if(nearest&&nearest.stop.id!==currentChapter){progress=nearest.stop.progress;travel={distance:route.distanceAt(progress),velocity:0};desiredDistance=travel.distance;world.setProgress(progress);syncChapter(true);}}
function closeStudy(){courseRecorder.stop();if(!world?.studying)return;world.closeStudy();clueQuestion='';delete experience.dataset.clue;studyUI.showQuestionReturn(false);experience.dataset.study='none';studyUI.sync();$('#menu-button').focus({preventScroll:true});if(!readingMode&&!dialog.open&&!exploring)inputObserver?.enable();}
function openStudy(id:string){if(!world||readingMode)return;clueQuestion='';delete experience.dataset.clue;studyUI.showQuestionReturn(false);fieldQuestions.close(false);if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();visitControls.close();cancelHostStory();pauseTour();stopTravel();clearTouch();heldTravel.clear();inputObserver?.disable();world.setPaused(false);if(world.openStudy(id)){experience.dataset.study=id;studyUI.sync();project.enter(id);studyUI.sync();$(world.studyState()?.challenge?'#study-game':'#study-next').focus({preventScroll:true});announce(`Inspecting ${exhibitById(id)?.name}. Use the page arrows, tap the model, or choose Aa for text and sources.`);}}
async function visitStudy(id:string){const ex=exhibitById(id);if(!ex)return;if(!worldAvailable||readingMode)await enterWorld();if(!world||readingMode)return;jumpTo(ex.stop,false,()=>openStudy(id),true);}
reading.addEventListener('click',event=>{const b=event.target instanceof Element?event.target.closest<HTMLElement>('[data-study-visit]'):null;if(b?.dataset.studyVisit)void visitStudy(b.dataset.studyVisit);});
$('#start-trail').onclick=()=>learningTrail.start();
$('#reading-trail').onclick=()=>learningTrail.start();
function stopFilmMusic(){$('#film-frame').replaceChildren();$('#film-player').hidden=true;const button=$('#film-music');button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play The Godfather in the background');button.textContent='♫ Godfather';}
$('#film-music').setAttribute('aria-pressed','false');$('#film-music').setAttribute('aria-label','Play The Godfather in the background');
$('#film-music').onclick=()=>{if(!$('#film-player').hidden){stopFilmMusic();return;}if(sound)toggleSound();musicLibrary.stopExternal();const frame=document.createElement('iframe');frame.title='The Godfather background soundtrack';frame.src='https://www.youtube.com/embed/AJgE_dLWsuQ?autoplay=1&loop=1&playlist=AJgE_dLWsuQ&rel=0&playsinline=1&origin='+encodeURIComponent(location.origin);frame.allow='autoplay; encrypted-media';frame.tabIndex=-1;frame.referrerPolicy='strict-origin-when-cross-origin';$('#film-frame').replaceChildren(frame);$('#film-player').hidden=false;$('#film-music').setAttribute('aria-pressed','true');$('#film-music').setAttribute('aria-label','Stop The Godfather background music');$('#film-music').textContent='♫ Stop Godfather';visitControls.close();};
const cityAudio=createCityAudio({onState:(state:string)=>{$('#world').dataset.music=state;if(state==='unavailable'){sound=false;updateSoundButtons();musicLibrary.sync();announce('The music could not load. You can continue the full journey.');}}});
const musicLibrary=createMusicLibrary({content,show:showDrawer,play:id=>{readingMusicConsent=readingMode;stopFilmMusic();cityAudio.selectTrack(id);if(!sound)toggleSound();else refreshCityAudio();},stop:()=>{stopFilmMusic();if(sound)toggleSound();},selected:()=>cityAudio.selected,playing:()=>sound,volume:()=>cityAudio.volume,setVolume:value=>cityAudio.setVolume(value)});
$('#sound-library').onclick=()=>musicLibrary.open();
$('#reading-music').onclick=()=>musicLibrary.open();
function updateSoundButtons(){for(const id of ['music-button','sound-toggle']){const button=document.querySelector<HTMLButtonElement>('#'+id);if(button){button.setAttribute('aria-pressed',String(sound));if(id==='sound-toggle')button.lastElementChild!.textContent=sound?'On':'Off';}}}
function refreshCityAudio(){const listening=(dialog.open&&!!content.querySelector('#music-library'))||(readingMode&&readingMusicConsent);cityAudio.update({position:listening?[-19.5,1.75,-31.2]:(world?.camera.position.toArray()??journeyPose(progress).position),paused:(readingMode&&!readingMusicConsent)||(dialog.open&&!content.querySelector('#music-library'))||checkpoint.open||document.hidden,ducked:narratorSpeaking,quiet:!listening&&(ending||['cemetery','graves','garden'].includes(currentChapter))});}
const hostUI=createHostStoryUI({mount:experience,prepare:()=>{stopTravel();checkpointDelay?.kill();seenCheckpoints.add(currentChapter);},speaking:(id,active)=>{world?.setHostSpeech(id,active);narratorSpeaking=active;refreshCityAudio();},closed:()=>{document.body.classList.remove('host-story-open');($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}});
function cancelHostStory(){hostUI.cancel();document.body.classList.remove('host-story-open');}
function showHostStory(id:string){if(checkpoint.open)checkpoint.close();hostUI.show(id);document.body.classList.add('host-story-open');}
const guideTour=createGuideTour({show:(id:string)=>showHostStory(id)});
function setGuide(value:boolean){guideTour.setEnabled(value);world?.setGuide(value);checkpointDelay?.kill();$('#guide-button').setAttribute('aria-pressed',String(value));announce(value?'Guide enabled. Stories begin when you arrive at a place.':'Guide turned off.');if(!value)cancelHostStory();}
$('#guide-button').onclick=()=>setGuide(!guideTour.enabled);
$('#enter-guided').onclick=()=>{learningTrail.pause();setGuide(true);if(!sound)toggleSound();jumpTo('street');};
const captions:Record<string,{title:string;description:string;action?:string}>={
 threshold:{title:'Follow the light.',description:''},
 street:{title:'Every memory\nfinds its way home.',description:'In Mexico, Día de Muertos welcomes the memory of loved ones with flowers, food, and candlelight. November 1 and 2 are days to remember, together.',action:'Step into the home'},
 home:{title:'A place at\nthe table, always.',description:'Families arrange ofrendas: offerings for those they remember. A favorite food, a portrait, water, and flowers make that welcome personal.',action:'Discover the offerings'},
 family:{title:'There is room\nfor everyone.',description:'A meal, a story, a familiar laugh. In this imagined home, remembrance brings the family together around the table.',action:'Look around the family home'},
 playroom:{title:'Small joys,\nshared.',description:'Upstairs, two children share a game while the family gathers below. This imagined home makes room for everyday life alongside remembrance.',action:'Look around the playroom'},
 overlook:{title:'A home full\nof life.',description:'A private bedroom and a shared study sit beside the children’s playroom. Explore the upstairs rooms, then return along the same staircase.',action:'Explore the bedroom & lounge'},
 celebration:{title:'Stay a little.\nCelebrate together.',description:'Follow the warm lights into a courtyard filled with food, dancing, and company. A gathering imagined for our neighborhood.',action:'Explore the courtyard'},
 plazuela:{title:'The life\nof the square.',description:'Under the covered shops, bread is shared and flowers are gathered. Neighbors meet by the fountain while a family prepares its courtyard for the evening.',action:'Explore the square'},
 'everyday-street':{title:'A place\ncalled home.',description:'Neighbors prepare flowers beside a bicycle repair porch. Everyday work and family homes share this street with the celebration. Stop beside the bench and look into the porch.',action:'Walk along the street'},
 crossing:{title:'Follow the marigolds.',description:'Across the water, another part of the neighborhood glows with lanterns. This imagined crossing follows the flower-lined paths of our journey.',action:'Explore the crossing'},
 market:{title:'An evening of color.',description:'Flowers, bread, handmade objects, and conversation fill this imagined market. Look up: warm windows and roof terraces carry the neighborhood into the night.',action:'Explore the market'},
 workshop:{title:'Made with care.',description:'Step inside a home where paper flowers and decorations are taking shape. This imagined workshop shows neighbors preparing the welcome together.',action:'Look around the workshop'},
 kitchen:{title:'A taste of home.',description:'Bread, cookware, and a shared table fill this family kitchen. Food can carry memories of people we love; this home is an original imagined scene.',action:'Explore the kitchen'},
 preparation:{title:'Room for our memories.',description:'A family arranges a portrait, flowers, and a garland. Every home has its own way of making space for remembrance.',action:'Look around this home'},
 avenue:{title:'A neighborhood, alive.',description:'Children play, neighbors talk, and families prepare flowers. Everyday life fills these imagined streets on the way to the cemetery.',action:'Explore the neighborhood'},
 cemetery:{title:'A light for every memory.',description:'Families in many communities visit cemeteries, decorating graves with flowers, candles, and offerings. Follow the open paths to look closely.',action:'Walk among the flowers'},
 graves:{title:'Love stays with us.',description:'Flowers, food, and candlelight can make remembrance personal. These fictional graves imagine the care families bring to their loved ones; customs vary across communities.',action:'Explore the cemetery'},
 plaza:{title:'Life fills\nthe streets.',description:'Music, dancing, and contemporary parades make room for joy. Intimate family observances are just as important; every community celebrates in its own way.',action:'Open the community board'},
 garden:{title:'One last light.',description:'The journey ends here, beside the cemetery. Leave a name with a candle, take a quiet moment, then follow a lantern into the sky.',action:'Light a remembrance candle'},
};
for(const place of eastDestinations)captions[place.id]={title:place.name,description:place.description,action:'Explore this place'};
function announce(text:string){$('#announcement').textContent=text;}
function checkpointStory(id:string){
 cancelHostStory();
 const story=checkpoints[id];if(!story||ending||readingMode||exploring||dialog.open||checkpoint.open||world?.isReleasing)return;
 seenCheckpoints.add(id);stopTravel();world?.setPaused(true);
 $('#checkpoint-content').innerHTML=`<h2 id="checkpoint-title" aria-live="polite"></h2><p class="checkpoint-translation">${story.english}</p><p class="checkpoint-story">${story.text}</p><a class="checkpoint-source" href="${story.source}" target="_blank" rel="noreferrer">Explore the cultural source ${icon('arrow')}</a><div class="checkpoint-actions">${id==='garden'?`<button id="checkpoint-candle" class="primary-button">Light a remembrance candle ${icon('flower')}</button>`:`<button id="checkpoint-look" class="primary-button">Look around here ${icon('compass')}</button>`}<button id="checkpoint-continue" class="text-link">${id==='garden'?'Release a lantern & finish':'Continue the journey'} ${icon('arrow')}</button></div>`;
 document.body.classList.add('checkpoint-open');checkpoint.showModal();refreshCityAudio();
 const title=$('#checkpoint-title');
 const words=(text:string)=>{title.replaceChildren(...text.split(' ').map(word=>{const span=document.createElement('span');span.className='morph-word';span.textContent=word+' ';return span;}));};
 words(story.english);title.lang='en';
 if(!reduced.matches){wordMotion=gsap.timeline().to(title.children,{opacity:0,y:-5,rotationX:20,filter:'blur(3px)',duration:.65,stagger:.04,ease:'power2.in',delay:12,onComplete:()=>{words(story.spanish);title.lang='es';gsap.fromTo(title.children,{opacity:0,y:6,rotationX:-20,filter:'blur(3px)'},{opacity:1,y:0,rotationX:0,filter:'blur(0px)',duration:.9,stagger:.04,ease:'power3.out'});}});}
}
function scheduleCheckpoint(){checkpointDelay?.kill();}
function syncChapter(force=false){
 const arrived=arrivedTrailStop();if(arrived)learningTrail.arrive(arrived);
 const chapter=chapterAt(progress);if(chapter.id===currentChapter&&!force)return;currentChapter=chapter.id;
 cancelHostStory();$('#hear-host').hidden=!hostStories[chapter.id];$('#hear-host').innerHTML=(narrationManifest[chapter.id as keyof typeof narrationManifest]?'Hear the guide ':'Read the guide ')+icon('book');
 const copy=captions[chapter.id];hotspotLayoutAt=0;experience.dataset.chapter=chapter.id;const arrivedHere=arrivedTrailStop();if(arrivedHere)learningTrail.arrive(arrivedHere);$('#chapter-title').textContent=copy.title;$('#chapter-description').textContent=copy.description;$('#chapter-action').textContent=copy.action??'';$('#chapter-action').hidden=!copy.action;$('#place-name').textContent=chapter.name;
 $('.world-header .wordmark').tabIndex=chapter.id==='threshold'?-1:0;
 $('#previous').toggleAttribute('disabled',chapter.id==='threshold');$('#next').setAttribute('aria-label',chapter.id==='garden'?'Release a lantern and finish':'Next place');$('#explore').hidden=chapter.id==='threshold';$('#finish-journey').hidden=chapter.id!=='garden'||ending;
 document.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{if(b.dataset.stop===chapter.id){b.setAttribute('aria-current','step');const strip=b.parentElement;if(strip&&strip.scrollWidth>strip.clientWidth){strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;}}else b.removeAttribute('aria-current');});
 if(ambient&&!reduced.matches)gsap.fromTo('.chapter-caption',{opacity:.25,y:12},{opacity:1,y:0,duration:.55,ease:'power3.out',overwrite:true});
}
async function visitNightPlace(id:string){
 const place=nightPlaces.find(p=>p.id===id);if(!place)return;
 if(threeDisabled||worldFailed){announce('Evening interiors need 3D. The full reading adventure is available.');return;}
 if(!world&&!await prepareWorld())return;
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();
 if(readingMode)toggleRead(false,false);if(world?.studying)closeStudy();
 learningTrail.pause();pauseTour();cancelHostStory();jumpTo('street',false);setExplore(true);
 world?.visitPlace(id);experience.dataset.nightPlace=id;$('#place-name').textContent=place.title;
 $('#chapter-title').textContent=place.title;$('#chapter-description').textContent=place.description;
 $('#chapter-action').hidden=true;$('#hear-host').hidden=true;announce(place.title+'. '+place.description);
}
function setExplore(value:boolean){
 fieldQuestions.close(false);
 if(!value&&experience.dataset.nightPlace){delete experience.dataset.nightPlace;syncChapter(true);}
 hotspotLayoutAt=0;clearTouch();pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(value&&progress<.215)jumpTo('street',false);stopTravel();if(!value&&exploring&&world){progress=route.nearestProgress(world.camera.position.toArray(),progress);travel={distance:route.distanceAt(progress),velocity:0};desiredDistance=narrative.distance=travel.distance;world.setProgress(progress);scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);syncChapter(true);}exploring=value;experience.dataset.mode=value?'explore':'guided';world?.setMode(value?'explore':'guided');if(value)inputObserver?.disable();else if(!readingMode)inputObserver?.enable();
 $('#explore').setAttribute('aria-label',value?'Return to the guided path':'Walk freely');$('#explore').innerHTML=`${icon(value?'arrow':'compass')}<span>${value?'Follow path':'Walk freely'}</span>`;$('#movement-hint').textContent=value?'WASD to walk · drag to look · Esc to return':'Scroll to keep walking';$('#touch-controls').hidden=!value;document.body.classList.toggle('exploring',value);if(value)announce('Walking mode. Use WASD or arrow keys to walk, drag to look, and Escape to return. Touch walking buttons are available on small screens.');
}
function scrollWindowTo(y:number){programmaticScrollUntil=performance.now()+180;window.scrollTo(0,y);}
function scrollForDistance(distance:number){return distance/route.length*(rail.offsetHeight-innerHeight);}
function stopTravel(){
 cancelDirectVisit();gsap.killTweensOf(window);arrival=undefined;desiredDistance=travel.distance;travel.velocity=0;
 if(!readingMode){scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;ScrollTrigger.update();}
}
function placeAt(value:number){
 progress=value;travel={distance:route.distanceAt(value),velocity:0};desiredDistance=narrative.distance=travel.distance;scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);world?.setProgress(value,true);syncChapter(true);ScrollTrigger.update();scheduleCheckpoint();
 $('#world').dataset.travelDistance=travel.distance.toFixed(2);$('#world').dataset.travelSpeed='0.00';
}
function advanceJourney(_time:number,deltaMS:number){
 if(!world||world.studying||fieldQuestions.active||ending||readingMode||exploring||dialog.open||checkpoint.open||document.hidden)return;
 const now=performance.now();
 const arrived=arrivedTrailStop();if(arrived)learningTrail.arrive(arrived);
 if(tourPlaying){
   const step=autoTour.update({distance:travel.distance,now,storyOpen:hostUI.open});
   if(step.closeStory)cancelHostStory();
   if(step.done){pauseTour();finishJourney();return;}
   if(step.hold){if(step.snap!==undefined){placeAt(route.progressAt(step.snap));const selected=selectedTourStops(),i=selected.findIndex(s=>Math.abs(route.distanceAt(s.progress)-step.snap!)<.02);$('#tour-summary').textContent=`${tourRoute==='highlights'?'Highlights':'Full town'} · ${i+1} of ${selected.length} · ${selected[i]?.name??currentChapter}`;}else if(travel.velocity)stopTravel();return;}
   if(tourRoute==='highlights'){
     if(directVisitTimer===undefined){
       const target=step.target!;cancelHostStory();
       if(reduced.matches)placeAt(route.progressAt(target));
       else{$('#world').style.opacity='0';directVisitTimer=window.setTimeout(()=>{directVisitTimer=undefined;if(tourPlaying)placeAt(route.progressAt(target));$('#world').style.opacity='1';},180);}
     }
     return;
   }
   desiredDistance=step.target!;
 }else if(heldTravel.size){desiredDistance=Math.max(0,Math.min(route.length,travel.distance+(heldTravel.has('ArrowUp')||heldTravel.has('PageUp')?-6:6)));}
 else if(manualUntil&&now>manualUntil){manualUntil=0;stopTravel();return;}
 const previous=travel.distance;travel=(heldTravel.size||manualUntil?advanceManualTravel(travel,desiredDistance,deltaMS/1000,tourSpeed,true):advanceTravel(travel,desiredDistance,deltaMS/1000,tourSpeed));
 if(Math.abs(travel.distance-previous)>.000001){if(hostUI.open)cancelHostStory();progress=route.progressAt(travel.distance);if(tourPlaying||heldTravel.size){scrollWindowTo(scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;}world.setProgress(progress);syncChapter();scheduleCheckpoint();$('#world').dataset.travelDistance=travel.distance.toFixed(2);$('#world').dataset.travelSpeed=Math.abs(travel.velocity).toFixed(2);}
 if(arrival&&Math.abs(travel.distance-desiredDistance)<.002&&Math.abs(travel.velocity)<.02){const complete=arrival;arrival=undefined;complete();}
}
function jumpTo(id:string,animate=true,onComplete?:()=>void,direct=false){
 closeStudy();
 if(!world||experience.getAttribute('aria-busy')==='true'){announce('The town is still preparing. You can open the reading view while you wait.');return;}
 pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();
 const stop=stops.find(s=>s.id===id)??stops[1];if(exploring)setExplore(false);stopTravel();
 if(direct&&!reduced.matches){$('#world').style.opacity='0';directVisitTimer=window.setTimeout(()=>{directVisitTimer=undefined;placeAt(stop.progress);$('#world').style.opacity='1';onComplete?.();},180);return;}
 if(animate&&!reduced.matches){arrival=onComplete;desiredDistance=route.distanceAt(stop.progress);narrative.distance=desiredDistance;scrollWindowTo(scrollForDistance(desiredDistance));timeline?.progress(desiredDistance/route.length,true);ScrollTrigger.update();}
 else{placeAt(stop.progress);onComplete?.();}
}
function toggleRead(value:boolean,focus=true){
 fieldQuestions.close(false);
 closeStudy();
 readingMusicConsent=false;musicLibrary.stopExternal();
 visitControls.close();if(!value)readingMotion.leave();
 if(value)worldEntryRequest++;
 stopFilmMusic();
 pauseTour();heldTravel.clear();manualUntil=0;
 cancelHostStory();
 if(ending)exitEnding();
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();gsap.killTweensOf(window);clearTouch();world?.setPaused(value);$('#world-error').hidden=true;
 if(value){stopTravel();readingReturnProgress=progress;readingMode=true;inputObserver?.disable();timeline?.scrollTrigger?.disable(false);reading.hidden=false;experience.hidden=true;rail.hidden=true;document.body.classList.add('reading-mode');history.replaceState(null,'','#read');scrollWindowTo(0);readingMotion.enter();if(focus)$('#reading-title').focus();}
 else{reading.hidden=true;rail.hidden=false;experience.hidden=false;document.body.classList.remove('reading-mode');history.replaceState(null,'',location.pathname);readingMode=false;timeline?.scrollTrigger?.enable(false,false);timeline?.scrollTrigger?.refresh();placeAt(readingReturnProgress);if(exploring)inputObserver?.disable();else inputObserver?.enable();if(focus)$('#menu-button').focus();}
 refreshCityAudio();
}
function showDrawer(html:string){
 courseRecorder.stop();
 fieldQuestions.close(false);
 world?.studyPause();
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
 if(id.startsWith('night-')){void visitNightPlace(id.slice(6));return;}
 if(id.startsWith('host-')){showHostStory(id.slice(5));return;}
 if(id==='about'){showDrawer(heading('What is Día de Muertos?',`<p class="detail-lead">A welcome for the people we carry with us.</p><p>Día de Muertos, the Day of the Dead, is a living Mexican celebration of remembrance. In many communities, loved ones who have died are welcomed home through offerings, family gatherings, and visits to graves.</p><p>November 1 and 2 are especially important, though local calendars and customs differ. The celebration brings together Indigenous traditions and Catholic feast days; it continues to change through community and family life.</p><h3>Why all the color?</h3><p>Marigolds can mark a fragrant path home. Candlelight offers guidance. Favorite foods and portraits make remembrance personal. Calaveras, or skulls, bring craft, humor, and affection into a subject that also holds real grief.</p><h3>And the parade?</h3><p>Music, dance, and large contemporary parades are public expressions of the season. The heart of the tradition also lives in quiet homes, family stories, and local observances. This imagined neighborhood makes space for both.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read UNESCO's cultural account ${icon('arrow')}</a>`));return;}
 const offering=offerings.find(o=>o.id===id);
 if(offering){showDrawer(heading(offering.name,`<p class="detail-lead">${offering.subtitle}</p><p>${offering.text}</p><p class="source-note">Objects and their meanings vary among families and communities.</p><div class="offering-switches">${offerings.map(o=>`<button data-offering="${o.id}" aria-pressed="${o.id===id}">${o.name}</button>`).join('')}</div>`));return;}
 if(id==='remember'){showMemory();return;}
 if(id==='events'){showDrawer(heading('Real places. Living traditions.',`${documentedEventsHTML()}<h3>Try it in the semester project</h3><p>These classroom activities are illustrative, with suggested project days.</p>${activities.map(a=>`<article class="board-activity"><h3>${a.name}</h3><span>${a.date} · ${a.duration}</span><p>${a.text}</p></article>`).join('')}`));return;}
 if(id==='regions'){showDrawer(heading('Many ways to remember.',`<p>One celebration, many local expressions. This imagined neighborhood brings you into the subject; it does not stand for every community.</p>${regions.map(r=>`<article class="regional-story"><h3>${r.name}</h3><p class="place">${r.place}</p><p>${r.text}</p><a href="${r.source}" target="_blank" rel="noreferrer">Cultural source ${icon('arrow')}</a></article>`).join('')}`));return;}
 if(id==='sources')showDrawer(heading('Made with remembrance.',`<p>An original, imagined neighborhood for The Day of the Dead semester project. The 3D models and environment are authored for the website.</p><h3>Cultural sources</h3><ul class="source-list"><li><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">UNESCO · Indigenous festivity dedicated to the dead</a></li><li><a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH · The origin of Día de Muertos</a></li><li><a href="https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos" target="_blank" rel="noreferrer">Secretaría de Cultura</a></li><li><a href="https://www.inali.gob.mx/detalle/2018-10-31-18-10-36" target="_blank" rel="noreferrer">INALI · Community traditions</a></li></ul><h3>Art & sound</h3><p>The framed Catrina illustration comes from the supplied project reference archive. It is illustrative artwork, not a documentary family portrait. The reading triptych is original AI-generated project artwork. Architecture, people and paper patterns were created for this site. Plaster and paving maps use CC0 materials from <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a>.</p><p>The listening room contains six original compositions: guitar and violin, quiet strings, eerie bells, a choral pad and synthesized brass. Its violin samples come from <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 Community Edition</a>, released under CC0. These original pieces do not use film melodies. The optional user-selected film track streams through its external provider. Nine English guide recordings use original narration generated with HeyGen; every stop also has written English and Spanish guidance.</p><h3>Altar, cemetery &amp; visual references</h3><p>The home altar and fictional graves use cultural and photographic references. The glowing petal entrance is an original fantasy treatment inspired by the visual idea of a welcoming marigold path.</p><p><a href="https://folklife.si.edu/magazine/altered-altars-changing-traditions-dia-de-los-muertos" target="_blank" rel="noreferrer">Smithsonian: ofrendas and their variation ↗</a></p><p><a href="https://www.burkemuseum.org/static/celebration/" target="_blank" rel="noreferrer">Burke Museum: altars, flowers and cemetery offerings ↗</a></p><p><a href="https://thewaltdisneycompany.com/news/pixars-coco-uses-innovative-visual-effects-celebrate-family-tradition/" target="_blank" rel="noreferrer">Disney/Pixar: Coco’s marigold lighting ↗</a></p>`));
}
function showMemory(){
 showDrawer(heading('A light for someone you love.',`<p class="detail-lead">At the final memorial</p><p>Leave a dedication, or simply light a candle. It stays only in this browser, on this device.</p><form id="memory-form"><label for="dedication">Who are you remembering? <span>(optional)</span></label><input id="dedication" name="dedication" maxlength="120" placeholder="A name, a memory, a little love" autocomplete="off"><button class="primary-button" type="submit">${memory?'Renew this light':'Light the candle'} ${icon('arrow')}</button></form><div id="memory-saved"${memory?'':' hidden'}><p class="saved-label">A candle is glowing for</p><p class="saved-dedication"></p><button id="clear-memory" class="text-link">Clear this dedication</button></div><p id="memory-status" role="status"></p>`));
 if(memory){$('.saved-dedication').textContent=memory.dedication;$<HTMLInputElement>('#dedication').value=memory.dedication;}
}
function openMenu(){
 showDrawer(heading('Make yourself at home.',`${questionMode?'<button id="menu-project" class="primary-button">Your discoveries →</button>':''}<button id="menu-coverage" class="text-link">PDF requirements &amp; evidence</button><a class="text-link" href="/project/teacher-guide.pdf" target="_blank" rel="noopener">Teacher’s quick guide (PDF) ↗</a>${questionMode?`<button id="menu-trail" class="text-link">${learningTrail.active?'Open your learning trail':'Play the learning trail'} ${icon('flower')}</button><p class="source-note">Six discoveries, a six-function route puzzle, and your own notebook. Optional, unhurried, and saved on this device when available.</p>`:''}<button id="menu-about" class="text-link">What is Día de Muertos? ${icon('arrow')}</button><p class="source-note">Choose a place to visit directly. Use the arrows to walk the full route.</p><nav class="chapter-menu" aria-label="Jump to a place">${stops.map(s=>`<button data-jump="${s.id}">${s.name} ${icon('arrow')}</button>`).join('')}</nav><h3>After dark · open doors</h3><p class="source-note">Mysterious evening scenes in an imagined town. Living families keep vigil; the supernatural atmosphere is fictional.</p><nav class="study-map" aria-label="Evening interiors">${nightPlaces.map(p=>`<button class="study-index-link" data-night-place="${p.id}">${p.title}<span>Enter &amp; explore</span></button>`).join('')}</nav><h3>Discover in the town</h3><nav class="study-map" aria-label="Learning objects">${exhibits.map(ex=>`<button class="study-index-link" data-study-visit="${ex.id}">${ex.name}<span>${ex.subject}</span></button>`).join('')}</nav><div class="settings"><h3>Your visit</h3><button id="menu-tour" class="setting-row" ${worldAvailable?'':'disabled'}><span>Automatic town tour</span><span>${tourPlaying?'Pause':'Start'}</span></button><button id="menu-music" class="setting-row"><span>The listening room</span><span>6 originals ↗</span></button><button id="motion-toggle" class="setting-row" aria-pressed="${ambient}"><span>Ambient motion</span><span>${ambient?'On':'Off'}</span></button><button id="sound-toggle" class="setting-row" aria-pressed="${sound}"><span>Original music</span><span>${sound?'On':'Off'}</span></button><label class="setting-row" for="quality"><span>3D quality</span><select id="quality"><option value="auto">Automatic</option><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select></label><p class="source-note">Explore: WASD to walk, arrows to move or turn, drag to look. On touch screens, use the walking buttons. Escape returns to the guided journey.</p><button id="menu-reading" class="text-link">Open the complete reading view ${icon('book')}</button><button id="menu-sources" class="text-link">Sources & artwork ${icon('arrow')}</button></div>`));
 $<HTMLSelectElement>('#quality').value=quality;
 const qualityStatus=document.createElement('p');qualityStatus.id='quality-status';qualityStatus.className='source-note';qualityStatus.setAttribute('role','status');qualityStatus.hidden=true;$('#quality').closest('label')!.after(qualityStatus);
}
let musicIntroduced=false;
document.addEventListener('click',event=>{const target=event.target instanceof Element?event.target.closest<HTMLButtonElement>('#enter-guided'):null;if(!target||target.disabled||musicIntroduced)return;musicIntroduced=true;cityAudio.selectTrack('moonlit-bells');},true);
function toggleSound(){musicIntroduced=true;stopFilmMusic();musicLibrary.stopExternal();sound=!sound;updateSoundButtons();refreshCityAudio();if(sound)void cityAudio.enable();else void cityAudio.setEnabled(false);musicLibrary.sync();}
$('#music-button').onclick=toggleSound;
$('#read-button').onclick=()=>toggleRead(true);$('#return-world').onclick=()=>{void enterWorld();};$('.skip-link').onclick=e=>{e.preventDefault();toggleRead(true);};
$('#hear-host').onclick=()=>showHostStory(currentChapter);
$('#menu-button').onclick=openMenu;$('#reading-sources').onclick=()=>openDetail('sources');$('#reading-candle').onclick=()=>openDetail('remember');$('#skip-intro').onclick=()=>beginVisit(false);$('#enter-questions').onclick=()=>beginVisit(true);$('#explore').onclick=()=>setExplore(!exploring);
$('.world-header .wordmark').onclick=e=>{e.preventDefault();jumpTo('threshold',true,undefined,true);};
$('#next').onclick=()=>{if(currentChapter==='garden')finishJourney();else jumpTo(adjacentStop(progress,1).id);};
$('#previous').onclick=()=>jumpTo(adjacentStop(progress,-1).id);
$('#chapter-action').onclick=()=>{if(currentChapter==='street')jumpTo('home');else if(eastDestinations.some(place=>place.id===currentChapter))setExplore(true);else if(['family','playroom','overlook','celebration','plazuela','everyday-street','crossing','market','workshop','kitchen','preparation','avenue','cemetery','graves'].includes(currentChapter))setExplore(true);else openDetail(currentChapter==='home'?'flowers':currentChapter==='plaza'?'events':'remember');};
document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach(b=>b.onclick=()=>jumpTo(b.dataset.stop!,false,undefined,true));
$('.drawer-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});
dialog.addEventListener('close',()=>{if(dialog.open)return;musicLibrary.stopExternal();document.body.classList.remove('details-open');world?.setPaused(readingMode||checkpoint.open);refreshCityAudio();if(checkpoint.open||hostUI.open)return;if(world?.studying){const target=returnFocus?.closest('#world-study')&&returnFocus.getClientRects().length?returnFocus:$(world.studyState()?.challenge?'#study-game':'#study-next');target?.focus({preventScroll:true});return;}if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}if(returnFocus?.getClientRects().length)returnFocus.focus({preventScroll:true});else $('#menu-button').focus({preventScroll:true});});
$('#checkpoint-close').onclick=()=>checkpoint.close();
checkpoint.addEventListener('close',()=>{if(checkpoint.open)return;wordMotion?.kill();document.body.classList.remove('checkpoint-open');world?.setPaused(readingMode||dialog.open);refreshCityAudio();if(dialog.open||hostUI.open)return;if(ending){const target=$('#farewell').hidden?$('#skip-finale'):$('#farewell');if(!target.hidden)target.focus({preventScroll:true});return;}$('#menu-button').focus({preventScroll:true});});
$('#checkpoint-content').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;checkpoint.close();if(b.id==='checkpoint-candle')showMemory();else if(b.id==='checkpoint-look')setExplore(true);else if(b.id==='checkpoint-continue'){if(currentChapter==='garden')finishJourney();else{const i=stops.findIndex(s=>s.id===currentChapter);jumpTo(stops[i+1].id);}}});
function exitEnding(){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;world?.cancelFinale();if(!readingMode&&!exploring)inputObserver?.enable();syncChapter(true);}
function finishJourney(){
 visitControls.close();
 cancelHostStory();
 if(ending||!world)return;fieldQuestions.close(false);pauseTour();if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);stopTravel();seenCheckpoints.add('garden');placeAt(1);world.setPaused(false);ending=true;inputObserver?.disable();document.body.classList.add('ending-mode');experience.classList.add('ending');$('#finish-journey').hidden=true;$('#skip-finale').hidden=!ambient||reduced.matches;
 world.startFinale(memory?.dedication??'',()=>{$('#skip-finale').hidden=true;$('#farewell').hidden=false;$('#farewell-replay').firstChild!.textContent=learningTrail.active?'Play the levels again ':'Begin again ';let note=$('#farewell').querySelector<HTMLElement>('.trail-finish-note');if(project.active||learningTrail.active){if(!note){note=document.createElement('p');note.className='trail-finish-note';$('#farewell').append(note);}note.textContent='Your discoveries and journal are kept. Return to the town whenever you like.';}gsap.fromTo('#farewell',{opacity:0},{opacity:1,duration:reduced.matches?0:1.4,ease:'power2.out'});$('#farewell').focus({preventScroll:true});});
}
$('#finish-journey').onclick=finishJourney;$('#skip-finale').onclick=()=>world?.skipFinale();$('#farewell-replay').onclick=()=>{guideTour.reset();jumpTo('threshold',true,()=>$('#skip-intro').focus({preventScroll:true}),true);};$('#farewell-garden').onclick=()=>jumpTo('garden',true,undefined,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open){if(world?.studying)closeStudy();else if(exploring)setExplore(false);}});
content.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.dataset.jump){dialog.close();if(readingMode)toggleRead(false,false);jumpTo(b.dataset.jump,true,undefined,true);}
 else if(b.dataset.offering){openDetail(b.dataset.offering);content.querySelector<HTMLButtonElement>(`[data-offering="${b.dataset.offering}"]`)?.focus();}
 else if(b.id==='menu-tour'){dialog.close();$('#tour-play').click();}
 else if(b.id==='menu-project')fieldQuestions.notebook();
 else if(b.id==='menu-coverage')project.coverage();
 else if(b.id==='menu-trail'){learningTrail.active?learningTrail.open():learningTrail.start();}
 else if(b.id==='menu-reading')toggleRead(true);
 else if(b.id==='menu-music')musicLibrary.open();
 else if(b.dataset.nightPlace){void visitNightPlace(b.dataset.nightPlace);}
 else if(b.dataset.studyVisit){dialog.close();void visitStudy(b.dataset.studyVisit);}
 else if(b.id==='menu-sources'){openDetail('sources');}
 else if(b.id==='menu-about'){openDetail('about');}
 else if(b.id==='motion-toggle'){ambient=!ambient;world?.setMotion(ambient);b.setAttribute('aria-pressed',String(ambient));b.lastElementChild!.textContent=ambient?'On':'Off';}
 else if(b.id==='sound-toggle')toggleSound();
 else if(b.id==='clear-memory'){const cleared=clearMemory(storage);memory=null;world?.setMemory(false);$('#memory-saved').hidden=true;$<HTMLInputElement>('#dedication').value='';$('#memory-status').textContent=cleared?'The dedication has been cleared.':'The light is cleared for this visit. Browser storage could not be changed.';$<HTMLButtonElement>('#memory-form button').firstChild!.textContent='Light the candle ';announce('The candle has been cleared.');}
});
content.addEventListener('change',e=>{const el=e.target as HTMLSelectElement;if(el.id==='quality'){quality=el.value;$('#quality-status').hidden=true;world?.setQuality(quality);}});
content.addEventListener('submit',e=>{
 if((e.target as HTMLElement).id!=='memory-form')return;e.preventDefault();const result=saveMemory(storage,$<HTMLInputElement>('#dedication').value);memory=result.memory;world?.setMemory(true);$('#memory-saved').hidden=false;$('.saved-dedication').textContent=memory.dedication;$('#memory-status').textContent=result.saved?'Your candle is glowing at the final memorial.':'Your candle is glowing for this visit. This browser could not save it.';announce('Your remembrance candle is lit.');
 if(!readingMode){dialog.close();if(currentChapter==='garden')finishJourney();else jumpTo('garden',true,finishJourney,true);}
 else if(!reduced.matches)gsap.fromTo('#memory-saved',{opacity:.2,y:8},{opacity:1,y:0,duration:.6,ease:'power3.out'});
});
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));document.querySelectorAll<HTMLElement>('.activity').forEach(el=>el.hidden=b.dataset.filter!=='All'&&el.dataset.category!==b.dataset.filter);});
document.querySelectorAll<HTMLButtonElement>('[data-walk]').forEach(b=>{
 const sync=()=>{const input=touchMotion(touchPointers.values());world?.setTouch(input.forward,input.turn);};
 const stop=(e:PointerEvent)=>{touchPointers.delete(e.pointerId);sync();};
 b.onpointerdown=e=>{if(!exploring)return;e.preventDefault();b.setPointerCapture(e.pointerId);touchPointers.set(e.pointerId,b.dataset.walk!);sync();};
 b.onpointerup=stop;b.onpointercancel=stop;b.onlostpointercapture=stop;
});
window.addEventListener('blur',clearTouch);

$('#error-read').onclick=()=>toggleRead(true);$('#reload').onclick=()=>location.reload();
function worldError(message:string){worldFailed=true;worldAvailable=false;disableWorldEntries('3D unavailable on this device');$('#loading').hidden=true;$('#world-error p').textContent=message;$('#world-error').hidden=false;}
syncChapter(true);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||world?.studying||fieldQuestions.active||readingMode||ending||exploring||dialog.open||checkpoint.open||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||(e.target instanceof Element&&!!e.target.closest('#visit-tools')))return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();jumpTo(e.key==='Home'?'threshold':'garden',false,undefined,true);return;}
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)&&!(e.target instanceof HTMLAnchorElement)){e.preventDefault();if(!e.repeat)$('#tour-play').click();return;}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();pauseTour();cancelHostStory();gsap.killTweensOf(window);arrival=undefined;heldTravel.add(e.key);manualUntil=0;}
});
document.addEventListener('keyup',e=>{if(heldTravel.delete(e.key)){e.preventDefault();if(!heldTravel.size)stopTravel();}});
window.addEventListener('blur',()=>{pauseTour();heldTravel.clear();manualUntil=0;stopTravel();});
const narrative={distance:0};let timeline:gsap.core.Timeline|undefined;
function prepareWorld(){
 if(!worldReady){experience.setAttribute('aria-busy','true');$('#loading').hidden=false;worldReady=startWorld();}
 return worldReady;
}
async function enterWorld(destination?:string){
 if(threeDisabled||worldFailed){announce('The reading journey and learning trail are available. 3D is unavailable for this visit.');return;}
 const request=++worldEntryRequest,button=$<HTMLButtonElement>('#return-world');
 button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Preparing the town…';
 const ready=worldAvailable||await prepareWorld();
 button.removeAttribute('aria-busy');
 if(!worldFailed){button.disabled=false;button.innerHTML=returnWorldLabel;}
 if(ready&&request===worldEntryRequest&&!dialog.open){toggleRead(false);if(destination)jumpTo(destination,false,undefined,true);}
}
async function startWorld(){
 try{
  await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]);const {createWorld}=await import('./world/runtime');world=createWorld($('#world'),worldError,message=>{quality='balanced';const select=document.querySelector<HTMLSelectElement>('#quality');if(select)select.value='balanced';const status=document.querySelector<HTMLElement>('#quality-status');if(status){status.textContent=message;status.hidden=false;}announce(message);});world.setQuestionsEnabled(questionMode);world.setMemory(!!memory);world.setMotion(!reduced.matches);world.setGuide(guideTour.enabled);ambient=!reduced.matches;await world.ready;learningTrail.syncWorld();world.onStudy(id=>{if(questionMode)fieldQuestions.open(id);else openStudy(id);},piece=>{learningTrail.worldTrace(piece);project.piece(piece);},(id,choice)=>learningTrail.worldAnswer(id,choice));world.onActivityAnswer(choice=>project.choose(choice));project.sync();experience.setAttribute('aria-busy','false');document.querySelectorAll<HTMLButtonElement>('.intro-actions button,#tour-play').forEach(b=>b.disabled=false);$('#loading').hidden=true;
  const hotspotButtons=world.hotspots.map(h=>{const button=document.createElement('button');button.className='world-hotspot';button.dataset.object=h.id;button.innerHTML=`<span class="hotspot-dot"></span><span>${h.label}</span>`;button.onclick=()=>openDetail(h.id);button.hidden=true;$('#hotspots').append(button);return {h,button,width:Math.min(240,36+h.label.length*7)};});
  world.onExploreInput(()=>{if(hostUI.open)cancelHostStory();});
  world.onFrame(()=>{const now=performance.now();if(now-lastWorldUI<80)return;lastWorldUI=now;updateExplorationPlace();project.sync();studyUI.sync();studyUI.nearby(null,true);fieldQuestions.update(world!.studyNearby(),readingMode||dialog.open||checkpoint.open||ending||world!.studying||!questionMode||progress<.215);learningTrail.locate(ending||world!.studying?null:world!.levelCue());refreshHotspotLayout();refreshCityAudio();const stop=stops.find(s=>s.id===currentChapter);guideTour.update({id:currentChapter,stationDistance:stop?Math.abs(route.distanceAt(stop.progress)-travel.distance):Infinity,speed:travel.velocity,blocked:world!.studying||readingMode||dialog.open||checkpoint.open||exploring||ending||hostUI.open||document.hidden,now:performance.now()});experience.classList.toggle('lantern-playing',world!.isReleasing);for(const {h,button,width} of hotspotButtons){const pt=world!.project(h.position);const shown=!world!.studying&&!readingMode&&!dialog.open&&!world!.isReleasing&&progress>.23&&pt.visible&&pt.distance<9&&hotspotSpaceAvailable(pt.x,pt.y,width)&&(h.chapter==='any'||currentChapter===h.chapter||exploring);if(button.hidden===shown)button.hidden=!shown;if(shown){const x=`${pt.x}px`,y=`${pt.y}px`;if(button.style.left!==x)button.style.left=x;if(button.style.top!==y)button.style.top=y;}}});
  const sizeRail=()=>{rail.style.height=`${Math.max(32000,route.length*TRAVEL.pixelsPerMeter)+innerHeight}px`;};sizeRail();
  timeline=gsap.timeline({scrollTrigger:{trigger:rail,start:'top top',end:'bottom bottom',scrub:true},onUpdate:()=>{if(world?.studying||fieldQuestions.active||tourPlaying||heldTravel.size||manualUntil||ending||exploring||readingMode||dialog.open||checkpoint.open||performance.now()<programmaticScrollUntil)return;desiredDistance=Math.max(0,Math.min(route.length,Math.max(travel.distance-1,Math.min(travel.distance+1,narrative.distance))));manualUntil=performance.now()+110;}});
  timeline.fromTo(narrative,{distance:0},{distance:route.length,duration:1,ease:'none',immediateRender:true},0);stops.forEach(s=>timeline!.addLabel(s.id,route.distanceAt(s.progress)/route.length));
  inputObserver=Observer.create({target:window,type:'wheel,touch',preventDefault:true,allowClicks:true,lockAxis:true,ignore:'dialog,#reading,#field-question,#field-discovery,#world-study,#inspect-discovery,#host-story,#visit-dock,#visit-tools,#touch-controls,input,textarea,select,.journey-stops',onStopDelay:.09,onStop:()=>{if(manualUntil&&!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onRelease:()=>{if(!tourPlaying&&!heldTravel.size){manualUntil=0;stopTravel();}},onChangeY:self=>{
    if(world?.studying||fieldQuestions.active||ending||readingMode||exploring||dialog.open||checkpoint.open)return;if(hostUI.open)cancelHostStory();const delta=self.event.type==='wheel'?self.deltaY:-self.deltaY;if(Math.abs(delta)<2)return;if(progress>.9995&&delta>0){finishJourney();return;}pauseTour();heldTravel.clear();manualUntil=performance.now()+110;gsap.killTweensOf(window);arrival=undefined;
    desiredDistance=Math.max(0,Math.min(route.length,scrollIntent(travel.distance,travel.distance,delta*tourSpeed)));scrollWindowTo(scrollForDistance(desiredDistance));ScrollTrigger.update();
  }});
  gsap.ticker.add(advanceJourney);
  window.addEventListener('resize',()=>{hotspotLayoutAt=0;if(readingMode)return;const desired=desiredDistance;sizeRail();ScrollTrigger.refresh();scrollWindowTo(scrollForDistance(desired));ScrollTrigger.update();});
  if(readingMode){world.setPaused(true);inputObserver.disable();timeline.scrollTrigger?.disable(false);}else{scrollWindowTo(0);ScrollTrigger.refresh();}
  worldAvailable=true;return true;
 }catch(error){worldFailed=true;worldAvailable=false;experience.setAttribute('aria-busy','false');console.error('3D initialization failed',error);toggleRead(true,false);worldError('The 3D neighborhood could not open on this device. The complete reading view is ready.');$<HTMLButtonElement>('#return-world').disabled=true;$('#return-world').textContent='3D unavailable on this device';$('#loading').hidden=true;return false;}
}
if(threeDisabled||reduced.matches||location.hash==='#read'){
 experience.setAttribute('aria-busy','false');toggleRead(true,false);$('#loading').hidden=true;
 if(threeDisabled)disableWorldEntries('3D is disabled for this visit');
}else void prepareWorld();
reduced.addEventListener('change',e=>{ambient=!e.matches;world?.setMotion(ambient);if(e.matches)toggleRead(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTouch();musicLibrary.stopExternal();stopFilmMusic();pauseTour();heldTravel.clear();manualUntil=0;stopTravel();cancelHostStory();}refreshCityAudio();});
window.addEventListener('pagehide',e=>{musicLibrary.stopExternal();readingMotion.leave();stopFilmMusic();cancelHostStory();if(e.persisted)return;inputObserver?.kill();gsap.ticker.remove(advanceJourney);timeline?.scrollTrigger?.kill();timeline?.kill();world?.dispose();cityAudio.dispose();});
