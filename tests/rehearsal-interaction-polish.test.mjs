import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import ts from 'typescript';
import {tourCanBePaused} from '../src/tour-playback.mjs';
import {findVisitCast} from '../src/visit-cast.mjs';

const source=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
const stylesheet=await readFile(new URL('../src/visit-interaction-polish.css',import.meta.url),'utf8');
const part=(start,end)=>{
 const get=source.indexOf(start);assert.notEqual(get,-1);
 const last=source.indexOf(end,get);assert.notEqual(last,-1);
 return source.slice(get,last);
};
const run=(body,values={})=>new Function(...Object.keys(values),ts.transpileModule(body,{
 compilerOptions:{target:ts.ScriptTarget.ES2022},
}).outputText)(...Object.values(values));

test('Pause stops a soundtrack tour even during pointer hold or buffering and still resumes on a subsequent click',()=>{
 const calls=[],dom=new JSDOM('<button id="tour-play">Pause</button>');
 const env={$:s=>dom.window.document.querySelector(s),calls,tourCanBePaused,announce(){}};
 const handler=part('function canPauseTour(', "$('#tour-speed').onchange");
 const bind=run(`
 let scenicSession=false,scenicStory,districtTour,world={exploringUnderworld:false},tourPlaying=false,scoreTourEnabled=true;
 let cursorHoldUntil=120,pointerIsDown=false,cursorPausedTour=true,userPausedTour=false,manualUntil=915;
 const heldTravel=new Set(['ArrowDown']),concertPlayer={clock:{state:2}};
 function pauseTour(){heldTravel.size===0&&manualUntil===0&&calls.push('pause');cursorPausedTour=false;userPausedTour=true;}
 function stopTravel(){calls.push('stop in place');}
 function startMusicTour(){calls.push('resume');}
 ${handler}
 return {click:()=>$('#tour-play').click(),buffer:()=>{userPausedTour=false;concertPlayer.clock.state=3;}}
 `,env);
 bind.click();assert.deepEqual(calls,['pause','stop in place']);
 bind.click();assert.deepEqual(calls,['pause','stop in place','resume']);
 bind.buffer();bind.click();assert.deepEqual(calls.slice(-2),['pause','stop in place']);
 dom.window.close();
});

test('game disc pick, single insert, timed handoff, and existing race button remain wired',()=>{
 const {window}=new JSDOM('<dialog id="drawer"></dialog><dialog id="checkpoint"></dialog><dialog id="cd-inspect-modal"><div id="cd-inspect-mount"></div></dialog><button id="opener">Disc</button>',{pretendToBeVisual:true});
 const {document}=window,$=s=>document.querySelector(s),cdModal=$('#cd-inspect-modal');
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 let timer=0;const timers=new Map(),events=[];
 window.setTimeout=(f)=>{timers.set(++timer,f);return timer;};
 window.clearTimeout=id=>timers.delete(id);
 const open=run(`
 let cdReturnFocus=null,discInserted=false,cdInsertTimer,lanternRaceBusy=false,worldAvailable=true,readingMode=false,scenicSession=false;
 const noop=()=>{},checkpointDelay=null,inputObserver=null,heldTravel=new Set();
 const pauseTour=noop,stopTravel=noop,clearTouch=noop,siteMenu=null;
 const world={setPlayroomDiscState:state=>events.push(state),setPaused:noop,clearInput:noop,setInteractionBlocked:noop};
 function canLaunchLanternRace(){return true}
 function beginLanternRace(){events.push('race')}
 function openPlayroomTVGame(opener){events.push('tv:'+opener.id)}
 ${part('function openCdModal(', "cdModal.addEventListener('cancel'")}
 return openCdModal;
 `,{window,document,HTMLElement:window.HTMLElement,$,cdModal,cdMount:$('#cd-inspect-mount'),dialog:$('#drawer'),checkpoint:$('#checkpoint'),events,matchMedia:()=>({matches:false})});
 open($('#opener'));
 assert.equal($('.cd-modal-shell').dataset.discStage,'ready');
 assert.equal($('#cd-insert-disc').hidden,true);
 $('#cd-lantern-race').click();assert.equal(events.at(-1),'race');
 $('#cd-pick-disc').click();assert.equal($('.cd-stages [aria-current]').textContent,'Insert');
 assert.equal($('#cd-insert-disc').hidden,false);assert.equal(document.activeElement,$('#cd-insert-disc'));
 $('#cd-insert-disc').click();$('#cd-insert-disc').click();
 assert.equal($('.cd-stages [aria-current]').textContent,'Start console');
 assert.equal(timers.size,1);assert.equal($('#cd-lantern-race').disabled,true);
 assert.match($('#cd-disc-status').textContent,/Inserting disc/);
 for(const f of timers.values())f();
 assert.equal(cdModal.open,false);assert.deepEqual(events.slice(-3),['inserting','inserted','tv:opener']);
 window.close();
});

