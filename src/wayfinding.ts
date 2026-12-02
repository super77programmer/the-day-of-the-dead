/**
 * Wayfinding layer for the world shell.
 *
 * Everything in this module is a *reader*. main.ts already publishes the state we need on the
 * DOM — `#experience[data-chapter|data-mode|data-touring]`, the district buttons inside
 * `#district-jump-bar`, the `#cp-prev` / `#cp-next` checkpoint stepper, `#chapter-title`,
 * `#place-name` — so the compass, the schematic district map, the arrival card and the keyboard
 * legend stay in sync with the tour without any new wiring in the entry flow.
 *
 * Two mounts, both owned by `#bottom-dock-shell` so they inherit its auto-hide behaviour, its
 * `pointer-events` discipline and its `:focus-visible` ring:
 *   · `#wayfinder-peek` — compass dial, district name and progress rail; visible whenever the
 *     dock is, so orientation never depends on opening anything.
 *   · `#wayfinder-map` — schematic district map, district steppers and keyboard hints; lives in
 *     the expand tray, which the dock already keeps `inert` while collapsed.
 * Plus `#wayfinder-arrival`, a district name card that fades in on arrival — and waits for the
 * `body.checkpoint-transition` cross-fade to settle before it appears.
 */

export type WayfinderPorts={mount:HTMLElement;peek:HTMLElement;tray:HTMLElement;jumpBar:HTMLElement;jumpToggle:HTMLElement};
export type WayfinderHandle={dispose:()=>void};

type MapNode={id:string;label:string};
type Realm='living'|'dead'|'night';

/** Map geometry, in SVG user units (1 unit ≈ 1 CSS pixel at the rendered size). */
const MAP_W=258,MAP_H=96,EDGE=16;
/** Avenue centre line for the surveyed City of the Dead. */
const AVENUE_Y0=64,AVENUE_Y1=32,AVENUE_SIDE=11;
/** How long the arrival card stays up once the world has faded in. */
const ARRIVAL_MS=3000;
/** Two stops inside this window count as one arrival, so the card never flickers. */
const ARRIVAL_DEBOUNCE_MS=400;
const BEARINGS=['N','NE','E','SE','S','SW','W','NW'];

const clamp01=(v:number)=>v<0?0:v>1?1:v;

/** The living town is a walk along the river, so its stops ride one meandering curve. */
function riverPoint(t:number):[number,number]{
 return [EDGE+t*(MAP_W-EDGE*2),MAP_H/2+Math.sin(t*Math.PI*1.72-0.44)*(MAP_H/2-16)];
}
function avenuePoint(t:number):[number,number]{
 return [EDGE+8+t*(MAP_W-EDGE*2-16),AVENUE_Y0-t*(AVENUE_Y0-AVENUE_Y1)];
}
/** Plotted districts sit on alternating sides of the avenue, joined by short side streets. */
function courtPoint(i:number,t:number):[number,number]{
 const [x,y]=avenuePoint(t);
 return [x,y+(i%2?AVENUE_SIDE:-AVENUE_SIDE)];
}

function prefersReduced(win:Window|null){
 try{
  const mm=win&&typeof win.matchMedia==='function'?win.matchMedia.bind(win):typeof matchMedia==='function'?matchMedia:null;
  return mm?mm('(prefers-reduced-motion: reduce)').matches:false;
 }catch{return false;}
}

/**
 * Build the wayfinding UI inside the visit dock. Every lookup is optional, so the module
 * degrades to a no-op on shells that do not carry the world controls (tests, stripped pages).
 */
