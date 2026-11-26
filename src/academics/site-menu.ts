import './hub.css';
/**
 * The site-wide menu: one hamburger in the upper-right corner that reaches the three
 * experiences, the six subjects and the presentation resources. It is small and loads
 * with the page; the Read, exhibit and Team Guide panels load only when first opened.
 */
export type SiteMode='journey'|'academic';
export type Place={realm:'living'|'dead';id:string;name:string};
export type Host={
 mode:()=>SiteMode;
 setMode:(mode:SiteMode)=>void;
 /** Leave any reading view and show the 3D world in its current place. */
 showWorld:()=>Promise<boolean>;
 visitStop:(stop:string)=>Promise<boolean>;
 visitAfterlife:(place:string)=>Promise<boolean>;
 inspect:(study:string)=>void;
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
 ['english','English Language Arts','The open home · Ancient Story Book','❡','story'],
 ['social','Social Studies','When entering the world · Brochure','✦','culture'],
 ['languages','Foreign Language','French & German · Courtyard','«»','production'],
 ['ict','ICT','The Playroom · 3D CD & Box','◧','design'],
 ['science','Biology & Chemistry','The movement pavilion','☠','anatomy'],
];

export function createSiteMenu(host:Host){
 const button=document.createElement('button');
 button.id='site-menu-button';button.type='button';button.className='site-menu-button';
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','site-menu');
 button.innerHTML='<span class="smb-lines" aria-hidden="true"><i></i><i></i><i></i></span><span class="smb-label">Menu</span>';
 const menu=document.createElement('div');
 menu.id='site-menu';menu.className='site-menu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label','Site menu');
 const scrim=document.createElement('div');scrim.className='site-menu-scrim';scrim.hidden=true;
 const panelHost=document.createElement('div');panelHost.id='hub-panel';panelHost.className='hub-panel';panelHost.hidden=true;
 const card=document.createElement('aside');card.id='subject-card';card.className='subject-card';card.hidden=true;card.setAttribute('aria-live','polite');
 document.body.append(scrim,menu,panelHost,card,button);

 let returnPlace:Place|null=null,dismissedStop='',panels:typeof import('./panels')|null=null,pausedByHub=false;
 const loadPanels=async()=>panels??=await import('./panels');

 function render(){
  const mode=host.mode(),reading=!panelHost.hidden&&panelHost.dataset.view==='read',adv=!!host.isAdventureActive?.();
  const exp=(id:string,title:string,note:string,on:boolean)=>`<button class="sm-exp${on?' is-current':''}" data-exp="${id}"${on?' aria-current="page"':''}><b>${title}</b><span>${note}</span></button>`;
  menu.innerHTML=`<div class="sm-head"><p class="sm-brand">Día de Muertos<span>Paths of Remembrance</span></p></div>
  <nav class="sm-scroll" aria-label="Site">
   <h2>Experiences</h2>
   <div class="sm-exps">${exp('journey','3D Journey','The cinematic walk through both worlds',mode==='journey'&&!reading&&!adv)}${exp('academic','Academic 3D Journey','The same world with six subject exhibits',mode==='academic'&&!reading&&!adv)}${exp('adventure','Night of Memories (3D Adventure)','10-chapter story game: Ofrenda, Bridge of Destiny & Rhythm',adv)}${exp('read','Read','Every subject explained, with search',reading)}</div>
   <h2>Subjects</h2>
   <ul class="sm-subjects">${subjectLinks.map(([id,name,place,glyph])=>`<li><button data-subject="${id}"><span class="sm-glyph s-${id}" aria-hidden="true">${glyph}</span><span><b>${name}</b><small>${place}</small></span></button><button class="sm-read" data-read="${id}" aria-label="Read ${name}">Read</button></li>`).join('')}</ul>
   <h2>Presentation Resources</h2>
   <ul class="sm-list"><li><button data-open="guide"><b>Presentation Mode</b><small>Team guide, script, timer and questions</small></button></li><li><button data-open="walkthrough"><b>Group Task Sheet</b><small>Eight steps, checks and honest status</small></button></li><li><button data-open="studio" data-video><b>Cinematic &amp; Video Studio</b><small>Guided 7-shot tour, Shots 01–12 &amp; 16:9 audio recording</small></button></li><li><button data-open="documents"><b>Project Documents</b><small>Downloads, filming script and printable copies</small></button></li><li><button data-open="places"><b>Places &amp; Settings</b><small>Checkpoints, sound, quality, motion</small></button></li></ul>
  </nav>`;
 }
 function openMenu(){render();lastFocused=document.activeElement instanceof HTMLElement?document.activeElement:null;menu.hidden=false;scrim.hidden=false;button.setAttribute('aria-expanded','true');document.body.classList.add('site-menu-open');requestAnimationFrame(()=>menu.classList.add('is-open'));menu.querySelector<HTMLElement>('.sm-exp')?.focus({preventScroll:true});}
 let lastFocused:HTMLElement|null=null;
 /** Keep keyboard focus inside the menu while it is open, and restore it on close. */
 const trap=(ev:KeyboardEvent)=>{if(ev.key!=='Tab'||menu.hidden)return;const items=Array.from(menu.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(el=>!el.hasAttribute('disabled')&&el.offsetParent!==null);if(!items.length)return;const first=items[0],last=items[items.length-1];if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus();}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();}};
 document.addEventListener('keydown',trap,true);
 function closeMenu(focus=true){if(menu.hidden)return;menu.classList.remove('is-open');menu.hidden=true;scrim.hidden=true;button.setAttribute('aria-expanded','false');document.body.classList.remove('site-menu-open');if(lastFocused&&!lastFocused.isConnected)lastFocused=null;if(focus)lastFocused?.focus({preventScroll:true})??button.focus({preventScroll:true});}
 button.onclick=()=>menu.hidden?openMenu():closeMenu();scrim.onclick=()=>closeMenu();

 function setPaused(value:boolean){if(value===pausedByHub)return;pausedByHub=value;host.pause(value);}
 async function openPanel(view:PanelView){closeMenu(false);hideCard();const m=await loadPanels();panelHost.hidden=false;panelHost.dataset.view=view.view;document.body.classList.add('hub-open');setPaused(true);m.renderPanel(panelHost,view,api);}
 function closePanel(){if(panelHost.hidden)return;panels?.disposePanel(panelHost);panelHost.hidden=true;panelHost.replaceChildren();delete panelHost.dataset.view;document.body.classList.remove('hub-open');setPaused(false);button.focus({preventScroll:true});}

 function hideCard(){card.hidden=true;document.body.classList.remove('subject-card-open');}
 function showCard(id:string,arrived:boolean){
  const [,name,place,glyph]=subjectLinks.find(s=>s[0]===id)!;
  card.dataset.subject=id;
  card.innerHTML=`<button class="sc-close" data-card-close aria-label="Dismiss">×</button><p class="sc-kicker"><span class="sm-glyph s-${id}" aria-hidden="true">${glyph}</span>${arrived?'At exhibit':'Exhibit nearby'} · ${place}</p><h2>${name}</h2><div class="sc-actions"><button class="hub-btn is-primary" data-card="inspect3d">Open in 3D</button><button class="hub-btn" data-card="read">Read &amp; PDFs</button>${returnPlace&&arrived?`<button class="hub-btn is-quiet" data-card="return">← Back to ${returnPlace.name}</button>`:''}</div>`;
  card.hidden=false;document.body.classList.add('subject-card-open');
 }
 async function goToPlace(place:Place){return place.realm==='dead'?host.visitAfterlife(place.id):host.visitStop(place.id);}
 async function visitSubject(id:string){
  const m=await loadPanels(),subject=m.subjectById(id);if(!subject)return;
  const from=host.place();closeMenu(false);closePanel();
  if(host.mode()!=='academic')host.setMode('academic');
  const ok=await host.visitStop(subject.stop);
  if(!ok){void openPanel({view:'exhibit',subject:id});host.announce(`3D is not available here, so the ${subject.name} exhibit is shown as a page.`);return;}
  if(from.id!==subject.stop||from.realm==='dead')returnPlace=from;
  dismissedStop='';showCard(id,true);host.announce(`${subject.name} exhibit: ${subject.place}.`);
 }
 card.addEventListener('click',ev=>{const t=ev.target instanceof Element?ev.target.closest<HTMLElement>('button'):null;if(!t)return;const id=card.dataset.subject!;
  if(t.dataset.cardClose!==undefined){dismissedStop=host.place().id;hideCard();}
  else if(t.dataset.card==='inspect3d'){const entry=subjectLinks.find(s=>s[0]===id);hideCard();if(entry)void host.showWorld().then(ok=>{if(ok)host.inspect(entry[4]);});}
  else if(t.dataset.card==='exhibit')void openPanel({view:'exhibit',subject:id});
  else if(t.dataset.card==='read')void openPanel({view:'read',subject:id});
  else if(t.dataset.card==='return'&&returnPlace){const back=returnPlace;returnPlace=null;hideCard();void goToPlace(back);}});

 const api={close:closePanel,open:openPanel,visitSubject,host,goToPlace,returnPlace:()=>returnPlace,
  backToWorld:async()=>{const id=panelHost.dataset.subject;closePanel();await host.showWorld();if(id&&host.mode()==='academic')showCard(id,true);}};
 export_api=api;

 menu.addEventListener('click',ev=>{const t=ev.target instanceof Element?ev.target.closest<HTMLElement>('button'):null;if(!t)return;
  if(t.dataset.close!==undefined)closeMenu();
  else if(t.dataset.exp==='read')void openPanel({view:'read'});
  else if(t.dataset.exp==='adventure'){closeMenu(false);closePanel();hideCard();host.startAdventure?.();}
  else if(t.dataset.exp){const mode=t.dataset.exp as SiteMode;closeMenu(false);closePanel();hideCard();host.setMode(mode);void host.showWorld().then(()=>{host.announce(mode==='academic'?'Academic 3D Journey. Subject exhibits are open along the route.':'3D Journey. Exhibits are put away.');if(mode==='academic')atStop(host.place().id,true);});}
  else if(t.dataset.subject)void visitSubject(t.dataset.subject);
  else if(t.dataset.read)void openPanel({view:'read',subject:t.dataset.read});
  else if(t.dataset.open==='places'){closeMenu(false);closePanel();host.openPlaces();}
  else if(t.dataset.open==='studio'||t.dataset.video!==undefined){closeMenu(false);closePanel();hideCard();if(host.startCinematicStudio)host.startCinematicStudio();else host.videoMode?.();}
  else if(t.dataset.open)void openPanel({view:t.dataset.open as 'guide'|'documents'|'walkthrough'});});
 document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;if(!menu.hidden){ev.stopPropagation();closeMenu();}else if(!panelHost.hidden&&!document.querySelector('dialog[open]')){ev.stopPropagation();closePanel();}},true);

 /** Called by the journey whenever the visitor reaches a stop. Only the Academic journey shows exhibits. */
 function atStop(stop:string,force=false){
  if(host.mode()!=='academic'||!panelHost.hidden){if(host.mode()!=='academic')hideCard();return;}
  const here=stopSubjects[stop];
  if(!here){if(!card.hidden&&card.dataset.subject&&stopSubjects[stop]!==card.dataset.subject)hideCard();return;}
  if(!force&&(dismissedStop===stop||(!card.hidden&&card.dataset.subject===here)))return;
  showCard(here,false);
 }
 function syncMode(){document.body.dataset.siteMode=host.mode();if(host.mode()!=='academic')hideCard();if(!menu.hidden)render();}
 syncMode();
 return {atStop,syncMode,openPanel,closePanel,closeMenu:()=>closeMenu(false),visitSubject,hideCard,get panelOpen(){return !panelHost.hidden;}};
}
const stopSubjects:Record<string,string>={playroom:'math',home:'english',threshold:'social',celebration:'languages',graves:'science'};
export type HubApi={close:()=>void;open:(view:PanelView)=>Promise<void>;visitSubject:(id:string)=>Promise<void>;host:Host;goToPlace:(p:Place)=>Promise<boolean>;returnPlace:()=>Place|null;backToWorld:()=>Promise<void>};
let export_api:HubApi|undefined;
export const hubApi=()=>export_api;