test('cast conversation uses the existing lines and correct follow-on action, with dimming but no backdrop filter',()=>{
 let html='';
 const render=run(part('function openDetail(', " if(id==='ps5-game')")+ '\n}\nreturn openDetail;',{
  findVisitCast,scenicSession:false,pauseTour(){},showDrawer(v){html=v;},heading:(title,body)=>'<h2 id="drawer-title">'+title+'</h2>'+body,
 });
 render('visit-cast:mokhles');
 const {window}=new JSDOM(html);const {document}=window;
 assert.equal(document.querySelector('#drawer-title').textContent,'Karim Mokhles');
 assert.deepEqual([...document.querySelectorAll('.cast-message-list p')].map(p=>p.textContent),findVisitCast('visit-cast:mokhles').lines);
 assert.equal(document.querySelector('.cast-next').dataset.openDetail,'invitation-brochure');
 render('invitation-brochure');
 const content=new JSDOM(html).window.document;
 assert.match(content.querySelector('iframe').getAttribute('src'),/^\/project\/brochure\.pdf/);
 assert.equal(content.querySelectorAll('.visit-brochure-pages img').length,2);
 assert.equal(content.querySelector('[target="_blank"]'),null);
 assert.match(stylesheet,/#drawer::backdrop,#checkpoint::backdrop,#cd-inspect-modal::backdrop\s*\{\s*backdrop-filter:none;\s*-webkit-backdrop-filter:none;/);
 window.close();
});

test('soundtrack, sky flight and finale buttons latch on click, not pointer release',async()=>{
 const {soundtrackCanPause}=await import('../src/tour-playback.mjs');
 const {window}=new JSDOM('<button id="concert-quick-play">Pause</button><button id="score-play">Pause</button><button id="sky-flight-pause">Pause</button><button id="scenic-finale-pause">Pause</button>',{pretendToBeVisual:true});
 const {document}=window,$=s=>document.querySelector(s);
 const events=[];
 const state=run(`
 let cursorPausedTour=true,playbackIntent='play',cursorHoldUntil=100,pointerIsDown=true,userPausedTour=false;
 let scenicSession=false,scenicSessionPaused=false,scenicStory='opera',scenicFinalePaused=false,tourPlaying=true,lastPointerX=0,lastPointerY=0,afterlifeAutoTour=false;
 const world={skyFlightActive:true,skyFlightPaused:false,pauseSkyFlight(value){this.skyFlightPaused=value;}};
 const concertPlayer={clock:{state:2},pause(){this.clock.state=2;events.push('pause');}};
 const cityAudio={silenceScenicCue(){}};
 const clearPointerHold=()=>{pointerIsDown=false;},requestAudioPlayback=()=>{};
 const resumeSoundtrackIfAllowed=()=>{if(playbackIntent==='play'){concertPlayer.clock.state=1;events.push('play');}};
 const syncOtherWorldButton=()=>{},syncSkyFlight=()=>{$('#sky-flight-pause').textContent=world.skyFlightPaused?'Resume':'Pause';};
 ${part('function syncSoundtrackTransport(', "$('#score-restart').onclick")}
 ${part('function syncScenicFinalePause(', "$('#scenic-finale-exit').onclick")}
 ${part("$('#sky-flight-pause').onclick=", "$('#sky-flight-end').onclick=")}
 ${part('function isExplicitPauseControl(', 'let playroomHoverAt=')}
 window.addEventListener('pointerup',clearPointerHold);
 return {hold:()=>pointerIsDown,paused:()=>({sky:world.skyFlightPaused,finale:scenicFinalePaused,audio:playbackIntent==='pause'}),buffer(){playbackIntent='play';concertPlayer.clock.state=3;syncSoundtrackTransport(3);}};
 `,{window,$,Element:window.Element,soundtrackCanPause,events});
 const click=id=>{
  const control=$(id);
  control.dispatchEvent(new window.MouseEvent('pointerdown',{bubbles:true,clientX:90,clientY:90}));
  control.dispatchEvent(new window.MouseEvent('pointerup',{bubbles:true}));
  assert.equal(state.hold(),false);
  control.click();
  control.dispatchEvent(new window.MouseEvent('pointerup',{bubbles:true}));
 };
 click('#concert-quick-play');assert.deepEqual(events,['pause']);assert.equal(state.paused().audio,true);
 click('#sky-flight-pause');click('#scenic-finale-pause');assert.deepEqual(state.paused(),{sky:true,finale:true,audio:true});
 click('#sky-flight-pause');click('#scenic-finale-pause');click('#concert-quick-play');assert.deepEqual(state.paused(),{sky:false,finale:false,audio:false});
 assert.deepEqual(events,['pause','play']);
 state.buffer();assert.equal($('#concert-quick-play').textContent,'Pause');
 click('#concert-quick-play');assert.deepEqual(events,['pause','play','pause']);
 window.close();
});

test('menu scrim and drawer are gone after Escape, scrim click, or choosing a stop action',async()=>{
 const {window}=new JSDOM('<main></main>',{pretendToBeVisual:true}),{document}=window;
 const frame=[],calls=[],$=s=>document.querySelector(s);
 const menuSource=await readFile(new URL('../src/academics/site-menu.ts',import.meta.url),'utf8');
 const setup=run(menuSource.slice(menuSource.indexOf('const subjectLinks:'),menuSource.indexOf('export type HubApi=')).replace('export function createSiteMenu','function createSiteMenu')+'\nlet export_api;return createSiteMenu;',{
  document,HTMLElement:window.HTMLElement,Element:window.Element,requestAnimationFrame:f=>frame.push(f),
 });
 setup({mode:()=> 'journey',pause(){},openPlaces(){calls.push('places');}});
 const style=document.createElement('style');style.textContent=stylesheet;document.head.append(style);
 const menu=$('#site-menu'),scrim=$('.site-menu-scrim'),menuButton=$('#site-menu-button');
 const cleared=()=>{for(const layer of [menu,scrim]){assert.equal(layer.hidden,true);assert.equal(window.getComputedStyle(layer).display,'none');}assert.equal(menu.classList.contains('is-open'),false);};
 cleared();
 menuButton.click();assert.equal(scrim.hidden,false);
 menu.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 frame.shift()();cleared();
 menuButton.click();frame.shift()();scrim.click();cleared();
 menuButton.click();frame.shift()();menu.querySelector('[data-open=places]').click();cleared();
 assert.deepEqual(calls,['places']);
 window.close();
});

test('initial tour setup does not measure hidden hotspots; first visible batch is laid out once',()=>{
 const {window}=new JSDOM('<div id="hotspots"></div>');
 const {document}=window,measurements=[];
 const hotspots=document.querySelector('#hotspots');
 const hotspotButtons=Array.from({length:40},(_,i)=>{
  const button=document.createElement('button');button.dataset.num=String(i);button.hidden=true;hotspots.append(button);
  return {button,width:0,height:44};
 });
 window.HTMLButtonElement.prototype.getBoundingClientRect=function(){measurements.push(this.dataset.num);return {width:100,height:44};};
 const measure=run("let hotspotLayoutAt=0;"+part('  const measureHotspots=', '  world.onExploreInput(')+ '\nreturn measureHotspots;',{
  hotspots,hotspotButtons,window,document:Object.assign(document,{fonts:{ready:new Promise(()=>{})}}),
 });
 assert.deepEqual(measurements,[],'no forced layout at world entry');
 measure([2,17,19]);
 assert.deepEqual(measurements,['2','17','19']);
 assert.equal(hotspotButtons[17].width,100);
 assert.equal(hotspotButtons[3].width,0);
 assert.equal(hotspots.children.length,40,'temporary measurement nodes were removed');
 window.close();
});

test('Sara can be met directly within the Academic interview lesson without changing progression',async()=>{
 const {sourceURL}=await import('./helpers/source-loader.mjs');
 const {classroomRoute}=await import('../src/academics/classroom-route.mjs');
 const {fileURLToPath}=await import('node:url');
 const {window}=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const previous=new Map();
 for(const [key,value] of Object.entries({window,document:window.document,HTMLElement:window.HTMLElement})){previous.set(key,globalThis[key]);globalThis[key]=value;}
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 try{
  const {createClassroomLessons}=await import(await sourceURL(fileURLToPath(new URL('../src/academics/classroom.lessons.ts',import.meta.url))));
  const lesson=createClassroomLessons();let advances=0;
  lesson.show(classroomRoute.find(s=>s.id==='production'),{reporter:findVisitCast('visit-cast:sara'),guided:{number:6,total:9},leave(){},done(){advances++;}});
  assert.match(source,/reporter:station.id==='production'\?findVisitCast\('visit-cast:sara'\)/);
  const sara=window.document.querySelector('.class-reporter');
  assert.match(sara.querySelector('summary').textContent,/Sara Kadry/);
  assert.match(sara.querySelector('[lang=fr]').textContent,/Bonjour/);
  assert.equal(window.document.querySelectorAll('[data-class-lang]').length,3);
  assert.equal(advances,0);
 }finally{
  for(const [key,value] of previous)if(value===undefined)delete globalThis[key];else globalThis[key]=value;
  window.close();
 }
});

test('standalone arcade failure offers the working Playroom TV and returns via the normal disc UI',async()=>{
 const {window}=new JSDOM('<dialog id="drawer"></dialog><dialog id="checkpoint"></dialog><dialog id="ps5"><div id="mount"></div></dialog><button id="opener"></button>',{pretendToBeVisual:true});
 const {document}=window,$=sel=>document.querySelector(sel),ps5Modal=$('#ps5');
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 const opened=[];
 const open=run(`
 let ps5ReturnFocus=null,ps5OnClosed,ps5Session,ps5Load=0,currentChapter='playroom';
 const checkpointDelay=null,inputObserver=null,heldTravel=new Set(),worldAvailable=true,readingMode=false;
 const noop=()=>{}, pauseTour=noop,stopTravel=noop,clearTouch=noop,refreshCityAudio=noop,announce=noop;
 const world={setPaused:noop,clearInput:noop,canReachPlayroom:()=>true};
 const openCdModal=button=>opened.push(button.id);
 const closePs5Game=()=>{ps5Modal.open=false;ps5OnClosed?.();};
 const mockArcade=()=>Promise.reject(Error('WebGL context unavailable'));
 ${part('async function openPs5Game(', "ps5Modal.addEventListener('cancel'").replace("import('./ps5-racing-game')",'mockArcade()')}
 return openPs5Game;
 `,{window,document,HTMLElement:window.HTMLElement,ps5Modal,ps5Mount:$('#mount'),dialog:$('#drawer'),checkpoint:$('#checkpoint'),opened});
 await open($('#opener'));
 assert.match($('#mount').textContent,/same six-function bridge on the Playroom TV/);
 assert.equal(document.activeElement,$('[data-game-fallback]'));
 $('[data-game-fallback]').click();
 assert.deepEqual(opened,['opener']);assert.equal(ps5Modal.open,false);
 window.close();
});