export function mountWayfinding(ports:WayfinderPorts):WayfinderHandle{
 const {mount,peek,tray,jumpBar,jumpToggle}=ports;
 const doc=mount.ownerDocument;
 if(!doc||!peek||!tray)return{dispose(){}};
 const win=doc.defaultView as Window|null;
 /** Typed lookup: this module only ever reads host controls, never creates them. */
 const byId=<T extends HTMLElement>(id:string)=>doc.getElementById(id) as T|null;
 const svgNew=(tag:string)=>doc.createElementNS('http://www.w3.org/2000/svg',tag);
 const frame=(fn:()=>void)=>{if(win&&typeof win.requestAnimationFrame==='function')win.requestAnimationFrame(fn);else void fn();};

 /* ── 1 · Compact readout for the dock peek: dial, name, progress rail ────────── */
 const dial=doc.createElement('div');
 dial.id='wayfinder-peek';dial.className='wf-peek';
 /* A visual mirror of #cp-label / #chapter-title; arrivals are already announced through
    #announcement, so this stays out of the accessibility tree on purpose. */
 dial.setAttribute('aria-hidden','true');
 const dialInner=doc.createElement('span');dialInner.className='wf-dial';
 const rose=doc.createElement('i');rose.className='wf-rose';rose.textContent='N';
 const needle=doc.createElement('i');needle.className='wf-needle';
 dialInner.append(rose,needle);
 const now=doc.createElement('span');now.className='wf-now';
 const districtOut=doc.createElement('span');districtOut.className='wf-district';
 const rail=doc.createElement('span');rail.className='wf-rail';
 const railFill=doc.createElement('i');railFill.className='wf-rail-fill';
 rail.append(railFill);
 now.append(districtOut,rail);
 const metaOut=doc.createElement('span');metaOut.className='wf-meta';
 dial.append(dialInner,now,metaOut);
 peek.insertBefore(dial,peek.querySelector<HTMLElement>('#dock-expand-toggle')??null);

 /* ── 2 · Map card in the expand tray ────────────────────────────────────────── */
 const card=doc.createElement('div');
 card.id='wayfinder-map';card.className='wf-map';
 card.setAttribute('role','group');
 card.setAttribute('aria-label','District map, district steppers and keyboard shortcuts');
 const map=svgNew('svg');
 map.setAttribute('class','wf-svg');
 map.setAttribute('viewBox',`0 0 ${MAP_W} ${MAP_H}`);
 map.setAttribute('aria-hidden','true');
 map.setAttribute('focusable','false');
 const road=svgNew('path');road.setAttribute('class','wf-road');road.setAttribute('pathLength','1');
 const roadOn=svgNew('path');roadOn.setAttribute('class','wf-road-on');roadOn.setAttribute('pathLength','1');
 const ties=svgNew('path');ties.setAttribute('class','wf-ties');
 const nodesG=svgNew('g');nodesG.setAttribute('class','wf-nodes');
 const you=svgNew('g');you.setAttribute('class','wf-you');
 const youHalo=svgNew('circle');youHalo.setAttribute('r','6.5');youHalo.setAttribute('class','wf-you-halo');
 const youCore=svgNew('circle');youCore.setAttribute('r','2.3');youCore.setAttribute('class','wf-you-core');
 you.append(youHalo,youCore);
 map.append(road,roadOn,ties,nodesG,you);

 const body=doc.createElement('div');body.className='wf-map-body';
 const realmOut=doc.createElement('span');realmOut.className='wf-realm';
 const placeOut=doc.createElement('strong');placeOut.className='wf-place';
 const countOut=doc.createElement('span');countOut.className='wf-count';
 const stepper=doc.createElement('div');stepper.className='wf-stepper';
 const prevBtn=doc.createElement('button');
 prevBtn.type='button';prevBtn.className='wf-move';prevBtn.dataset.wfMove='prev';
 prevBtn.setAttribute('aria-label','Previous district');
 prevBtn.innerHTML='<span aria-hidden="true">‹</span>';
 const nextBtn=doc.createElement('button');
 nextBtn.type='button';nextBtn.className='wf-move';nextBtn.dataset.wfMove='next';
 nextBtn.setAttribute('aria-label','Next district');
 nextBtn.innerHTML='<span aria-hidden="true">›</span>';
 const nextLabel=doc.createElement('span');nextLabel.className='wf-towards';
 stepper.append(prevBtn,nextLabel,nextBtn);
 /* Keyboard hints are read, not hidden: a keyboard user may well be a screen-reader user. */
 const keys=doc.createElement('p');keys.className='wf-keys';
 body.append(realmOut,placeOut,countOut,stepper,keys);
 card.append(map,body);
 tray.prepend(card);

 /* ── 3 · Arrival name card on the world shell ───────────────────────────────── */
 const arrival=doc.createElement('div');
 arrival.id='wayfinder-arrival';arrival.className='wf-arrival';
 arrival.setAttribute('aria-hidden','true');
 const kicker=doc.createElement('span');kicker.className='wf-kicker';
 const arrivalName=doc.createElement('span');arrivalName.className='wf-name';
 const arrivalMeta=doc.createElement('span');arrivalMeta.className='wf-arrival-meta';
 arrival.append(kicker,arrivalName,arrivalMeta);
 mount.append(arrival);

 /* ── state reading ──────────────────────────────────────────────────────────── */
 let nodeCount=0,realmForNodes:Realm='living';
 let lastChapter:string|null=mount.dataset.chapter??null;
 let arrivalTimer=0,signature='boot',lastDistrictKey='',lastArrival=-1e9,pendingArrival=false,arrivalRetry=0;
 let fadeWatcher:MutationObserver|null=null;
 const observers=new Set<MutationObserver>();

 /* Ordered district list + where you are in it, taken straight from the quick-jump bar.
    The bar is main's own list of jumpable districts, so the map can never drift from it. */
 function readState(){
  const bar=jumpBar;
  const buttons=bar?Array.from(bar.querySelectorAll<HTMLButtonElement>('button')):[];
  const nodes:MapNode[]=buttons.map(b=>({
   id:b.dataset.jumpDead||b.dataset.jumpLiving||'',
   label:(b.textContent||'').trim()
  }));
  const current=bar?buttons.indexOf(bar.querySelector<HTMLButtonElement>('[aria-current="step"]')as HTMLButtonElement):-1;
  const chapter=mount.dataset.chapter||'';
  const byId=nodes.findIndex(nd=>nd.id&&nd.id===chapter);
  const districtIdx=current>=0?current:byId;
  const dead=buttons.some(b=>b.hasAttribute('data-jump-dead'));
  const night=mount.dataset.touring==='night';
  const realm:Realm=night?'night':dead?'dead':'living';
  const title=(doc.getElementById('chapter-title')?.textContent||'').trim();
  const place=(doc.getElementById('place-name')?.textContent||'').trim();
  /* #cp-label carries the tour's own "5/24 · Market" tally — the honest measure of how far
     along the whole route you are, including the stops the jump bar does not list. */
  const tally=/^(\d+)\s*\/\s*(\d+)/.exec((doc.getElementById('cp-label')?.textContent||'').trim());
  const route=tally&&tally[2]?clamp01(Number(tally[1])/Number(tally[2])):null;
  return {
   bar,nodes,realm,districtIdx,chapter,route,
   name:title||nodes[districtIdx]?.label||'',
   short:place||nodes[districtIdx]?.label||title,
   realmLabel:night?'Night of Memories':dead?'The City of the Dead':'The Living World',
   busy:mount.getAttribute('aria-busy')==='true',
   ready:!!bar&&nodes.length>1&&!jumpToggle.hidden&&!bar.hidden
  };
 }

 /** A dot for the i-th district; districts are spread evenly along the line. */
 const nodePoint=(i:number,n:number,realm:Realm):[number,number]=>{
  const t=n<2?0.5:i/(n-1);
  return realm==='dead'?courtPoint(i,t):riverPoint(t);
 };
 /** Where "you" sit: the marker glides the route itself, not just the district dots. */
 const markPoint=(t:number,realm:Realm):[number,number]=>realm==='dead'?avenuePoint(t):riverPoint(t);

 /** Rebuild the dots whenever the district list itself changes. */
 function buildNodes(nodes:MapNode[],realm:Realm){
  const n=nodes.length;
  let d='';
  for(let i=0;i<=64;i++){
   const [x,y]=realm==='dead'?avenuePoint(i/64):riverPoint(i/64);
   d+=`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  road.setAttribute('d',d);
  roadOn.setAttribute('d',d);
  let link='';
  if(realm==='dead')nodes.forEach((_,i)=>{
   const t=n<2?0.5:i/(n-1);
   const [ax,ay]=avenuePoint(t),[x,y]=courtPoint(i,t);
   link+=`M${ax.toFixed(1)} ${ay.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  ties.setAttribute('d',link);
  ties.setAttribute('visibility',realm==='dead'?'visible':'hidden');
  nodesG.textContent='';
  nodes.forEach((nd,i)=>{
   const [x,y]=nodePoint(i,n,realm);
   const g=svgNew('g');
   g.setAttribute('class','wf-node');
   g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`);
   g.dataset.wfId=nd.id||String(i);
   const c=svgNew('circle');c.setAttribute('r','2.5');
   g.append(c);
   nodesG.append(g);
  });
  nodeCount=n;realmForNodes=realm;
 }

 /** Bearing from one point of the map to the next, in map space (north is up the card). */
 function bearingTo(from:[number,number],to:[number,number]){
  const dx=to[0]-from[0],dy=to[1]-from[1];
  if(!dx&&!dy)return{deg:0,cardinal:''};
  const deg=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
  return {deg,cardinal:BEARINGS[Math.round(deg/45)%8]};
 }

 /** The card's copy always tracks the stop you are standing in. */
 function writeCard(state:ReturnType<typeof readState>){
  const n=state.nodes.length;
  const inDistrict=state.districtIdx>=0;
  kicker.textContent=!inDistrict||state.districtIdx<=0?'Arriving at':state.districtIdx>=n-1?'Last stop':'Entering';
  arrivalName.textContent=state.name||state.short;
  arrivalMeta.textContent=state.route!==null
   ? `${state.realmLabel} \u00b7 ${Math.round(state.route*100)}% along the route`
   : inDistrict?`${state.realmLabel} \u00b7 district ${state.districtIdx+1} of ${n}`:state.realmLabel;
  arrival.dataset.realm=state.realm;
 }

 function revealArrival(state:ReturnType<typeof readState>){
  const show=()=>{
   arrival.classList.remove('is-in');
   void arrival.offsetWidth; /* one flush, once per arrival, so the entrance replays */
   arrival.classList.add('is-in');
   if(win){
    if(arrivalTimer)win.clearTimeout(arrivalTimer);
    arrivalTimer=win.setTimeout(()=>{arrival.classList.remove('is-in');arrivalTimer=0;},prefersReduced(win)?1800:ARRIVAL_MS);
   }
  };
  writeCard(state);
  show();
 }

 /* A direct jump fades the world out and in; while that runs we wait for it to settle
    instead of stacking a card on top of a half-drawn scene. */
 function armFadeWatcher(){
  if(fadeWatcher)return;
  const watcher=new MutationObserver(()=>{
   if(doc.body.classList.contains('checkpoint-transition'))return;
   fadeWatcher=null;
   watcher.disconnect();
   observers.delete(watcher);
   schedule();
  });
  fadeWatcher=watcher;
  observers.add(watcher);
  watcher.observe(doc.body,{attributes:true,attributeFilter:['class']});
 }

 function paint(){
  if(!mount.isConnected)return;
  const state=readState();
  mount.classList.toggle('has-wayfinder',state.ready);
  card.hidden=!state.ready;
  dial.hidden=!state.ready;
  if(!state.ready)return;
  const {nodes,realm,districtIdx,route}=state;
  const n=nodes.length;
  const inDistrict=districtIdx>=0;
  const lastDistrict=inDistrict&&districtIdx>=n-1;
  /* Progress along the line: the tour's own tally when we have it, district order otherwise. */
  const t=route??clamp01((Math.max(districtIdx,0)+1)/n);
  const nextIdx=lastDistrict?-1:inDistrict?districtIdx+1:nodes.findIndex((_,i)=>n<2?true:i/(n-1)>t+0.001);
  const towards=nextIdx>=0?nodes[nextIdx]:null;
  const [px,py]=markPoint(t,realm);
  const bear=towards?bearingTo([px,py],nodePoint(nextIdx,n,realm)):{deg:0,cardinal:''};

  /* Geometry only needs redoing when the route or the position on it moves. */
  const sig=`${realm}|${nodes.map(x=>x.id||x.label).join(',')}|${Math.round(t*200)}`;
  if(sig!==signature){
   signature=sig;
   if(realm!==realmForNodes||n!==nodeCount)buildNodes(nodes,realm);
   you.setAttribute('transform',`translate(${px.toFixed(1)} ${py.toFixed(1)})`);
   needle.style.setProperty('--wf-turn',`${bear.deg.toFixed(1)}deg`);
   card.style.setProperty('--wf-progress',String(t));
  }
  /* Highlighting and the arrival ping belong to the district change, which is rarer: a
     forced style flush inside a per-frame path is exactly what the tour cannot afford. */
  const districtKey=`${realm}:${districtIdx}>${nextIdx}`;
  if(districtKey!==lastDistrictKey){
   const moved=lastDistrictKey!=='';
   lastDistrictKey=districtKey;
   for(const [i,g] of Array.from(nodesG.querySelectorAll<SVGGElement>('g.wf-node')).entries()){
    g.setAttribute('data-current',String(i===districtIdx));
    g.setAttribute('data-towards',String(i===nextIdx));
   }
   dial.dataset.towards=bear.cardinal;
   if(moved){
    you.classList.remove('is-new');
    void you.getBoundingClientRect().width; /* one flush so the ping can replay */
    you.classList.add('is-new');
   }
  }

  /* Words are cheap, and they also refresh when only a label changed. */
  const locating=state.busy;
  dial.classList.toggle('is-locating',locating);
  districtOut.textContent=locating?'Finding your bearings\u2026':state.short||state.name;
  metaOut.textContent=locating?'\u00b7\u00b7\u00b7':towards?(bear.cardinal?`\u2192 ${bear.cardinal}`:''):'end';
  railFill.style.width=`${(t*100).toFixed(1)}%`;
  realmOut.textContent=state.realmLabel;
  placeOut.textContent=state.name||state.short;
  countOut.textContent=lastDistrict
   ? `Final district \u00b7 ${n} of ${n}`
   : `${inDistrict?`District ${districtIdx+1} of ${n}`:`Between districts \u00b7 ${n} on the map`}${towards?` \u00b7 next ${towards.label}${bear.cardinal?` (${bear.cardinal})`:''}`:''}`;
  nextLabel.textContent=towards?`Next \u00b7 ${towards.label}`:'End of this route';
  nextLabel.title=state.name||'';
  const cpPrev=byId<HTMLButtonElement>('cp-prev'),cpNext=byId<HTMLButtonElement>('cp-next');
  prevBtn.disabled=cpPrev?cpPrev.disabled:!inDistrict||districtIdx<=0;
  nextBtn.disabled=cpNext?cpNext.disabled:!towards;
  prevBtn.title=inDistrict&&districtIdx>0?'Back to one district':'You are at the first district';
  nextBtn.title=towards?`Travel to ${towards.label}`:'You are at the last district';
  /* Three hints inline, the rest lives in the shortcuts panel (hud-polish.ts) so the two
     never disagree and the legend stays readable at 1366. Wording matches #movement-hint. */
  keys.textContent=(realm==='night'
   ? 'Drag to look around \u00b7 Esc to leave this lantern'
   : mount.dataset.mode==='explore'
    ? 'W A S D walk \u00b7 Shift to hurry \u00b7 Esc to close'
    : '\u2191 \u2193 travel \u00b7 Space play or pause \u00b7 J districts')
   +' \u00b7 ? for every shortcut';

  /* Arrival: one name card per new chapter, released when the world can show it. */
  const chapter=state.chapter;
  if(lastChapter!==chapter){
   const firstLook=lastChapter===null;
   lastChapter=chapter;
   if(!firstLook&&state.ready)pendingArrival=true;
  }
  const fading=doc.body.classList.contains('checkpoint-transition');
  if(pendingArrival&&fading)armFadeWatcher();
  if(pendingArrival&&!locating&&!fading&&(state.name||state.short)){
   const now=win?win.performance?.now?.()??Date.now():Date.now();
   const since=now-lastArrival;
   if(since>ARRIVAL_DEBOUNCE_MS){lastArrival=now;pendingArrival=false;revealArrival(state);}
   else{
    /* A stop reached a heartbeat after the last one: keep the words honest now, and
       replay the entrance the moment the debounce window closes. */
    if(arrival.classList.contains('is-in'))writeCard(state);
    if(win){
     if(arrivalRetry)win.clearTimeout(arrivalRetry);
     arrivalRetry=win.setTimeout(()=>{arrivalRetry=0;schedule();},ARRIVAL_DEBOUNCE_MS-since+8);
    }
   }
  }
 }

 /* ── steppers delegate to the checkpoint controls main.ts already owns ──────── */
 const step=(dir:'prev'|'next')=>{
  const primary=byId<HTMLButtonElement>(dir==='prev'?'cp-prev':'cp-next');
  if(primary&&!primary.disabled){primary.click();return;}
  byId<HTMLButtonElement>(dir==='prev'?'previous':'next')?.click();
 };
 const onStep=(e:Event)=>{
  const btn=e.target instanceof Element?e.target.closest<HTMLButtonElement>('[data-wf-move]'):null;
  if(!btn||btn.disabled)return;
  e.preventDefault();
  step(btn.dataset.wfMove==='prev'?'prev':'next');
 };
 card.addEventListener('click',onStep);

 /* ── keep everything current without touching the entry flow ───────────────── */
 let queued=false;
 const schedule=()=>{
  if(queued)return;
  queued=true;
  frame(()=>{queued=false;paint();});
 };
 const watch=(target:Element|null,init:MutationObserverInit)=>{
  if(!target)return;
  const mo=new MutationObserver(schedule);
  mo.observe(target,init);
  observers.add(mo);
 };
 watch(mount,{attributes:true,attributeFilter:['data-chapter','data-mode','data-touring','data-night-place','data-travel-distance','aria-busy']});
 watch(jumpBar,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-current','hidden']});
 watch(jumpToggle,{attributes:true,attributeFilter:['hidden']});
 watch(doc.getElementById('checkpoint-hud'),{attributes:true,attributeFilter:['hidden','disabled'],childList:true,characterData:true,subtree:true});
 watch(doc.getElementById('chapter-title'),{childList:true,characterData:true,subtree:true});
 watch(doc.getElementById('place-name'),{childList:true,characterData:true,subtree:true});
 if(win)win.addEventListener('resize',schedule,{passive:true});

 paint();
 /* The dock is built before the world finishes loading and before the jump bar is populated. */
 const boot=win?win.setTimeout(()=>{signature='';paint();},260):0;

 return {dispose(){
  for(const o of observers)o.disconnect();
  observers.clear();
  fadeWatcher=null;
  card.removeEventListener('click',onStep);
  if(win){
   win.removeEventListener('resize',schedule);
   win.clearTimeout(boot);win.clearTimeout(arrivalRetry);
   if(arrivalTimer)win.clearTimeout(arrivalTimer);
  }
  card.remove();dial.remove();arrival.remove();
  mount.classList.remove('has-wayfinder');
  signature='boot';lastDistrictKey='';lastChapter=null;
 }};
}
