/**
 * Hidden cinematic path editor (`?cinematic=editor`, or `E` while filming).
 *
 * This is tooling, not content: it records camera waypoints from the live crafted town, previews
 * them as a smooth spline flythrough through the *same* camera hook the built-in film uses, and
 * exports/imports the path as JSON so a path can be shared, edited in a text editor and replayed
 * later. Nothing is filmed and nothing is recorded: no video, no canvas capture, no gameplay.
 *
 * It is entry-flow neutral like the rest of the hidden mode — `src/main.ts` is not touched. The
 * panel is mounted by `src/cinematic-editor.ts`, which `src/cinematic-auto.ts` installs on the
 * hidden page only. The model (`camera/waypoint-path.mjs`) knows nothing about the DOM.
 *
 * Keys (all inert unless the panel is open):
 *   E        open / close the editor
 *   R        record a waypoint from the live crafted pose
 *   P        preview the flythrough (starts from the selected waypoint)
 *   Space    play / pause the preview
 *   [ / ]    select the previous / next waypoint
 *   Delete   remove the selected waypoint
 *   L        toggle looping the preview
 *   Esc      close the panel (and stop the preview)
 */
import './cinematic-mode.css';
import {createWaypointPath,exportPathJSON,importPathJSON,normalisePath,waypointsFromVistas,WAYPOINT_LIMITS,WAYPOINT_PATH_VERSION} from './camera/waypoint-path.mjs';
import type {CinematicFrame,CinematicTimeline,WorldLike} from './cinematic-mode';

/** The runtime's scripted-shot hook, as the hidden mode already types it. */
type CinemaLike=NonNullable<WorldLike['cinema']>;
type ModeLike={
  active?:boolean;
  attached?:boolean;
  world?:WorldLike;
  start?:()=>void;
  stop?:()=>void;
  frame?:(dt:number)=>void;
  usePath?:(next:CinematicTimeline|null)=>CinematicTimeline;
  path?:CinematicTimeline;
};

type WaypointLike={id:string;label:string;position:number[];look:number[];fov:number;hold:number;timeOfDay:string};

export type EditorHost={
  /** The live mode returned by `installCinematicMode`/`createCinematicMode`. */
  mode?:()=>ModeLike|undefined;
  world?:()=>WorldLike|undefined;
  announce?:(text:string)=>void;
};

const LIST_LIMIT=WAYPOINT_LIMITS.maxWaypoints;
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
const round=(value:number,digits=2)=>Number.isFinite(value)?Number(value.toFixed(digits)):0;
const triple=(value:readonly number[])=>`${round(value[0])}, ${round(value[1])}, ${round(value[2])}`;

/** One row of the waypoint list: a button per waypoint, so the list is keyboard-reachable. */
function waypointRow(index:number,waypoint:WaypointLike,selected:number){
  const row=document.createElement('li');
  row.className='cinematic-editor-row'+(index===selected?' is-selected':'');
  row.dataset.index=String(index);
  const button=document.createElement('button');
  button.type='button';
  button.className='cinematic-editor-pick';
  button.dataset.index=String(index);
  button.setAttribute('aria-pressed',index===selected?'true':'false');
  const name=document.createElement('span');
  name.className='cinematic-editor-name';
  name.textContent=`${index+1}. ${waypoint.label}`;
  const meta=document.createElement('span');
  meta.className='cinematic-editor-meta';
  meta.textContent=`${waypoint.timeOfDay} · ${triple(waypoint.position)} · ${round(waypoint.fov,0)}° · hold ${round(waypoint.hold,1)}s`;
  button.append(name,meta);
  row.append(button);
  return row;
}

