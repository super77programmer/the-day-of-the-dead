import './hub.css';
import {createLatestRequest} from './latest-request.mjs';
import {playUiClick} from '../audio-cues.ts';
/**
 * The site-wide menu: one hamburger in the upper-right corner that reaches the three
 * experiences, the six subjects and the presentation resources. It is small and loads
 * with the page; the Read, exhibit and Team Guide panels load only when first opened.
 */
export type SiteMode='journey'|'academic';
export type Place={realm:'living'|'dead';id:string;name:string};
/** An optional sound control shown in a Sound section of the menu (e.g. the Plaza band's volume and mute). */
export type SoundMix={music:number;effects:number;ambience:number;muted:boolean};
export type SoundControl={label:string;get:()=>{volume:number;muted:boolean};set:(patch:{volume?:number;muted?:boolean})=>void;mix?:{get:()=>SoundMix;set:(patch:Partial<SoundMix>)=>void}};
export type Host={
 mode:()=>SiteMode;
 sound?:SoundControl;
 startAcademic:()=>Promise<void>;
 startFree:()=>Promise<void>;
 /** Leave any reading view and show the 3D world in its current place. */
 showWorld:()=>Promise<boolean>;
 visitStop:(stop:string)=>Promise<boolean>;
 visitAfterlife:(place:string)=>Promise<boolean>;
 inspect:(study:string)=>Promise<void>;
 openPlaces:()=>void;
 openCultureGuide:()=>void;
 startAdventure?:()=>void;
 startCinematicStudio?:()=>void;
 videoMode?:()=>void;
 isAdventureActive?:()=>boolean;
 pause:(value:boolean)=>void;
 place:()=>Place;
 announce:(text:string)=>void;
};
export type PanelView={view:'read';subject?:string;section?:string}|{view:'exhibit';subject:string}|{view:'guide'}|{view:'documents'}|{view:'walkthrough'};
const MODE_KEY='dia-site-mode-v1';
export function readSavedMode(storage:Storage|null):SiteMode{try{return storage?.getItem(MODE_KEY)==='academic'?'academic':'journey';}catch{return 'journey';}}
export function saveMode(storage:Storage|null,mode:SiteMode){try{storage?.setItem(MODE_KEY,mode);}catch{/* private browsing */}}

const subjectLinks:[id:string,name:string,place:string,glyph:string,study:string][]=[
 ['math','Mathematics','Playroom PS5 · Sunset Drive','ƒ','math'],
 ['english','English Language Arts','The open home · Ancient Story Book','E','story'],
 ['social','Social Studies','When entering the world · Brochure','S','culture'],
 ['languages','Foreign Language','French & German · Courtyard','«»','production'],
 ['ict','ICT','The Playroom · 3D CD & Box','I','design'],
 ['science','Biology & Chemistry','The movement pavilion','B','anatomy'],
];

