import { buildAcademic } from './academic.js';
import * as T from 'three';
import { VEHICLES, DRIVERS } from './fleet.js';
import { garagePanel, garageImage } from './garage.js';
import { LANGUAGES, StoryVoice, fareLine, fareTitle, fareQuestion, storyBeats } from './story.js';
import { FARES, DISTRICTS, COURSES, districtAt, groundY, terrainY, clamp, mix, dist, wrapAngle, highwayToll, highwayCamera, HIGH_CHUNK } from './data.js';
import { buildSky, buildCity, buildHighway, buildTaxi, buildDriver, buildActors, buildBeacon } from './world.js';
import { Shift } from './drive.js';
import { TaxiAudio, STATIONS } from './audio.js';
import { drawMap } from './map.js';
import { effects, buildWind } from './effects.js';

const $ = id => document.getElementById(id);
const FIXED = 1 / 60;
const TIERS = [
  { name:'Low',scale:.64,ratio:.8,fog:100,range:75 },
  { name:'Medium',scale:.88,ratio:1.13,fog:158,range:113 },
  { name:'High',scale:1,ratio:1.50,fog:222,range:148 },
];
const CAM_NAMES = ['Chase', 'Far', 'Hood'];
const KEY_INPUT = {
  KeyW:'gas',ArrowUp:'gas',KeyA:'left',ArrowLeft:'left',KeyS:'brake',ArrowDown:'brake',
  KeyD:'right',ArrowRight:'right',Space:'handbrake',ShiftLeft:'boost',ShiftRight:'boost',
};
const ACTIONS = { KeyE:'interact', KeyG:'map', KeyJ:'jobs', KeyC:'camera', KeyN:'station', KeyR:'radio', KeyM:'mute', KeyH:'horn', KeyX:'recover' };
const BINDINGS = [
  ['Accelerate','W / ↑'],['Steer','A D / ← →'],['Brake / reverse','S / ↓'],['Handbrake','Space'],
  ['Boost','Shift'],['Board / drop off / refuel','E'],['Passenger answers','1 2 3'],['Camera views','C'],
  ['Map','G'],['Jobs','J'],['Horn','H'],['Next station','N'],['Radio on / off','R'],['Mute all','M'],
  ['Reset taxi to road','X'],['Pause','Esc'],
];
const STORE = 'calle-taxi-save-v1';
const cores=navigator.hardwareConcurrency||4;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let storage = true, storageNotice=false;
let save = {};
try {
  const parsed=JSON.parse(localStorage.getItem(STORE)||'{}');
  if (parsed && typeof parsed==='object' && !Array.isArray(parsed)) save=parsed;
} catch {
  try { localStorage.getItem(STORE); } catch { storage=false; }
}
const pref={quality:'auto',cap:60,station:0,radio:true,muted:false,storyLanguage:'en',storyVoice:true,cinematics:true,...save.preferences};
let chosenCar=VEHICLES.find(item=>item.id===pref.vehicle)??VEHICLES[0];
let chosenDriver=DRIVERS.find(item=>item.id===pref.driver)??DRIVERS[0];
let chosenDistrict=DISTRICTS.find(item=>item.id===pref.district)??DISTRICTS[0];
if(!Object.hasOwn(LANGUAGES,pref.storyLanguage))pref.storyLanguage='en';
if(!['auto','low','medium','high'].includes(pref.quality))pref.quality='auto';
if(![30,60].includes(pref.cap))pref.cap=60;
if(!Number.isInteger(pref.station)||pref.station<0||pref.station>=STATIONS.length)pref.station=0;
function persist() {
  save.preferences=pref;
  if(!storage)return;
  try { localStorage.setItem(STORE,JSON.stringify(save)); }
  catch { storage=false; }
}
const audio = new TaxiAudio();
const narrator=new StoryVoice(speaking=>{
  audio.duck(speaking);
  $('cinematic').classList.toggle('narrating',speaking);
});
let cinematic=null;
audio.station=pref.station;audio.radio=Boolean(pref.radio);audio.muted=Boolean(pref.muted);
const scene = new T.Scene();
scene.fog=new T.FogExp2(0x45324f,.012);
const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:cores>4&&devicePixelRatio<2,powerPreference:'high-performance'});
renderer.setClearColor(0x272036);
renderer.outputColorSpace=T.SRGBColorSpace;
const camera=new T.PerspectiveCamera(59,1,.16,315);
const sky=buildSky();scene.add(sky);
const lighting=new T.HemisphereLight(0xccc0fb,0xb8798b,1.43);scene.add(lighting);
const key=new T.DirectionalLight(0xffc99e,1.08);
key.position.set(-17,29,48);scene.add(key);
const rim=new T.DirectionalLight(0x9b9df5,.64);
rim.position.set(28,25,-85);scene.add(rim);
const city=buildCity(scene), highway=buildHighway(scene);
const actors=buildActors(scene), beacon=buildBeacon(scene), fx=effects(scene);
const wind=buildWind(scene);
let academic;
const carMeshes=new Map(),driverMeshes=new Map();
let taxi,driver,garageTab='car';
function selectModels() {
  taxi?.setVisible(false);
  if(driver)driver.visible=false;
  if(!carMeshes.has(chosenCar.id))carMeshes.set(chosenCar.id,buildTaxi(scene,chosenCar));
  if(!driverMeshes.has(chosenDriver.id))driverMeshes.set(chosenDriver.id,buildDriver(scene,chosenDriver));
  taxi=carMeshes.get(chosenCar.id);
  driver=driverMeshes.get(chosenDriver.id);
}
selectModels();
highway.root.visible=false;
const world={city,highway};
const defaultTier=cores<=4?0:window.matchMedia('(pointer: coarse)').matches||cores<=8?1:2;
let quality=defaultTier;
let screen='title', modal=null, shift=null, selected='city', selectedActivity='taxi', cam=0, free=false, titleTime=0;
let buffer=0, lastFrame=0, nextFrame=0, resolution=1, fps=60, frameTime=.0167, poor=0, activeAge=0, nextHUD=0, toastUntil=0, dialogueUntil=0, lost=false;
let aim=new T.Vector3(), desired=new T.Vector3(), groundAnchor=new T.Vector3(), focus=new T.Vector3();
let firstCamera=true, camHeading=0, trauma=0, focusBefore=null, fromHelp=null, pausedFrame=false;
let cashRecord=Number.isFinite(save.bestCity)?save.bestCity:0, roadRecord=Number.isFinite(save.bestRoad)?save.bestRoad:0;
const prevTouch=new Map();
const keys=new Set();
const handheld={};
const idle={...chosenDistrict.spawn,speed:0,wheel:0,steer:0,boosting:false,braking:false};
const displayPlayer={};
const flash = $('flash');

