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
 startAcademic:()=>Promise<void>;
 startFree:()=>Promise<void>;
 /** Leave any reading view and show the 3D world in its current place. */
 showWorld:()=>Promise<boolean>;
 visitStop:(stop:string)=>Promise<boolean>;
 visitAfterlife:(place:string)=>Promise<boolean>;
 inspect:(study:string)=>Promise<void>;
 openPlaces:()=>void;
 openCultureGuide:()=>void;
 pause:(value:boolean)=>void;
 place:()=>Place;
 announce:(text:string)=>void;
};
export type PanelView={view:'read';subject?:string;section?:string}|{view:'exhibit';subject:string}|{view:'guide'}|{view:'documents'};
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
 document.body.append(scrim,menu,panelHost,button);

 let returnPlace:Place|null=null,panels:typeof import('./panels')|null=null,pausedByHub=false;
 const loadPanels=async()=>panels??=await import('./panels');

 function render(){
  const mode=host.mode(),reading=!panelHost.hidden&&panelHost.dataset.view==='read';
  const exp=(id:string,title:string,note:string,on:boolean)=>`<button class="sm-exp${on?' is-current':''}" data-exp="${id}"${on?' aria-current="page"':''}><b>${title}</b><span>${note}</span></button>`;
  menu.innerHTML=`<div class="sm-head"><p class="sm-brand">Día de Muertos<span>Paths of Remembrance</span></p></div>
  <nav class="sm-scroll" aria-label="Site">
   <h2>Experiences</h2>
   <div class="sm-exps">${exp('academic','Academic 3D Journey','A required school tour through the project',mode==='academic'&&!reading)}${exp('present','Presenter journey','A named running order, notes and timer',!panelHost.hidden&&panelHost.dataset.view==='guide')}${exp('journey','Free roam','Walk both worlds and open any exhibit you like',false)}${exp('read','Read','Every subject explained, with search',reading)}</div>
   <h2>Subjects</h2>
   <ul class="sm-subjects">${subjectLinks.map(([id,name,place,glyph])=>`<li><button data-subject="${id}"><span class="sm-glyph s-${id}" aria-hidden="true">${glyph}</span><span><b>${name}</b><small>${place}</small></span></button><button class="sm-read" data-read="${id}" aria-label="Read ${name}">Read</button></li>`).join('')}</ul>
   <h2>Presentation Resources</h2>
   <ul class="sm-list"><li><button data-open="guide"><b>Presentation Mode</b><small>Team guide, script, timer and questions</small></button></li><li><button data-open="documents"><b>Project Documents</b><small>Downloads and printable copies</small></button></li><li><button data-open="places"><b>Places &amp; Settings</b><small>Checkpoints, sound, quality, motion</small></button></li></ul>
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
 async function openPanel(view:PanelView){closeMenu(false);const m=await loadPanels();panelHost.hidden=false;panelHost.dataset.view=view.view;document.body.classList.add('hub-open');setPaused(true);m.renderPanel(panelHost,view,api);}
 function closePanel(){if(panelHost.hidden)return;panels?.disposePanel(panelHost);panelHost.hidden=true;panelHost.replaceChildren();delete panelHost.dataset.view;document.body.classList.remove('hub-open');setPaused(false);button.focus({preventScroll:true});}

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
  else if(t.dataset.exp){closeMenu(false);closePanel();if(t.dataset.exp==='academic')void host.startAcademic();else void host.startFree();}
  else if(t.dataset.subject)void visitSubject(t.dataset.subject);
  else if(t.dataset.read)void openPanel({view:'read',subject:t.dataset.read});
  else if(t.dataset.open==='places'){closeMenu(false);closePanel();host.openPlaces();}
  else if(t.dataset.open)void openPanel({view:t.dataset.open as 'guide'|'documents'});});
 document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;if(!menu.hidden){ev.stopPropagation();closeMenu();}else if(!panelHost.hidden&&!document.querySelector('dialog[open]')){ev.stopPropagation();closePanel();}},true);

 function syncMode(){document.body.dataset.siteMode=host.mode();if(!menu.hidden)render();}
 syncMode();
 return {syncMode,openPanel,closePanel,visitSubject,get panelOpen(){return !panelHost.hidden;}};
}
export type HubApi={close:()=>void;open:(view:PanelView)=>Promise<void>;visitSubject:(id:string)=>Promise<void>;host:Host;goToPlace:(p:Place)=>Promise<boolean>;returnPlace:()=>Place|null;backToWorld:()=>Promise<void>};
let export_api:HubApi|undefined;
export const hubApi=()=>export_api;