function soundSection(control:SoundControl){
  const {volume,muted}=control.get(),pct=Math.round(volume*100),name=control.label.toLowerCase(),mix=control.mix?.get();
  const channel=(id:'music'|'effects'|'ambience',label:string)=>{const value=Math.round((mix?.[id]??0)*100);return `<label class="sm-sound-volume"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${value}" data-audio-channel="${id}" aria-label="${label} volume" aria-valuetext="${value}%"><output data-audio-out="${id}">${value}%</output></label>`;};
  const mixer=mix?`<div class="sm-sound-row sm-audio-mixer">${channel('music','Music')}${channel('effects','Effects')}${channel('ambience','Ambience')}<label class="sm-sound-mute"><input type="checkbox" data-audio-muted${mix.muted?' checked':''}> Mute all generated sound</label></div>`:'';
  return `<section class="sm-sound" aria-label="Sound"><h2>Sound · ${control.label}</h2><div class="sm-sound-row"><label class="sm-sound-mute"><input type="checkbox" data-sound-mute${muted?' checked':''}> Mute ${name}</label><label class="sm-sound-volume"><span>Volume</span><input type="range" min="0" max="100" step="5" value="${pct}" data-sound-volume aria-valuetext="${pct}%"><output data-sound-out>${pct}%</output></label></div>${mixer}</section>`;
}
export function createSiteMenu(host:Host){
 const menuButton=document.createElement('button');
 menuButton.id='site-menu-button';menuButton.type='button';menuButton.className='site-menu-button site-menu-floating';
 menuButton.setAttribute('aria-haspopup','dialog');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-controls','site-menu');
 menuButton.innerHTML='<span class="smb-lines" aria-hidden="true"><i></i><i></i><i></i></span><span class="smb-label">Menu</span>';
 const menu=document.createElement('div');
 menu.id='site-menu';menu.className='site-menu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label','Site menu');
 const scrim=document.createElement('div');scrim.className='site-menu-scrim';scrim.hidden=true;
 const panelHost=document.createElement('div');panelHost.id='hub-panel';panelHost.className='hub-panel';panelHost.hidden=true;
 document.body.append(scrim,menu,panelHost,menuButton);

 let returnPlace:Place|null=null,panels:typeof import('./panels')|null=null,pausedByHub=false;
 const loadPanels=async()=>panels??=await import('./panels');
 // Only the newest open may paint; closing the panel cancels a slow chunk that is still loading.
 const panelRequests=createLatestRequest();

 function render(){
  const mode=host.mode(),reading=!panelHost.hidden&&panelHost.dataset.view==='read',guiding=!panelHost.hidden&&panelHost.dataset.view==='guide',adv=!!host.isAdventureActive?.();
  const exp=(id:string,title:string,note:string,on:boolean)=>`<button class="sm-exp${on?' is-current':''}" data-exp="${id}"${on?' aria-current="page"':''}><b>${title}</b><span>${note}</span></button>`;
  menu.innerHTML=`<div class="sm-head"><p class="sm-brand">Día de Muertos<span>Paths of Remembrance</span></p><button type="button" class="sm-close" data-close aria-label="Close menu">×</button></div>
  <nav class="sm-scroll" aria-label="Site">
   <h2>Experiences</h2>
   <div class="sm-exps">${exp('academic','Academic 3D Journey','A required school tour through the project',mode==='academic'&&!reading&&!guiding&&!adv)}${exp('present','Presenter journey','A named running order, notes and timer',guiding)}${exp('adventure','Night of Memories (3D Adventure)','10-chapter story game: Ofrenda, Bridge of Destiny & Rhythm',adv)}${exp('journey','Free roam','Walk both worlds and open any exhibit you like',mode==='journey'&&!reading&&!guiding&&!adv)}${exp('read','Read','Every subject explained, with search',reading)}</div>
   ${host.sound?soundSection(host.sound):''}
   <h2>Subjects</h2>
   <ul class="sm-subjects">${subjectLinks.map(([id,name,place,glyph])=>`<li><button data-subject="${id}"><span class="sm-glyph s-${id}" aria-hidden="true">${glyph}</span><span><b>${name}</b>${id==='english'?' <span class="sm-optional" aria-label="Optional archive">Optional · archive</span>':''}<small>${place}</small></span></button><button class="sm-read" data-read="${id}" aria-label="Read ${name}">Read</button></li>`).join('')}</ul>
   <h2>Presentation Resources</h2>
   <ul class="sm-list"><li><button data-open="guide"><b>Presentation Mode</b><small>Team guide, script, timer and questions</small></button></li><li><button data-open="walkthrough"><b>Group Task Sheet</b><small>Ten steps, checks and honest status</small></button></li><li><button data-open="studio" data-video><b>Cinematic &amp; Video Studio</b><small>Guided 7-shot tour, Shots 01–12 &amp; 16:9 audio recording</small></button></li><li><button data-open="documents"><b>Project Documents</b><small>Downloads, filming script and printable copies</small></button></li><li><button data-open="places"><b>Places &amp; Settings</b><small>Checkpoints, sound, quality, motion</small></button></li></ul>
  </nav>`;
 }
 function syncAriaExpanded(open:boolean){menuButton.setAttribute('aria-expanded',String(open));}
 // Single visible menu trigger; focus returns here when a menu or hub panel closes.
 function visibleMenuTrigger(){return menuButton;}
 /** Keep background #app inert & hidden from assistive tech while either modal overlay is open. */
 function syncBackgroundInert(){
  const modalOpen=!menu.hidden||!panelHost.hidden;
  const appRoot=document.getElementById('app');
  if(!appRoot)return;
  appRoot.toggleAttribute('inert',modalOpen);
  if(modalOpen)appRoot.setAttribute('aria-hidden','true');
  else appRoot.removeAttribute('aria-hidden');
 }
 function openMenu(){render();lastFocused=document.activeElement instanceof HTMLElement?document.activeElement:null;menu.hidden=false;scrim.hidden=false;syncAriaExpanded(true);document.body.classList.add('site-menu-open');syncBackgroundInert();requestAnimationFrame(()=>menu.classList.add('is-open'));menu.querySelector<HTMLElement>('.sm-exp')?.focus({preventScroll:true});}
 let lastFocused:HTMLElement|null=null,panelReturnFocus:HTMLElement|null=null;
 /** Keep keyboard focus inside the menu or full-screen hub panel while open, support arrow-key menu navigation, and restore focus on close. */
 const trap=(ev:KeyboardEvent)=>{
  const activeRoot=!menu.hidden?menu:!panelHost.hidden?panelHost:null;
  if(!activeRoot)return;
  if(ev.key==='Tab'){
   const items=Array.from(activeRoot.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')).filter(el=>!el.hasAttribute('disabled')&&!el.closest('[hidden],[inert]')&&el.getClientRects().length>0);
   if(!items.length)return;
   const first=items[0],last=items[items.length-1];
   if(ev.shiftKey&&(document.activeElement===first||!activeRoot.contains(document.activeElement))){ev.preventDefault();last.focus();}
   else if(!ev.shiftKey&&(document.activeElement===last||!activeRoot.contains(document.activeElement))){ev.preventDefault();first.focus();}
   return;
  }
  if(!menu.hidden&&(ev.key==='ArrowDown'||ev.key==='ArrowUp'||ev.key==='Home'||ev.key==='End')){
   const items=Array.from(menu.querySelectorAll<HTMLElement>('button')).filter(el=>!el.hasAttribute('disabled')&&!el.closest('[hidden]')&&el.getClientRects().length>0);
   if(!items.length)return;
   const idx=items.indexOf(document.activeElement as HTMLElement);
   if(ev.key==='Home'){ev.preventDefault();items[0].focus({preventScroll:true});}
   else if(ev.key==='End'){ev.preventDefault();items[items.length-1].focus({preventScroll:true});}
   else if(ev.key==='ArrowDown'){ev.preventDefault();items[(idx+1+items.length)%items.length].focus({preventScroll:true});}
   else if(ev.key==='ArrowUp'){ev.preventDefault();items[(idx-1+items.length)%items.length].focus({preventScroll:true});}
  }
 };
 document.addEventListener('keydown',trap,true);
 function closeMenu(focus=true){if(menu.hidden)return;menu.classList.remove('is-open');menu.hidden=true;scrim.hidden=true;syncAriaExpanded(false);document.body.classList.remove('site-menu-open');syncBackgroundInert();if(lastFocused&&(!lastFocused.isConnected||!!lastFocused.closest('[hidden],[inert]')||lastFocused.getClientRects().length===0))lastFocused=null;if(focus)(lastFocused??visibleMenuTrigger()).focus({preventScroll:true});}
 menuButton.onclick=()=>menu.hidden?openMenu():closeMenu();
 scrim.onclick=()=>closeMenu();

 function setPaused(value:boolean){if(value===pausedByHub)return;pausedByHub=value;host.pause(value);}
 async function openPanel(view:PanelView){if(panelHost.hidden){const prev=!menu.hidden?lastFocused:(document.activeElement instanceof HTMLElement?document.activeElement:null);panelReturnFocus=prev&&prev.isConnected&&!prev.closest('[hidden],[inert]')&&prev.getClientRects().length>0?prev:visibleMenuTrigger();}closeMenu(false);const ticket=panelRequests.begin();let m:typeof import('./panels');try{m=await loadPanels();}catch{if(panelRequests.isCurrent(ticket))host.announce('This panel could not load. Try opening it again.');return;}if(!panelRequests.isCurrent(ticket))return;panelHost.hidden=false;panelHost.dataset.view=view.view;document.body.classList.add('hub-open');syncBackgroundInert();setPaused(true);m.renderPanel(panelHost,view,api);}
 function closePanel(){panelRequests.cancel();if(panelHost.hidden)return;panels?.disposePanel(panelHost);panelHost.hidden=true;panelHost.replaceChildren();delete panelHost.dataset.view;document.body.classList.remove('hub-open');syncBackgroundInert();setPaused(false);const target=panelReturnFocus&&panelReturnFocus.isConnected&&!panelReturnFocus.closest('[hidden],[inert]')&&panelReturnFocus.getClientRects().length>0?panelReturnFocus:visibleMenuTrigger();panelReturnFocus=null;target.focus({preventScroll:true});}

 async function goToPlace(place:Place){return place.realm==='dead'?host.visitAfterlife(place.id):host.visitStop(place.id);}
 async function visitSubject(id:string){
  const m=await loadPanels(),subject=m.subjectById(id);if(!subject)return;
  const from=host.place(),entry=subjectLinks.find(item=>item[0]===id||(['french','german'].includes(id)&&item[0]==='languages'));
  closeMenu(false);closePanel();
  if(from.id!==subject.stop||from.realm==='dead')returnPlace=from;
  if(entry){await host.inspect(entry[4]);return;}
  void openPanel({view:'exhibit',subject:id});

 }

 const api={close:closePanel,open:openPanel,visitSubject,host,goToPlace,returnPlace:()=>returnPlace,
  backToWorld:async()=>{closePanel();await host.showWorld();}};
 export_api=api;

 menu.addEventListener('click',ev=>{const t=ev.target instanceof Element?ev.target.closest<HTMLElement>('button'):null;if(!t)return;
  if(t.dataset.close!==undefined)closeMenu();
  else if(t.dataset.exp==='read')void openPanel({view:'read'});
  else if(t.dataset.exp==='present')void openPanel({view:'guide'});
  else if(t.dataset.exp==='adventure'){closeMenu(false);closePanel();host.startAdventure?.();}
  else if(t.dataset.exp){closeMenu(false);closePanel();if(t.dataset.exp==='academic')void host.startAcademic();else void host.startFree();}
  else if(t.dataset.subject)void visitSubject(t.dataset.subject);
  else if(t.dataset.read)void openPanel({view:'read',subject:t.dataset.read});
  else if(t.dataset.open==='places'){closeMenu(false);closePanel();host.openPlaces();}
  else if(t.dataset.open==='studio'||t.dataset.video!==undefined){closeMenu(false);closePanel();if(host.startCinematicStudio)host.startCinematicStudio();else host.videoMode?.();}
  else if(t.dataset.open)void openPanel({view:t.dataset.open as 'guide'|'documents'|'walkthrough'});});
 // Sound controls: category volumes follow their sliders live; mute applies on change.
 menu.addEventListener('input',ev=>{const t=ev.target;if(!(t instanceof HTMLInputElement)||!host.sound)return;if(t.dataset.soundVolume!==undefined){host.sound.set({volume:Number(t.value)/100});t.setAttribute('aria-valuetext',`${t.value}%`);const out=t.parentElement?.querySelector('[data-sound-out]');if(out)out.textContent=`${t.value}%`;return;}const channel=t.dataset.audioChannel as 'music'|'effects'|'ambience'|undefined;if(channel&&host.sound.mix){host.sound.mix.set({[channel]:Number(t.value)/100});t.setAttribute('aria-valuetext',`${t.value}%`);const out=t.parentElement?.querySelector(`[data-audio-out="${channel}"]`);if(out)out.textContent=`${t.value}%`;}});
 menu.addEventListener('change',ev=>{const t=ev.target;if(!(t instanceof HTMLInputElement)||!host.sound)return;if(t.dataset.soundMute!==undefined){host.sound.set({muted:t.checked});return;}if(t.dataset.audioMuted!==undefined)host.sound.mix?.set({muted:t.checked});});
 const soundClick=(ev:MouseEvent)=>{const target=ev.target instanceof Element?ev.target.closest('button,a,[role="button"],input[type="checkbox"],input[type="range"],select'):null;if(target)playUiClick();};
 document.addEventListener('click',soundClick,true);
 document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;if(!menu.hidden){ev.stopPropagation();closeMenu();}else if(!panelHost.hidden&&!document.querySelector('dialog[open]')){ev.stopPropagation();closePanel();}},true);

 function syncMode(){document.body.dataset.siteMode=host.mode();if(!menu.hidden)render();}
 syncMode();
 return {syncMode,openPanel,closePanel,closeMenu:()=>closeMenu(false),visitSubject,get panelOpen(){return !panelHost.hidden;}};
}
export type HubApi={close:()=>void;open:(view:PanelView)=>Promise<void>;visitSubject:(id:string)=>Promise<void>;host:Host;goToPlace:(p:Place)=>Promise<boolean>;returnPlace:()=>Place|null;backToWorld:()=>Promise<void>};
let export_api:HubApi|undefined;
export const hubApi=()=>export_api;
