/**
 * Wave 3 · HUD polish layer: a keyboard-shortcuts panel, a gentle first-visit hint, and the
 * keycap / note styling shared with the ⋮ popover and the wayfinder legend.
 *
 * Like the wayfinder, this module only *reads* the state the tour publishes; no entry-flow code
 * in src/main.ts changes. The shortcut list is written against the handlers that actually exist
 * on the world shell — J for the district jump bar, Space for play/pause, ↑ ↓ and Page Up /
 * Page Down to travel between stops, Home / End for first and last, W A S D with Shift while
 * exploring free, drag to look, Esc and Tab for panels — so help and behaviour cannot drift.
 *
 * The hint is shown once per browser and only after the world controls are live (the wayfinder
 * sets `#experience.has-wayfinder`), then remembered in localStorage with storage-error handling.
 */

export type HudPorts={mount:HTMLElement;tray:HTMLElement;row:HTMLElement};
export type HudHandle={dispose:()=>void};

const HINT_KEY='dotd.hud.firstVisitHint.v1';
/** Long enough to be read twice, short enough never to nag. */
const HINT_DISMISS_MS=16000;

type ShortcutRow={keys?:string[];what:string};

const SHORTCUT_GROUPS:[string,ShortcutRow[]][]=[
 ['Tour & travel',[
  {keys:['Space'],what:'Play or pause the guided tour'},
  {keys:['↑','↓','Page Up','Page Down'],what:'Travel to the next or previous stop — hold to keep going, release to stop'},
  {keys:['Home','End'],what:'Jump to the first or the last stop'},
  {keys:['J'],what:'District quick jump'},
  {what:'Any movement key hands you the wheel: the guided tour pauses and the town waits for you'}
 ]],
 ['Walk & look',[
  {keys:['W','A','S','D'],what:'Walk once Explore is on in the dock'},
  {keys:['Shift'],what:'Hurry'},
  {what:'Drag to look around; the wheel and pinch move through the town'}
 ]],
 ['Panels & menus',[
  {keys:['Esc'],what:'Close the open panel or dialog'},
  {keys:['?'],what:'This list of shortcuts'},
  {keys:['Tab'],what:'Move between controls; Enter or Space activates the focused one'}
 ]]
];

/** localStorage can throw in private mode or when the quota is full; the site degrades quietly. */
function readStored(key:string){
 try{return globalThis.localStorage?.getItem(key)??null;}catch{return null;}
}
function writeStored(key:string,value:string){
 try{void globalThis.localStorage?.setItem(key,value);}catch{/* private mode: the hint just shows again */}
}

function prefersReduced(win:Window|null){
 try{
  const mm=win&&typeof win.matchMedia==='function'?win.matchMedia.bind(win):typeof matchMedia==='function'?matchMedia:null;
  return mm?mm('(prefers-reduced-motion: reduce)').matches:false;
 }catch{return false;}
}

const keycap=(doc:Document,label:string)=>{
 const kbd=doc.createElement('kbd');
 kbd.className='hk';kbd.textContent=label;
 return kbd;
};

/**
 * Mount the help panel and the first-visit hint. Returns a dispose handle the dock uses; every
 * lookup is optional so shells without world controls simply get nothing.
 */