function setQuality(level) {
  quality=clamp(level,0,2);
  const q=TIERS[quality];
  renderer.setPixelRatio(Math.min(q.ratio,(window.devicePixelRatio||1)*q.scale*resolution));
  resize();
  scene.fog.density=1.11/q.fog;
}
function resize() {
  pausedFrame=false;
  const width=$('game').clientWidth,height=$('game').clientHeight;
  if(!width||!height)return;
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
  if(modal==='map')redrawLarge();
}
function status(message) { $('access-status').textContent=message; }
function notify(message,seconds=2.5) {
  const e=$('toast');e.textContent=message;e.hidden=false;toastUntil=(shift?.time??0)+seconds;
  status(message);
}
function playStoryVoice(beat) {
  if(pref.storyVoice&&!audio.muted&&!document.hidden)narrator.say(beat,pref.storyLanguage);
}
function showBeat() {
  const scene=cinematic;
  const beat=scene.beats[scene.index];
  const lang=LANGUAGES[pref.storyLanguage];
  scene.age=0;
  scene.duration=clamp(2.5+beat.text.length/15,4.2,10.7);
  $('cinema-title').textContent=lang[scene.kind];
  $('cinema-place').textContent=shift.district.name;
  $('cinema-caption').lang=lang.tag;
  $('cinema-speaker').textContent=beat.speaker;
  $('cinema-line').textContent=beat.text;
  $('cinema-skip').textContent=lang.skip;
  $('cinema-next').textContent=scene.index===scene.beats.length-1?lang.done:lang.next;
  playStoryVoice(beat);
}
function beginStory(kind, complete, job) {
  clearInput();buffer=0;
  cinematic={kind,beats:storyBeats(kind,pref.storyLanguage,shift.district,chosenDriver,job),index:0,complete};
  $('hud').hidden=true;
  $('cinematic').hidden=false;
  $('cinema-next').focus({preventScroll:true});
  updateAudio();
  if(kind!=='curb')audio.effect('dispatch',.38);
  showBeat();
}
function finishStory() {
  if(!cinematic)return;
  const {complete}=cinematic;
  cinematic=null;narrator.stop();clearInput();buffer=0;firstCamera=true;lastFrame=0;
  $('cinematic').hidden=true;$('hud').hidden=false;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  updateAudio();
  complete?.();
}
function nextBeat() {
  if(!cinematic)return;
  if(++cinematic.index===cinematic.beats.length)finishStory();
  else showBeat();
}
function speak(who,line,meta) {
  const lang=LANGUAGES[pref.storyLanguage];
  const text=meta?fareLine(meta.job,meta.phase,pref.storyLanguage):line;
  if(pref.cinematics&&meta?.phase==='board'&&meta.index===0) {
    beginStory('curb',null,meta.job);
    return;
  }
  $('dialogue').hidden=false;$('speaker').textContent=who;$('line').textContent=text;
  $('line').lang=lang.tag;
  dialogueUntil=shift.time+clamp(2+text.length/15,4.7,9.5);
  status(who+' · '+text);
  playStoryVoice({speaker:who,text,role:'passenger'});
}
function displayQuiz(question) {
  $('quiz').hidden=!question;
  if(!question)return;
  const lang=LANGUAGES[pref.storyLanguage];
  const text=shift?.job?fareQuestion(shift.job.data,question.phase,pref.storyLanguage):question.text;
  $('quiz').lang=lang.tag;
  $('quiz-stage').textContent='· '+lang.stages[question.phase];
  $('quiz-question').textContent=text;
  $('answers').replaceChildren(...question.options.map((option,i)=>{
    const button=document.createElement('button');button.type='button';button.dataset.answer=i;
    const key=document.createElement('kbd');key.textContent=i+1;
    button.append(key,String(option));return button;
  }));
  status(text+' · '+question.options.join(', '));
}
function showFlash() {
  if(flash.animate)flash.animate([{opacity:.8},{opacity:0}],{duration:420,easing:'ease-out'});
}
function remember(run) {
  if(run.trial) {
    if(run.trial.finished) {
      if(!save.trials||typeof save.trials!=='object')save.trials={};
      const key=run.district.id;
      save.trials[key]=Math.min(save.trials[key]||Infinity,run.trial.elapsed);
    }
  } else if(run.modeCity&&run.activity==='taxi') {
    save.lastShift={net:run.net,payouts:run.payouts,completed:run.ended,district:run.district.id};
    if(run.ended) {
      if(!save.districts||typeof save.districts!=='object')save.districts={};
      save.districts[run.district.id]=Math.max(save.districts[run.district.id]||0,run.net);
      save.bestCity=cashRecord=Math.max(cashRecord,run.net);
    }
  } else if(!run.modeCity&&run.ended)save.bestRoad=roadRecord=Math.max(roadRecord,run.bestDistance);
  persist();
  record();
}
function record() {
  $('record').textContent = 'SHIFT RECORD · '+(cashRecord?cashRecord+' MXN':'—')+(roadRecord?'     /     ROAD · '+(roadRecord/1000).toFixed(2)+' KM':'');
}
function updateProfile() {
  Object.assign(idle,chosenDistrict.spawn);
  $('title-profile').textContent=chosenDriver.name+' · '+chosenCar.name+' · '+chosenDistrict.short;
  $('location-name').textContent=chosenDistrict.name.toUpperCase();
  $('location-detail').textContent=chosenDistrict.type.toUpperCase();
  $('crew-image').src=garageImage(chosenDriver,'driver');
  $('crew-name').textContent=chosenDriver.name;
  $('crew-car').textContent=chosenCar.name;
}
const events={
  toast:notify,dialogue:speak,quiz:displayQuiz,flash:showFlash,save:remember,
  slide:p=>fx.slide(p,shift.mode),
  crash:(x,z,severity)=>{fx.crash(x,z,severity,shift.mode);trauma=Math.max(trauma,severity*.68);},
  effect:(kind,amount)=>audio.effect(kind,amount),
  bump:()=>{trauma=Math.max(trauma,.34);audio.effect('brake',.34);notify('Speed bump · slow down for a smoother ride');},
  engine:(p,slide)=>audio.engine(p,slide),
  end:reason=>{
    if(pref.cinematics&&shift.activity==='taxi'&&shift.modeCity&&shift.payouts.length===shift.jobs.length)
      beginStory('close',()=>panel('summary',reason));
    else panel('summary',reason);
  },
};