export function createCameraPathEditor(host:EditorHost={},search:string=typeof location==='undefined'?'':location.search){
  if(typeof document==='undefined')throw new Error('The camera path editor needs a page.');
  let open=false;
  let selected=0;
  // A brand-new path opens on one starter waypoint; the first press of R replaces it rather
  // than leaving a pose behind that nobody chose.
  let pristine=true;
  let previewing=false;
  let loopPreview=/[?&]loop=(1|true)/.test(search);
  let path=createWaypointPath({name:'Camera path',speed:WAYPOINT_LIMITS.speed.default,loop:loopPreview});
  let panel:HTMLElement|null=null;
  let statusEl:HTMLElement|null=null;
  let listEl:HTMLElement|null=null;
  let infoEl:HTMLElement|null=null;
  let jsonEl:HTMLTextAreaElement|null=null;
  let toggleEl:HTMLButtonElement|null=null;

  const mode=()=>host.mode?.();
  const cinema=():CinemaLike|undefined=>host.world?.()?.cinema??mode()?.world?.cinema;
  const announce=(text:string)=>{try{host.announce?.(text);}catch{/* announcements are optional */}};
  const setStatus=(text:string,state:'info'|'good'|'bad'='info')=>{
    if(!statusEl)return;
    statusEl.textContent=text;
    statusEl.dataset.state=state;
  };

  /** The live crafted pose — what the group is actually looking at right now. */
  function livePose(){
    const pose=cinema()?.pose?.();
    if(!pose)return undefined;
    const {position,target,fov}=pose;
    if(!Array.isArray(position)||!Array.isArray(target))return undefined;
    if(![...position,...target].every(value=>Number.isFinite(value)))return undefined;
    return {position:[position[0],position[1],position[2]],look:[target[0],target[1],target[2]],fov:clamp(Number(fov)||WAYPOINT_LIMITS.fov.default,WAYPOINT_LIMITS.fov.min,WAYPOINT_LIMITS.fov.max)};
  }

  /** Fill the list, the summary and the JSON box from the model. */
  function render(){
    if(!listEl||!infoEl||!jsonEl)return;
    const list=listEl;
    list.textContent='';
    path.waypoints.forEach((waypoint:WaypointLike,index:number)=>list.append(waypointRow(index,waypoint,selected)));
    infoEl.textContent=`${path.waypoints.length}/${LIST_LIMIT} waypoints · ${path.duration.toFixed(1)} s at ${round(path.speed,1)} m/s${path.loop?' · looping':''}`;
    jsonEl.value=exportPathJSON(path);
    if(toggleEl)toggleEl.textContent=`Record waypoint (R) · ${path.waypoints.length}`;
  }

  function select(index:number){
    selected=clamp(Math.round(index),0,Math.max(0,path.waypoints.length-1));
    const waypoint=path.waypoints[selected];
    if(!waypoint)return;
    cinema()?.render?.(waypoint.position,waypoint.look,waypoint.fov);
    setStatus(`Waypoint ${selected+1}: ${waypoint.label} · ${waypoint.timeOfDay}`, 'good');
    render();
  }

  /** The panel's own scratch copy, so a stray reload does not lose a recorded session. */
  const storage=():Storage|undefined=>{
    try{return (typeof localStorage!=='undefined'?localStorage:undefined)??window.localStorage;}catch{return undefined;}
  };
  const persist=()=>{try{storage()?.setItem('dotd:camera-path',exportPathJSON(path));}catch{/* private mode, fine */}};
  const restore=()=>{
    try{
      const saved=storage()?.getItem('dotd:camera-path');
      if(!saved)return false;
      path.load(importPathJSON(saved));
      pristine=false;
      return true;
    }catch{return false;}
  };

  function record(){
    const pose=livePose();
    if(!pose){
      setStatus('No live camera yet — start the world first, then record.','bad');
      return undefined;
    }
    if(path.waypoints.length>=LIST_LIMIT){setStatus(`That is the ${LIST_LIMIT}-waypoint limit. Export, then start a new path.`,'bad');return undefined;}
    const recording={
      label:'Waypoint 1',
      position:pose.position,
      look:pose.look,
      fov:pose.fov,
      hold:WAYPOINT_LIMITS.hold.default,
      timeOfDay:(mode()?.path?.peek?.() as CinematicFrame|undefined)?.timeOfDay==='night'?'night':'dusk',
    };
    if(pristine&&path.waypoints.length===1){
      path.load({name:path.name,speed:path.speed,loop:path.loop,waypoints:[recording]});
      pristine=false;
      selected=0;
      setStatus(`Recorded waypoint 1 — ${triple(pose.position)}`,'good');
      announce('Waypoint 1 recorded.');
      render();persist();
      return path.waypoints[0];
    }
    const waypoint=path.add({
      label:`Waypoint ${path.waypoints.length+1}`,
      position:pose.position,
      look:pose.look,
      fov:pose.fov,
      hold:WAYPOINT_LIMITS.hold.default,
      timeOfDay:(mode()?.path?.peek?.() as CinematicFrame|undefined)?.timeOfDay==='night'?'night':'dusk',
    });
    pristine=false;
    selected=path.waypoints.length-1;
    setStatus(`Recorded waypoint ${selected+1} — ${triple(pose.position)}`,'good');
    announce(`Waypoint ${selected+1} recorded.`);
    render();persist();
    return waypoint;
  }

  /** Hand the waypoint path to the hidden mode's own loop, so preview and film are one code path. */
  function preview(){
    if(!path.waypoints.length){setStatus('Record a waypoint first (R).','bad');return false;}
    const current=mode();
    if(!current?.usePath){setStatus('The preview needs the cinematic mode running (?cinematic=1).','bad');return false;}
    path.setLoop(loopPreview);
    current.usePath(path as unknown as CinematicTimeline);
    path.start();
    path.seekWaypoint(selected >0 ? selected-1 : 0);
    previewing=true;
    if(statusEl)statusEl.dataset.previewing='true';
    setStatus(`Previewing ${path.waypoints.length} waypoints · ${path.duration.toFixed(1)} s · Space pauses`,'good');
    return true;
  }

  function stopPreview(){
    previewing=false;
    if(statusEl)delete statusEl.dataset.previewing;
    mode()?.usePath?.(null);
    setStatus('Preview stopped — the built-in film is back.','info');
  }

  /**
   * Pause / resume the preview. The film's clock lives in the model, so pausing is one flag and
   * the mode's own loop keeps handing back the same frame — no second animation loop.
   */
  function togglePause(){
    if(!previewing){preview();return false;}
    const paused=!path.paused;
    path.setPaused(paused);
    setStatus(paused?'Preview paused — Space continues.':'Preview running.','info');
    return paused;
  }

  function handleKey(event:KeyboardEvent){
    const target=event.target as HTMLElement|undefined;
    const typing=!!target&&(target.tagName==='TEXTAREA'||target.tagName==='INPUT'||target.isContentEditable);
    const key=event.key;
    if(key==='Escape'){
      if(open){event.preventDefault();closePanel();}
      return;
    }
    // `E` has to work while the panel is shut. It is only ever installed on the hidden page.
    if(!typing&&(key==='e'||key==='E')){
      event.preventDefault();
      toggle();
      return;
    }
    if(!open||typing)return;
    switch(key){
      case 'r':case 'R':event.preventDefault();record();break;
      case 'p':case 'P':event.preventDefault();if(previewing)stopPreview();else preview();break;
      case ' ':event.preventDefault();togglePause();break;
      case '[':event.preventDefault();select(selected-1);break;
      case ']':event.preventDefault();select(selected+1);break;
      case 'Delete':case 'Backspace':event.preventDefault();removeSelected();break;
      case 'l':case 'L':event.preventDefault();loopPreview=!loopPreview;path.setLoop(loopPreview);setStatus(`Preview ${loopPreview?'loops':'plays once'}.`,'info');render();persist();break;
      default:break;
    }
  }

  function removeSelected(){
    if(path.waypoints.length<=WAYPOINT_LIMITS.minWaypoints){setStatus('A path needs at least one waypoint.','bad');return;}
    const label=path.waypoints[selected]?.label??'waypoint';
    path.remove(selected);
    selected=clamp(selected,0,path.waypoints.length-1);
    setStatus(`Removed ${label}. ${path.waypoints.length} left.`,'info');
    render();persist();
  }

  function mount(){
    if(panel)return panel;
    panel=document.createElement('aside');
    panel.className='cinematic-editor';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label','Camera path editor');
    panel.setAttribute('aria-modal','false');
    panel.innerHTML=`
      <header class="cinematic-editor-head">
        <h2>Camera path</h2>
        <span class="cinematic-editor-hint">E closes · R records</span>
      </header>
      <div class="cinematic-editor-info" role="status"></div>
      <ol class="cinematic-editor-list" aria-label="Waypoints"></ol>
      <div class="cinematic-editor-actions">
        <button type="button" data-action="record" class="is-primary"></button>
        <button type="button" data-action="preview">Preview (P)</button>
        <button type="button" data-action="stop">Stop</button>
      </div>
      <div class="cinematic-editor-actions is-tight">
        <button type="button" data-action="seed">Seed from vistas</button>
        <button type="button" data-action="loop">Loop</button>
        <button type="button" data-action="remove">Remove</button>
        <button type="button" data-action="clear">New</button>
      </div>
      <label class="cinematic-editor-field">Speed
        <input type="range" data-field="speed" min="${WAYPOINT_LIMITS.speed.min}" max="${WAYPOINT_LIMITS.speed.max}" step="0.2" value="${WAYPOINT_LIMITS.speed.default}">
        <output data-field="speed-value"></output>
      </label>
      <section class="cinematic-editor-json">
        <label for="cinematic-editor-json">Path JSON
          <span class="cinematic-editor-hint">export · import · download</span>
        </label>
        <textarea id="cinematic-editor-json" spellcheck="false" rows="9" aria-describedby="cinematic-editor-status"></textarea>
        <div class="cinematic-editor-actions is-tight">
          <button type="button" data-action="copy">Copy</button>
          <button type="button" data-action="download">Download</button>
          <button type="button" data-action="import" class="is-primary">Import</button>
        </div>
      </section>
      <p class="cinematic-editor-status" id="cinematic-editor-status" role="status" aria-live="polite" data-state="info"></p>
      <p class="cinematic-editor-note">Tooling only — nothing here records video or gameplay.</p>
    `;
    listEl=panel.querySelector('.cinematic-editor-list');
    infoEl=panel.querySelector('.cinematic-editor-info');
    jsonEl=panel.querySelector('textarea');
    statusEl=panel.querySelector('.cinematic-editor-status');
    toggleEl=panel.querySelector('[data-action="record"]');
    panel.addEventListener('click',onClick);
    document.body.append(panel);
    return panel;
  }

  function onClick(event:MouseEvent){
    const target=event.target as HTMLElement;
    const pick=target.closest('.cinematic-editor-list [data-index]') as HTMLElement|null;
    if(pick){
      select(Number(pick.dataset.index));
      return;
    }
    const action=(target.closest('[data-action]') as HTMLElement|null)?.dataset.action;
    if(!action)return;
    switch(action){
      case 'record':record();break;
      case 'preview':preview();break;
      case 'stop':stopPreview();break;
      case 'seed':seedFromVistas();break;
      case 'loop':loopPreview=!loopPreview;path.setLoop(loopPreview);render();persist();setStatus(`Preview ${loopPreview?'loops':'plays once'}.`,'info');break;
      case 'remove':removeSelected();break;
      case 'clear':newPath();break;
      case 'copy':copyJSON();break;
      case 'download':downloadJSON();break;
      case 'import':importJSON();break;
      default:break;
    }
  }

  /** Start again from a single waypoint: the live pose if there is one, the gate otherwise. */
  function newPath(){
    const pose=livePose()??{position:[0,2.4,6.2],look:[0,2.35,-.1],fov:WAYPOINT_LIMITS.fov.default};
    path.load({name:'Camera path',speed:path.speed,loop:loopPreview,waypoints:[{label:'Waypoint 1',timeOfDay:'dusk',hold:WAYPOINT_LIMITS.hold.default,...pose}]});
    pristine=true;
    selected=0;
    render();persist();
    setStatus('New path with one waypoint.','info');
  }

  function seedFromVistas(){
    const waypoints=waypointsFromVistas({timeOfDay:'dusk'});
    path.load({name:'Landmark path',waypoints});
    pristine=false;
    selected=0;
    render();persist();
    setStatus(`Seeded ${waypoints.length} landmark waypoints. Record over them, or edit the JSON.`,'good');
    return waypoints;
  }

  async function copyJSON(){
    const text=exportPathJSON(path);
    try{
      await navigator.clipboard.writeText(text);
      setStatus('Path JSON copied to the clipboard.','good');
    }catch{
      jsonEl?.select();
      setStatus('Clipboard blocked — the JSON is selected, copy it by hand.','bad');
    }
    return text;
  }

  function downloadJSON(){
    const text=exportPathJSON(path);
    try{
      const blob=new Blob([text],{type:'application/json'});
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement('a');
      anchor.href=url;
      anchor.download=`camera-path-${path.waypoints.length}wp.json`;
      anchor.rel='noopener';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),4000);
      setStatus('Downloaded the path JSON.','good');
    }catch{
      setStatus('The download was blocked — copy the JSON instead.','bad');
    }
    return text;
  }

  function importJSON(text?:string){
    const source=text??jsonEl?.value??'';
    try{
      const next=importPathJSON(source);
      path.load(next);
      pristine=false;
      selected=0;
      render();persist();
      const fixed=next.problems.length?` (fixed ${next.problems.length} field${next.problems.length>1?'s':''}: ${next.problems.join('; ')})`:'';
      setStatus(`Imported ${next.waypoints.length} waypoints, ${path.duration.toFixed(1)} s${fixed}`,next.problems.length?'info':'good');
      return next;
    }catch(error){
      setStatus(`Import failed: ${(error as Error).message}`,'bad');
      return undefined;
    }
  }

  function setSpeed(value:number){
    path.setSpeed(value);
    const output=panel?.querySelector('[data-field="speed-value"]');
    if(output)output.textContent=`${round(path.speed,1)} m/s`;
    render();persist();
    return path.speed;
  }

  function openPanel(){
    mount();
    restore();
    open=true;
    document.body.classList.add('cinematic-editor-open');
    if(panel)panel.removeAttribute('hidden');
    if(jsonEl)jsonEl.value=exportPathJSON(path);
    render();
    setStatus('Open. Walk the town, then press R to record the pose you are looking at.','info');
    return panel;
  }
  function closePanel(){
    open=false;
    previewing=false;
    document.body.classList.remove('cinematic-editor-open');
    panel?.setAttribute('hidden','');
    return panel;
  }
  function toggle(){return open?closePanel():openPanel();}

  // A slider is a pointer control: listen on the panel so it survives re-renders.
  const onInput=(event:Event)=>{
    const input=event.target as HTMLInputElement;
    if(input?.dataset?.field==='speed')setSpeed(Number(input.value));
  };

  function attach(){
    if(mounted)return;
    mounted=true;
    document.addEventListener('keydown',handleKey,true);
    mount();
    document.addEventListener('input',onInput);
    panel?.setAttribute('hidden','');
    // The panel is discoverable only from the hidden page and only with the editor flag.
    if(editorRequested(search))openPanel();
  }
  let mounted=false;

  function detach(){
    if(!mounted)return;
    mounted=false;
    document.removeEventListener('keydown',handleKey,true);
    document.removeEventListener('input',onInput);
    closePanel();
    panel?.remove();
    panel=null;listEl=null;infoEl=null;jsonEl=null;statusEl=null;toggleEl=null;
  }

  const api={
    /** The flag the hidden page installs it with. */
    enabled:editorRequested(search),
    attach,detach,
    toggle,openPanel,closePanel,
    record,preview,stopPreview,togglePause,newPath,
    remove:removeSelected,select,
    seedFromVistas,import:importJSON,load:(input:unknown)=>path.load(input),
    export:()=>exportPathJSON(path),
    setSpeed,
    get path(){return path;},
    get isOpen(){return open;},
    get previewing(){return previewing;},
    get selected(){return selected;},
    get panel(){return panel;},
  };
  return api;
}

/** `?cinematic=editor` (or `&editor=1`) opens the panel; nothing else in the site does. */
export function editorRequested(search:string=typeof location==='undefined'?'':location.search){
  if(typeof search!=='string'||!search)return false;
  if(/[?&]editor=(0|false|off)\b/.test(search))return false;
  return /[?&]cinematic=editor\b/.test(search)||/[?&]editor=(1|true|on)?(&|$)/.test(search);
}

/** Installs the editor on the hidden page; returns undefined unless the flag asks for it. */
export function installCameraPathEditor(host:EditorHost={},search:string=typeof location==='undefined'?'':location.search){
  if(!editorRequested(search))return undefined;
  const editor=createCameraPathEditor(host,search);
  editor.attach();
  return editor;
}

export {normalisePath,WAYPOINT_PATH_VERSION,WAYPOINT_LIMITS};