export function mountHudPolish(ports:HudPorts):HudHandle{
 const {mount,tray,row:primaryRow}=ports;
 const doc=mount.ownerDocument;
 if(!doc||!tray)return{dispose(){}};
 const win=doc.defaultView as Window|null;
 const byId=<T extends HTMLElement>(id:string)=>doc.getElementById(id) as T|null;

 /* ── 1 · The shortcuts panel (a real dialog: native Esc, native focus containment) ── */
 const dlg=doc.createElement('dialog');
 dlg.id='key-help';
 dlg.setAttribute('aria-labelledby','key-help-title');
 const head=doc.createElement('header');head.className='hk-head';
 const title=doc.createElement('h2');title.id='key-help-title';title.textContent='Keyboard shortcuts';
 const sub=doc.createElement('p');sub.className='hk-sub';
 sub.textContent='In the town, on the avenue of the dead, and everywhere in between.';
 const dismiss=doc.createElement('button');
 dismiss.type='button';dismiss.className='drawer-close hk-close';
 dismiss.setAttribute('aria-label','Close keyboard shortcuts');
 dismiss.innerHTML='<span aria-hidden="true">×</span>';
 head.append(title,dismiss,sub);
 const groups=doc.createElement('div');groups.className='hk-groups';
 for(const [name,rows] of SHORTCUT_GROUPS){
  const section=doc.createElement('section');section.className='hk-group';
  const heading=doc.createElement('h3');heading.textContent=name;
  const dl=doc.createElement('dl');
  for(const row of rows){
   const item=doc.createElement('div');item.className='hk-row';
   const dt=doc.createElement('dt');
   for(const k of row.keys??[])dt.append(keycap(doc,k));
   if(!row.keys)dt.className='hk-note-bullet';
   const dd=doc.createElement('dd');dd.textContent=row.what;
   item.append(dt,dd);
   dl.append(item);
  }
  section.append(heading,dl);
  groups.append(section);
 }
 const foot=doc.createElement('p');foot.className='hk-foot';
 foot.textContent='Every control is reachable with Tab, and reduced motion is honoured.';
 dlg.append(head,groups,foot);
 doc.body.append(dlg);

 const trigger=doc.createElement('button');
 trigger.type='button';trigger.id='hud-keys-toggle';trigger.className='quiet-button';
 trigger.textContent='Keys';
 trigger.title='Keyboard shortcuts (?)';
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.setAttribute('aria-controls','key-help');
 trigger.setAttribute('aria-expanded','false');
 /* The dock hands us its own row, so a rebuilt dock can never leave us writing into a
    stale one - no document-wide id lookup here either. */
 const row=primaryRow??tray;
 row.append(trigger);

 let opener:HTMLElement|null=null;
 const isOpen=()=>dlg.hasAttribute('open');
 const openKeys=()=>{
  if(isOpen())return;
  opener=(doc.activeElement as HTMLElement)??trigger;
  /* jsdom and pre-dialog polyfills may lack showModal(); the attribute path keeps the
     panel usable there, and every browser gets the native modal. */
  let modal=false;
  try{if(typeof dlg.showModal==='function'){dlg.showModal();modal=true;}}catch{modal=false;}
  if(!modal)dlg.setAttribute('open','');
  trigger.setAttribute('aria-expanded','true');
  dismiss.focus({preventScroll:true});
 };
 /* Browsers fire "close" (Esc, backdrop, .close()); restore there. Some engines never
    dispatch it, so closeKeys() also restores inline — the same element either way. */
 const restoreFocus=()=>{
  trigger.setAttribute('aria-expanded','false');
  /* Same rule the site menu uses: only give focus back to something the visitor could
     actually see and use, otherwise land on the Keys button itself. */
  const seen=(el:HTMLElement|null):el is HTMLElement=>!!el&&el!==doc.body&&el.isConnected&&!el.hidden&&el.getClientRects().length>0;
  (seen(opener)?opener:trigger).focus({preventScroll:true});
  opener=null;
 };
 dlg.addEventListener('close',restoreFocus);
 const closeKeys=()=>{
  if(!isOpen())return;
  let closed=false;
  try{if(typeof dlg.close==='function'){dlg.close();closed=true;}}catch{closed=false;}
  if(!closed||dlg.hasAttribute('open'))dlg.removeAttribute('open');
  /* Only after the modal is gone may focus leave it — restoring earlier is ignored. */
  restoreFocus();
 };
 trigger.onclick=()=>{isOpen()?closeKeys():openKeys();};
 dismiss.onclick=()=>closeKeys();
 /* Clicking the dark area around the panel closes it, like the other world dialogs. */
 dlg.addEventListener('click',e=>{if(e.target===dlg)closeKeys();});

 /* ── 2 · A gentle first-visit hint, once per browser ─────────────────────────── */
 const hint=doc.createElement('div');
 hint.id='hud-hint';hint.className='hud-hint';hint.hidden=true;
 const hintText=doc.createElement('p');hintText.className='hud-hint-text';
 const lead=doc.createElement('strong');lead.textContent='New here?';
 const space=keycap(doc,'Space');
 const q=keycap(doc,'?');
 hintText.append(lead,doc.createTextNode(' Press '),space,doc.createTextNode(' and the town will walk you through it. Press '),q,doc.createTextNode(' any time for every shortcut.'));
 const hintClose=doc.createElement('button');
 hintClose.type='button';hintClose.className='hud-hint-close';
 hintClose.textContent='Thanks';
 hint.append(hintText,hintClose);
 tray.prepend(hint);

 let hintTimer=0;
 let cancelPoll=()=>{};
 const retireHint=(remember:boolean)=>{
  if(hintTimer&&win){win.clearTimeout(hintTimer);hintTimer=0;}
  if(hint.hidden)return;
  if(remember)writeStored(HINT_KEY,'seen');
  hint.classList.add('is-leaving');
  const finish=()=>{hint.hidden=true;hint.classList.remove('is-leaving');};
  if(prefersReduced(win)||!win)finish();
  else win.setTimeout(finish,260);
 };
 if(!readStored(HINT_KEY)){
  /* Wait for the world to be live rather than painting over the chooser cross-fade. */
  let poll=0;
  const show=()=>{
   poll=0;
   if(isOpen())return;
   if(mount.classList.contains('has-wayfinder')){
    hint.hidden=false;
    hintTimer=win?win.setTimeout(()=>retireHint(true),HINT_DISMISS_MS):0;
    return;
   }
   poll=win?win.setTimeout(show,600):0;
  };
  poll=win?win.setTimeout(show,600):0;
  cancelPoll=()=>{if(poll&&win)win.clearTimeout(poll);poll=0;};
 }
 hintClose.onclick=()=>retireHint(true);

 /* ── 3 · ? opens and closes the list, everywhere the world shell is usable ────── */
 const shellVisible=()=>{
  if(mount.hidden)return false;
  if(!win||typeof win.getComputedStyle!=='function')return true;
  try{return win.getComputedStyle(mount).display!=='none';}catch{return true;}
 };
 const onKey=(e:KeyboardEvent)=>{
  if(e.key!=='?'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  const target=e.target as HTMLElement|null;
  if(target&&(target.isContentEditable||target.tagName==='INPUT'||target.tagName==='TEXTAREA'||target.tagName==='SELECT'))return;
  if(isOpen()){e.preventDefault();closeKeys();return;}
  if(!shellVisible()||doc.body.classList.contains('hub-open')||doc.body.classList.contains('site-menu-open'))return;
  if(doc.querySelector('dialog[open]'))return;
  e.preventDefault();
  openKeys();
 };
 doc.addEventListener('keydown',onKey,true);

 return {dispose(){
  doc.removeEventListener('keydown',onKey,true);
  if(hintTimer&&win)win.clearTimeout(hintTimer);
  cancelPoll();
  trigger.remove();hint.remove();dlg.remove();
 }};
}