function clearInput() {
  keys.clear();
  for(const [pointer,button] of prevTouch) {
    delete handheld[pointer];button.classList.remove('held');
    if(button.hasPointerCapture(pointer))button.releasePointerCapture(pointer);
  }
  prevTouch.clear();
}
function driving() {return screen==='drive'&&!modal&&!cinematic&&!document.hidden&&!lost&&!shift?.ended;}
function updateAudio() {
  const active=driving()||Boolean(cinematic&&!document.hidden&&!lost);
  audio.sync(active);
  if(!active||audio.muted||!pref.storyVoice)narrator.stop();
}
function start(mode, activity = 'taxi') {
  if(lost)return;
  selected=mode;selectedActivity=activity;free=activity==='free';
  clearInput();narrator.stop();audio.start();
  shift=new Shift(mode,events,world,{district:chosenDistrict,vehicle:chosenCar,activity});
  $('overlay').classList.remove('garage-view');
  if(mode==='highway')highway.update(0);
  city.root.visible=mode==='city';highway.root.visible=mode==='highway';
  sky.userData.setMode(mode);
  cam=0; firstCamera=true;activeAge=0;buffer=0;poor=0;nextHUD=0;trauma=0;
  fx.clear();
  screen='drive';modal=null;$('overlay').hidden=true;$('title').hidden=true;$('hud').hidden=false;
  for(const id of ['quiz','dialogue','prompt','toast'])$(id).hidden=true;
  updateRadio();updateAudio();
  if(shift.trial)notify('The clock starts when you move · follow the checkpoints',4);
  else if(mode==='city'&&!free)notify('Follow the gold route to the pickup bay',4.2);
  else if(mode==='highway')notify('Carretera 18 · keep the taxi running',3.8);
  else notify('Free drive · '+chosenDistrict.name,3);
  if(!storage&&!storageNotice) {
    notify('Local saves are unavailable on this browser',4.5);storageNotice=true;
  }
  updateHUD(true);
  if(pref.cinematics&&shift.modeCity&&activity==='taxi')beginStory('open');
}
function title() {
  $('academic').hidden=true;
  clearInput();narrator.stop();cinematic=null;$('cinematic').hidden=true;screen='title';modal=null;shift=null;cam=0;titleTime=0;firstCamera=true;fx.clear();
  city.root.visible=true;city.update(0,false);highway.root.visible=false;sky.userData.setMode('city');
  $('overlay').hidden=true;$('title').hidden=false;$('hud').hidden=true;
  record();updateProfile();updateAudio();
  $('start').focus({preventScroll:true});
}
function updateRadio() {
  $('radio-no').textContent=String(audio.station+1).padStart(2,'0');
  $('radio-name').textContent=audio.muted?'Muted':audio.radio?STATIONS[audio.station].name:'Radio off';
  updateAudio();
}
function trialClock(t) {return displayTime(t)+'.'+Math.floor(t%1*10);}
function displayTime(t) {return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');}
function distanceText(d) { return d>=1000?(d/1000).toFixed(2)+' km':Math.max(0,Math.round(d))+' m'; }
function updateHUD(force=false) {
  if(!shift||(!force&&shift.time<nextHUD))return;
  nextHUD=shift.time+.091;
  const p=shift.player;
  const v=Math.round(Math.abs(p.speed)*3.6);
  $('speed').textContent=String(v).padStart(3,'0');
  $('gear').textContent=p.speed<-.35?'R':v===0?'N':'D';
  for(const [key,value] of [['fuel',p.fuel],['turbo',p.boost]]) {
    $(key+'-bar').style.transform='scaleX('+(value/100)+')';
    $(key+'-text').textContent=Math.ceil(value)+'%';
  }
  $('fines').textContent=shift.fines+' '+(shift.fines===1?'fine':'fines');
  $('fps').textContent=Math.round(fps)+' FPS · '+TIERS[quality].name.toUpperCase();
  $('limit').textContent=shift.roadLimit;
  $('earn-label').textContent=shift.trial?'TIME':shift.modeCity?'SHIFT EARNINGS':'DISTANCE';
  $('earnings').textContent=shift.trial?trialClock(shift.trialTime):shift.modeCity?shift.net:(shift.bestDistance/1000).toFixed(2);
  $('earn-unit').textContent=shift.trial?'':shift.modeCity?'MXN':'KM';
  $('mode-label').textContent=shift.trial?'TIME TRIAL':shift.modeCity?(free?'FREE DRIVE':'NIGHT SHIFT'):'CARRETERA';
  const job=shift.job, kind=$('task-kind');
  if(shift.trial) {
    const t=shift.trial;
    kind.textContent='CHECKPOINT '+Math.min(t.index+1,t.gates.length)+' / '+t.gates.length;
    $('task-title').textContent=t.name;
    $('task-detail').textContent=t.start===null?'Accelerate to start the clock':'Target '+trialClock(t.par);
    $('task-distance').textContent=shift.target?distanceText(shift.remaining):'✓';
    const next=shift.route.slice(1).find(pt=>dist(pt,p)>8)||shift.target;
    $('turn-arrow').textContent=next?'↑':'✓';
    $('turn-arrow').style.transform=next?'rotate('+(Math.atan2(next.x-p.x,p.z-next.z)-p.yaw)+'rad)':'';
  } else if(shift.modeCity&&job) {
    const phase=job.state==='settled'?'FARE COMPLETE':job.state==='boarding'?'BOARDING':shift.carrying?'DROPOFF':'PICKUP';
    kind.textContent=phase+' · '+String(job.index+1).padStart(2,'0')+'/'+String(shift.jobs.length).padStart(2,'0');
    $('task-title').textContent=fareTitle(job.data,pref.storyLanguage);
    $('task-detail').textContent=shift.target ? shift.target.name+(shift.carrying?' · '+shift.meter+' MXN meter':'') : 'Paid · next fare shortly';
    $('task-distance').textContent=shift.target?distanceText(shift.remaining):'✓';
    const next=shift.route.slice(1).find(pt=>dist(pt,p)>8)||shift.target;
    const angle=next?Math.atan2(next.x-p.x,p.z-next.z)-p.yaw:0;
    $('turn-arrow').textContent=next?'↑':'✓';
    $('turn-arrow').style.transform='rotate('+angle+'rad)';
  } else if(shift.modeCity) {
    kind.textContent=districtAt(p.x,p.z).name.toUpperCase();
    $('task-title').textContent=free?'Free drive':'Shift complete';
    $('task-detail').textContent=free?'Explore the town · J for shift details':'Three fares settled';
    $('task-distance').textContent='';
    $('turn-arrow').textContent='✣';$('turn-arrow').style.transform='';
  } else {
    const index=Math.floor(-p.z/HIGH_CHUNK);
    const gate=highwayToll(index)&&shift.pit;
    let nextToll=index+1;
    while(!highwayToll(nextToll))nextToll++;
    kind.textContent=gate?'TOLL STOP':'CARRETERA 18';
    $('task-title').textContent=gate?'Caseta de la Luna':'Endless highway';
    $('task-detail').textContent=gate?'Refuel in right lane after gate':Math.ceil(p.condition)+'% taxi condition';
    $('task-distance').textContent=gate?'':distanceText(Math.max(0,p.z+nextToll*HIGH_CHUNK+55));
    $('turn-arrow').textContent=gate?'▤':'↑';$('turn-arrow').style.transform='';
  }
  const prompt=shift.prompt;
  $('prompt').hidden=!prompt;$('prompt-label').textContent=prompt;
  if(!prompt&&shift.modeCity&&p.fuel<=0&&shift.time>=toastUntil)notify('Reserve power · see fuel stops on the map',5);
  if(shift.time>=toastUntil)$('toast').hidden=true;
  if(shift.time>=dialogueUntil)$('dialogue').hidden=true;
  drawMap($('mini'),shift);
}

const SETTINGS = () => `
  <div class="settings">
    <label class="setting"><span>Story language</span><select id="story-language-option">
      ${Object.entries(LANGUAGES).map(([code,lang])=>'<option value="'+code+'" lang="'+lang.tag+'"'+(pref.storyLanguage===code?' selected':'')+'>'+lang.label+'</option>').join('')}
    </select></label>
    <label class="setting"><span>Story voices</span><input id="story-voice-option" type="checkbox"${pref.storyVoice?' checked':''}></label>
    <label class="setting"><span>Story cutscenes</span><input id="cinematics-option" type="checkbox"${pref.cinematics?' checked':''}></label>
    <label class="setting"><span>Graphics</span><select id="quality-option">
      ${['auto','low','medium','high'].map((v,i)=>'<option value="'+v+'"'+(pref.quality===v?' selected':'')+'>'+['Auto','Low','Medium','High'][i]+'</option>').join('')}
    </select></label>
    <label class="setting"><span>Frame cap</span><select id="frame-option"><option value="60">60 FPS</option><option value="30"${pref.cap===30?' selected':''}>30 FPS</option></select></label>
    <label class="setting"><span>Radio</span><input id="radio-option" type="checkbox"${audio.radio?' checked':''}></label>
    <label class="setting"><span>Station</span><select id="station-option">
      ${STATIONS.map((s,i)=>'<option value="'+i+'"'+(audio.station===i?' selected':'')+'>'+s.name+'</option>').join('')}
    </select></label>
    <label class="setting"><span>Mute all</span><input id="mute-option" type="checkbox"${audio.muted?' checked':''}></label>
  </div>`;
const button = (action,label,primary=false) => '<button class="'+(primary?'primary':'ghost')+'" data-act="'+action+'">'+label+'</button>';
const actions = (...buttons) => '<div class="panel-actions">'+buttons.join('')+'</div>';
function jobRows(run) {
  if(run&&free)return '<p>Free drive is active. Return to the title screen to start a new shift.</p>';
  return (run?.jobs||FARES[chosenDistrict.id].map((data,id)=>({data,index:id,state:'available'}))).map((j,i)=>{
    const current=run?.current??0;
    const captions={available:'Waiting',boarding:'Boarding',inTransit:'In transit',dropoffReady:'Dropoff ready',settled:'Settled'};
    const paid=run?.payouts[i];
    const marker=i>current?'UPCOMING':paid?'+'+(paid.fare+paid.tip+paid.bonus)+' MXN':captions[j.state].toUpperCase();
    return '<div class="job-row"><div><strong>'+fareTitle(j.data,pref.storyLanguage)+'</strong><em>'+j.data.pickup.name+' → '+j.data.drop.name+'</em></div><small>'+marker+'</small></div>';
  }).join('');
}
function summary(reason) {
  const run=shift;
  const stat=(label,value)=>'<div class="stat"><small>'+label+'</small><strong>'+value+'</strong></div>';
  if(run.trial) {
    const t=run.trial, best=save.trials?.[run.district.id];
    return '<p class="summary-head">'+(reason||'Run ended')+'</p><div class="stats">'+
      stat('TIME',trialClock(run.trialTime))+stat('TARGET',trialClock(t.par))+
      stat('PERSONAL BEST',best?trialClock(best):'—')+stat('CHECKPOINTS',t.index+' / '+t.gates.length)+
      stat('RESET PENALTY',t.penalty+' s')+'</div>'+actions(button('replay','Retry time trial',true),button('title','Title screen'));
  }
  if(!run.modeCity) {
    return '<p class="summary-head">'+(reason||'Drive ended')+'</p><div class="stats">'+
      stat('DISTANCE',(run.bestDistance/1000).toFixed(2)+' km')+stat('PERSONAL BEST',(roadRecord/1000).toFixed(2)+' km')+
      stat('DRIVE TIME',displayTime(run.duration))+stat('TAXI CONDITION',Math.ceil(run.player.condition)+'%')+
      stat('SPEED CAMERA FINES',run.fines)+'</div>'+actions(button('replay','Drive again',true),button('title','Title screen'));
  }
  const comfort=run.payouts.length?Math.round(run.payouts.reduce((n,p)=>n+p.comfort,0)/run.payouts.length):0;
  const tips=run.payouts.reduce((n,p)=>n+p.tip+p.bonus,0);
  return '<p class="summary-head">'+(run.payouts.length===3?'Three fares delivered. Buenas noches.':free?'Free drive ended.':'Your taxi is off duty.')+'</p><div class="stats">'+
    stat('NET EARNINGS',run.net+' MXN')+stat('FARES',run.payouts.length+' / 3')+stat('TIPS',tips+' MXN')+
    stat('COMFORT',run.payouts.length?comfort+'%':'—')+stat('FINES & FUEL',(run.fineCost+run.fuelCost)+' MXN')+stat('SHIFT TIME',displayTime(run.duration))+
    '</div>'+jobRows(run)+actions(button('replay','Replay shift',true),button('free','Free drive'),button('title','Title screen'));
}
function redrawLarge() {
  const canvas=$('large-map');
  if(!canvas)return;
  canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;
  drawMap(canvas,shift,true);
}
function routePanel() {
  const current=chosenDistrict;
  return `<div class="route-grid">${DISTRICTS.map(d=>`
      <button type="button" class="district-card" style="--district:${d.tint}" data-district="${d.id}" aria-pressed="${d===current}">
        <strong>${d.name}</strong><span>${d.type}</span>
        ${save.trials?.[d.id]?'<span class="district-record">Best trial · '+trialClock(save.trials[d.id])+'</span>':''}
      </button>`).join('')}</div>
    <p class="route-description">The four districts share one road network. Your district sets the starting point, fares, and time-trial course.</p>`+
    actions(button('start','Start shift',true),button('free','Free drive'),
      button('trial','Time trial · '+COURSES[current.id].name),button('highway','Carretera · Endless'));
}
function panel(type,reason) {
  if(!type)return;
  if(!modal)focusBefore=document.activeElement;
  if(type==='help')fromHelp=modal;
  modal=type;pausedFrame=false;clearInput();buffer=0;updateAudio();
  const names={garage:'Garage',routes:'Routes & modes',help:'Controls & settings',pause:'Paused',map:shift?.modeCity?'Regional road map':'Carretera 18',jobs:'Dispatch',summary:shift?.trial?'Time trial results':shift?.modeCity?'End of shift':'Road report'};
  $('panel-title').textContent=names[type];
  $('panel-type').textContent=type==='summary'?'NIGHT REPORT':type==='jobs'?'FARE MANIFEST':'MAGUEY TAXI';
  $('close-panel').hidden=type==='summary';
  const body=$('panel-body');
  if(type==='garage')body.innerHTML=garagePanel(garageTab,chosenCar,chosenDriver);
  if(type==='routes')body.innerHTML=routePanel();
  if(type==='help') body.innerHTML=SETTINGS()+'<div class="controls">'+BINDINGS.map(([label,binding])=>'<div class="control"><span>'+label+'</span><kbd>'+binding+'</kbd></div>').join('')+'</div>';
  if(type==='pause')body.innerHTML=SETTINGS()+actions(button('close','Resume',true),button('map','Map'),button('jobs','Jobs'),button('help','Controls'),button('recover','Reset taxi'),button('end',shift?.modeCity?'End shift':'End run'));
  if(type==='map')body.innerHTML='<canvas class="map-large" id="large-map" aria-label="Full map of the current route"></canvas><div class="map-key">'+
    (shift?.modeCity?'<span><b>◆</b> Pickup</span><span>■ Dropoff</span><span><b>━</b> Route</span><span>● Landmark / fuel</span><span>■ Speed camera</span>':'<span><b>━</b> Toll & fuel</span><span>■ Speed camera</span><span>▮ Traffic</span>')+'</div>';
  if(type==='jobs')body.innerHTML=shift?.trial?'<p>Follow each checkpoint in order. Resetting the taxi adds five seconds.</p>':shift?.modeCity?jobRows(shift)+'<p>Stop in the marked curb bay below 3 km/h and press E.</p>':'<p>Drive as far as you can on Carretera 18. Refuel in the right lane just beyond each toll gate. Your best distance is saved on this browser.</p>';
  if(type==='summary')body.innerHTML=summary(reason);
  $('overlay').classList.toggle('garage-view',type==='garage');
  $('overlay').hidden=false;
  if(type==='map')redrawLarge();
  if(type==='summary')body.querySelector('button').focus({preventScroll:true});
  else $('close-panel').focus({preventScroll:true});
}
function closePanel() {
  if(modal==='summary')return;
  if(modal==='help'&&fromHelp==='pause') {panel('pause');return;}
  modal=null;$('overlay').hidden=true;$('overlay').classList.remove('garage-view');clearInput();buffer=0;updateAudio();
  if(focusBefore?.isConnected&&focusBefore!==document.body)focusBefore.focus({preventScroll:true});
}
function togglePanel(type) {
  if(screen!=='drive'||shift.ended)return;
  if(modal===type)closePanel();else panel(type);
}
function action(command) {
  if(command==='academic'||(command==='academic-record'&&screen==='title')) {
    clearInput();narrator.stop();screen='academic';modal=null;lastFrame=0;updateAudio();
    $('title').hidden=true;$('hud').hidden=true;$('overlay').hidden=true;$('academic').hidden=false;
    academic??=buildAcademic();
    academic.start(chosenCar,command==='academic-record');
    $('academic-play').focus({preventScroll:true});
  }
  else if(command==='academic-record')academic?.toggleRecording();
  else if(command==='academic-play')academic?.toggle();
  else if(command==='academic-reset')academic?.reset();
  else if(command==='academic-grid')academic?.toggleGrid();
  else if(command==='next-beat')nextBeat();
  else if(command==='skip-scene')finishStory();
  else if(command==='start'&&!$('start').disabled) start('city');
  else if(command==='highway'&&!$('highway').disabled) start('highway');
  else if(command==='title')title();
  else if(command==='replay')start(selected,selectedActivity);
  else if(command==='free')start('city','free');
  else if(command==='trial')start('city','trial');
  else if(['garage','routes'].includes(command)&&screen==='title')panel(command);
  else if(command==='close')closePanel();
  else if(command==='help')panel('help');
  else if(['pause','jobs','map'].includes(command))togglePanel(command);
  else if(command==='end'&&shift)shift.end();
  else if(command==='recover'&&shift&&!shift.ended) {
    shift.recover();firstCamera=true;
    if(modal)closePanel();
  } else if(command==='station') {
    audio.select((audio.station+1)%STATIONS.length);
    pref.station=audio.station;persist();updateRadio();
    if(shift)notify(STATIONS[audio.station].name+' · '+STATIONS[audio.station].genre);
  } else if(command==='radio') {
    pref.radio=audio.radio=!audio.radio;persist();updateRadio();
    if(shift)notify(audio.radio?'Radio on':'Radio off');
  } else if(command==='mute') {
    pref.muted=audio.muted=!audio.muted;persist();updateRadio();
    if(cinematic&&!audio.muted)playStoryVoice(cinematic.beats[cinematic.index]);
    if(shift)notify(audio.muted?'All audio muted':'Audio unmuted');
  } else if(driving()) {
    if(command==='interact')shift.interact();
    if(command==='camera') {cam=(cam+1)%CAM_NAMES.length;firstCamera=true;notify(CAM_NAMES[cam]+' camera',1.35);}
    if(command==='horn')audio.effect('horn');
    updateHUD(true);
  }
}
document.addEventListener('click',event=>{
  const a=event.target.closest('[data-act]');
  const q=event.target.closest('[data-answer]');
  if(a)action(a.dataset.act);
  const tab=event.target.closest('[data-garage]');
  const card=event.target.closest('[data-garage-choice]');
  const district=event.target.closest('[data-district]');
  if(screen==='title'&&modal==='garage'&&(tab||card)) {
    if(tab)garageTab=tab.dataset.garage;
    else if(garageTab==='driver')chosenDriver=DRIVERS.find(item=>item.id===card.dataset.garageChoice)??chosenDriver;
    else chosenCar=VEHICLES.find(item=>item.id===card.dataset.garageChoice)??chosenCar;
    pref.vehicle=chosenCar.id;pref.driver=chosenDriver.id;
    selectModels();updateProfile();persist();
    panel('garage');
    const selector=card?'[data-garage-choice][aria-pressed="true"]':'[data-garage][aria-pressed="true"]';
    $('panel-body').querySelector(selector)?.focus({preventScroll:true});
  }
  if(district&&screen==='title'&&modal==='routes') {
    chosenDistrict=DISTRICTS.find(item=>item.id===district.dataset.district)??chosenDistrict;
    pref.district=chosenDistrict.id;persist();updateProfile();
    panel('routes');
    $('panel-body').querySelector('[data-district][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  if(q&&driving()){shift.answer(Number(q.dataset.answer));updateHUD(true);}
});
document.addEventListener('change',event=>{
  const e=event.target;
  if(['story-language','story-language-option'].includes(e.id)&&Object.hasOwn(LANGUAGES,e.value)) {
    pref.storyLanguage=e.value;$('story-language').value=e.value;
    narrator.stop();
    if(shift?.quiz)displayQuiz(shift.quiz);
    if(shift)updateHUD(true);
  } else if(e.id==='story-voice-option')pref.storyVoice=e.checked;
  else if(e.id==='cinematics-option')pref.cinematics=e.checked;
  else if(e.id==='quality-option') {
    pref.quality=e.value;resolution=1;
    setQuality(e.value==='auto'?defaultTier:TIERS.findIndex(t=>t.name.toLowerCase()===e.value));
    poor=0;activeAge=0;
  } else if(e.id==='frame-option'){pref.cap=Number(e.value);nextFrame=0;}
  else if(e.id==='station-option'){audio.select(Number(e.value));pref.station=audio.station;}
  else if(e.id==='radio-option')pref.radio=audio.radio=e.checked;
  else if(e.id==='mute-option')pref.muted=audio.muted=e.checked;
  else return;
  persist();updateRadio();
});
window.addEventListener('keydown',event=>{
  const {code}=event;
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(code==='KeyT'&&!event.repeat&&(screen==='academic'||(screen==='title'&&!modal))) {
    if(event.target instanceof HTMLSelectElement)return;
    event.preventDefault();action('academic-record');return;
  }
  if(screen==='academic') {
    if(code==='Escape'){event.preventDefault();title();}
    else if(code==='KeyG'&&!event.repeat){event.preventDefault();action('academic-grid');}
    else if(code==='KeyW'||code==='ArrowRight'||code==='ArrowUp'){event.preventDefault();keys.add(code);}
    return;
  }
  if(cinematic) {
    if(code==='Escape') {event.preventDefault();if(!event.repeat)finishStory();}
    else if(code==='KeyM') {event.preventDefault();if(!event.repeat)action('mute');}
    else if(code==='Tab') {
      event.preventDefault();
      const next=document.activeElement===$('cinema-next')?$('cinema-skip'):$('cinema-next');
      next.focus({preventScroll:true});
    }
    return;
  }
  if(code==='Tab'&&modal) {
    const tabbable=[...$('overlay').querySelectorAll('button:not([hidden]),select,input')];
    const first=tabbable[0],last=tabbable.at(-1);
    if(event.shiftKey&&document.activeElement===first){ event.preventDefault(); last?.focus(); }
    if(!event.shiftKey&&document.activeElement===last){ event.preventDefault(); first?.focus(); }
    return;
  }
  if(code==='Escape') {
    event.preventDefault();
    if(!event.repeat) {
      if(modal==='summary')title();
      else if(modal)closePanel();
      else if(screen==='drive')action('pause');
    }
    return;
  }
  if(modal) {
    if(!event.repeat&&((code==='KeyG'&&modal==='map')||(code==='KeyJ'&&modal==='jobs')))closePanel();
    return;
  }
  if(screen==='title') {
    if(code==='Enter'&&!event.repeat&&!(event.target instanceof HTMLButtonElement||event.target instanceof HTMLSelectElement)) {
      event.preventDefault(); action('academic');
    }
    return;
  }
  if(KEY_INPUT[code]) {
    if(code==='Space'&&event.target instanceof HTMLButtonElement)event.target.blur();
    event.preventDefault();
    if(driving())keys.add(code);
  } else if(ACTIONS[code]||/^Digit[123]$|^Numpad[123]$/.test(code)) {
    event.preventDefault();
    if(event.repeat)return;
    if(ACTIONS[code])action(ACTIONS[code]);
    else if(driving()){shift.answer(Number(code.at(-1))-1);updateHUD(true);}
  }
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>{clearInput();buffer=0;});
document.addEventListener('visibilitychange',()=>{
  clearInput();buffer=0;lastFrame=0;updateAudio();
  if(cinematic&&!document.hidden)playStoryVoice(cinematic.beats[cinematic.index]);
});
for(const btn of document.querySelectorAll('[data-hold]')) {
  btn.addEventListener('pointerdown',event=>{
    if(!driving())return;
    event.preventDefault();btn.setPointerCapture(event.pointerId);
    prevTouch.set(event.pointerId,btn);handheld[event.pointerId]=btn.dataset.hold;btn.classList.add('held');
  });
  const release=event=>{
    delete handheld[event.pointerId];prevTouch.delete(event.pointerId);
    if(![...prevTouch.values()].includes(btn))btn.classList.remove('held');
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(name,release);
}
window.addEventListener('resize',resize);
$('scene').addEventListener('webglcontextlost',event=>{
  event.preventDefault();lost=true;clearInput();updateAudio();
  if(screen==='drive'&&!shift.ended)panel('pause');
  else $('load-error').textContent='The graphics context was interrupted. Waiting for WebGL to recover.';
});
$('scene').addEventListener('webglcontextrestored',()=>{
  lost=false;firstCamera=true;lastFrame=0;$('load-error').textContent='';
  updateAudio();requestAnimationFrame(frame);
});

function clipCamera(from,to,obstacles,mode) {
  let closest=1;
  const dx=to.x-from.x,dz=to.z-from.z;
  for(const obstacle of obstacles) {
    let low=0,high=closest;
    for(const [origin,delta,center,extent] of [[from.x,dx,obstacle.x,obstacle.hx+.40],[from.z,dz,obstacle.z,obstacle.hz+.40]]) {
      if(Math.abs(delta)<.0001) {if(Math.abs(origin-center)>extent){low=2;break;}continue;}
      const a=(center-extent-origin)/delta,b=(center+extent-origin)/delta;
      low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
    }
    if(low<=high&&low>=.005&&mix(from.y,to.y,low)<groundY(obstacle.z,mode)+obstacle.h+.35)closest=Math.max(.13,low-.055);
  }
  to.lerpVectors(from,to,closest);
  to.y=Math.max(to.y,groundY(to.z,mode)+.65);
}
function positionCamera(p,dt,mode) {
  const y=groundY(p.z,mode);
  if(cinematic) {
    const beat=cinematic.beats[cinematic.index];
    const t=reducedMotion.matches?.25:clamp(cinematic.age/cinematic.duration,0,1);
    const c=Math.cos(p.yaw), f=Math.sin(p.yaw);
    const shots={
      wide:[mix(-14,-9,t),mix(17,14,t),mix(16,13,t),-7,1.4,23,54],
      cab:[mix(-4.9,-3.5,t),mix(2.55,2.1,t),mix(5.8,5.1,t),.6,1.3,-.3,50],
      curb:[mix(5.5,4.55,t),mix(2.65,2.2,t),mix(5,4.2,t),1.1,1.25,-.2,49],
      departure:[mix(-5.1,-6.7,t),mix(3.25,4.55,t),mix(8,10.9,t),0,1.4,2.5,57],
    };
    const [side,height,back,look,lookY,lookAhead,fov]=shots[beat.shot];
    groundAnchor.set(p.x,y+1.64,p.z);
    desired.set(p.x+c*side-f*back,y+height,p.z+f*side+c*back);
    clipCamera(groundAnchor,desired,world.city.nearby(p,26),'city');
    camera.position.copy(desired);
    camera.lookAt(p.x+c*look+f*lookAhead,y+lookY,p.z+f*look-c*lookAhead);
    camera.fov=fov+(camera.aspect<.75?12:0);
    camera.updateProjectionMatrix();
    return;
  }
  if(screen==='title') {
    const portrait=camera.aspect<.84;
    const drift=reducedMotion.matches?0:Math.sin(titleTime*.26)*.38;
    const f=Math.sin(p.yaw), c=Math.cos(p.yaw);
    const side=modal==='garage'&&!portrait?-5.8:-(portrait?3.5:4.9)+drift;
    const back=modal==='garage'&&!portrait?7.85:10.7;
    const look=modal==='garage'&&!portrait?-3.9:portrait?-1.1:-3.6;
    const lookAhead=modal==='garage'&&!portrait?3.45:20;
    camera.position.set(p.x+c*side-f*back,y+(portrait?3.8:3.45),p.z+f*side+c*back);
    camera.lookAt(p.x+c*look+f*lookAhead,y+(modal==='garage'?1.1:2),p.z+f*look-c*lookAhead);
    camera.fov=portrait?63:55;camera.updateProjectionMatrix();
    return;
  }
  if(firstCamera)camHeading=p.yaw;
  camHeading+=wrapAngle(p.yaw-camHeading)*(1-Math.exp(-dt*(cam===2?14:6.8)));
  const f=Math.sin(camHeading), z=-Math.cos(camHeading);
  const velocity=Math.min(1,Math.abs(p.speed)/38);
  const portrait=camera.aspect<.75;
  const obstacle=mode==='city'?world.city.nearby(p,26):world.highway.colliders;
  if(cam===2) {
    desired.set(p.x+f*.90,y+1.44,p.z+z*.90);
    aim.set(p.x+f*38,y+.75,p.z+z*38);
  } else {
    const back=(cam===0?6.25+velocity*1.55:12.9+velocity*2.0)+(portrait?1.8:0);
    const h=(cam===0?2.56+.30*velocity:6.7+.68*velocity)+(portrait?.52:0);
    groundAnchor.set(p.x,y+1.46,p.z);
    desired.set(p.x-f*back,y+h,p.z-z*back);
    clipCamera(groundAnchor,desired,obstacle,mode);
    aim.set(p.x+f*(5.9+velocity*2.5),y+.85,p.z+z*(5.9+velocity*2.5));
  }
  if(firstCamera) {camera.position.copy(desired);focus.copy(aim);firstCamera=false;}
  else {
    camera.position.lerp(desired,1-Math.exp(-dt*(cam===2?24:10.4)));
    if(cam!==2)clipCamera(groundAnchor,camera.position,obstacle,mode);
    focus.lerp(aim,1-Math.exp(-dt*(cam===2?18:11)));
  }
  trauma=Math.max(0,trauma-dt*1.8);
  if(trauma>0&&!reducedMotion.matches)camera.position.y+=Math.sin(performance.now()*.087)*trauma*.21;
  camera.lookAt(focus);
  const target=(cam===2?69:cam===1?57:60)+velocity*(cam===2?13:19)+(p.boosting?4:0)+(portrait?5:0);
  camera.fov=mix(camera.fov,target,1-Math.exp(-dt*4.8));
  camera.updateProjectionMatrix();
}
function interpolate() {
  const alpha=buffer/FIXED,p=shift.player,prev=shift.previous;
  Object.assign(displayPlayer,p);
  displayPlayer.x=mix(prev.x,p.x,alpha);displayPlayer.z=mix(prev.z,p.z,alpha);
  displayPlayer.yaw=prev.yaw+wrapAngle(p.yaw-prev.yaw)*alpha;
  return displayPlayer;
}
const titleCars=new Shift('city',events,world).cars;
function frame(now) {
  if(lost)return;
  requestAnimationFrame(frame);
  if(document.hidden){lastFrame=0;return;}
  if(screen==='drive'&&modal&&pausedFrame){lastFrame=0;return;}
  const elapsed=lastFrame?(now-lastFrame)*.001:FIXED;
  if(lastFrame&&now<nextFrame-.9)return;
  const interval=1000/pref.cap;
  nextFrame=lastFrame?Math.max(nextFrame+interval,now+interval*.27):now+interval;
  lastFrame=now;
  const dt=clamp(elapsed,.001,.32);
  if(screen==='academic') {
    academic.render(dt,elapsed,keys.has('KeyW')||keys.has('ArrowRight')||keys.has('ArrowUp'),camera,renderer);
    return;
  }
  frameTime=mix(frameTime,elapsed,.055);fps=1/frameTime;
  const running=driving();
  if(running) {
    const commands={};
    for(const code of keys)commands[KEY_INPUT[code]]=true;
    for(const key of Object.values(handheld))commands[key]=true;
    buffer+=dt;
    while(buffer>=FIXED&&!shift.ended&&!cinematic) {
      shift.update(commands);
      buffer-=FIXED;
    }
    // An end-of-shift transition can clear the accumulator from inside the simulation callback.
    buffer=clamp(buffer,0,FIXED);
    activeAge+=dt;
    if(pref.quality==='auto'&&activeAge>1.5&&(quality>0||resolution>.53)) {
      const threshold=pref.cap===30?27:43;
      poor=fps<threshold?poor+dt:Math.max(0,poor-dt*1.6);
      if(poor>1.3) {
        if(quality===0)resolution=Math.max(.53,resolution-.16);
        setQuality(quality-1);poor=0;notify('Graphics adjusted · '+TIERS[quality].name,2.5);
      }
    }
    audio.tick();updateHUD();
  }
  if(cinematic) {
    cinematic.age+=dt;
    audio.tick();
    if(cinematic.age>=cinematic.duration&&(!audio.ducked||cinematic.age>=cinematic.duration+4))nextBeat();
  }
  if(screen==='title') titleTime+=dt;
  const p=screen==='title'?idle:running&&!cinematic?interpolate():shift.player;
  const mode=screen==='title'?'city':shift.mode;
  if(screen==='title') {
    city.update(titleTime,false,p,TIERS[quality].range);
    actors.update(titleCars.filter(other=>dist(other,p)>10),[],null,p,mode,TIERS[quality].range);
  } else {
    if(mode==='city')city.update(shift.time,shift.closed,p,TIERS[quality].range);
    else highway.update(p.z,TIERS[quality].range+25);
    actors.update(shift.cars,shift.people,shift.passenger,p,mode,TIERS[quality].range);
  }
  taxi.update(p,mode,now*.001,screen==='drive'&&cam===2);
  const onCamera=cinematic?.beats[cinematic.index]?.shot==='cab';
  driver.visible=Boolean(screen==='title'&&modal==='garage'&&camera.aspect>1||onCamera);
  if(driver.visible) {
    const dx=2.0*Math.cos(p.yaw),dz=2.0*Math.sin(p.yaw);
    driver.position.set(p.x+dx,groundY(p.z+dz,'city'),p.z+dz);
    driver.rotation.y=-p.yaw-2.17;
  }
  beacon.update(screen==='title'?null:shift.target,shift?.time??0,shift?.carrying?'drop':shift?.trial?'checkpoint':'pickup',mode);
  fx.update(running?dt:0,renderer.domElement.height);
  wind(p,dt,running&&!cinematic&&!reducedMotion.matches,mode);
  positionCamera(p,dt,mode);
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
  pausedFrame=Boolean(screen==='drive'&&modal);
}
setQuality(pref.quality==='auto'?defaultTier:TIERS.findIndex(t=>t.name.toLowerCase()===pref.quality));
record();updateProfile();$('story-language').value=pref.storyLanguage;
for(const id of ['start','highway','garage','routes','free-roam','taxi-shift'])$(id).disabled=false;
action('academic');
requestAnimationFrame(frame);
