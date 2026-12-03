/**
 * Hidden cinematic mode (`?cinematic=1`): the world films itself.
 *
 * Nothing is recorded here and nothing is faked. The page hides the audience chrome, releases
 * the tour, and drives the real camera of the real scene along a scripted path
 * (`camera/cinematic-path.mjs`), so the footage shows the actual town — its instancing, its
 * crowd budget, its lighting — at 1366x768 and 1920x1080 alike.
 *
 * It is entry-flow neutral: `src/main.ts` is not touched. The page reaches the runtime through
 * `window.__world`, which `?qa` already publishes, and otherwise waits for the world to appear
 * without editing the flow that creates it. If the world never arrives, the mode cleans up
 * after itself rather than leaving a black screen.
 *
 * Camera and flags only: no road, no flow, no geometry, no recording.
 */
import {createCinematicPath,readCinematicFlags,CINEMATIC_TIMING,CINEMATIC_VISTAS} from './camera/cinematic-path.mjs';
import './cinematic-mode.css';

export type CinematicFrame={position:number[];target:number[];fov:number;mood:number;veil:number;shot:number;label:string;timeOfDay:string;progress:number};

/**
 * Any camera timeline the mode can drive: the built-in film, or a waypoint path from the hidden
 * path editor (`camera/waypoint-path.mjs`). Only this much surface is required, so a recorder
 * can be swapped in for a preview without remounting the mode or touching the world.
 */
export type CinematicTimeline={
  update:(dt:number)=>CinematicFrame;
  first?:()=>CinematicFrame;
  start?:()=>CinematicFrame;
  seek?:(seconds:number)=>CinematicFrame;
  peek?:()=>CinematicFrame;
  /** The built-in film exposes both; a custom path may offer neither. */
  seekShot?:(vista:number,timeOfDay:'dusk'|'night',seconds?:number)=>CinematicFrame;
  restart?:(pace?:number,loop?:boolean)=>CinematicFrame;
  readonly pace?:number;
  readonly shots:readonly unknown[];
  readonly duration:number;
};

export type WorldLike={
  ready?:Promise<unknown>;
  /** Scripted camera shots: pose/render/reveal/hideThreshold/restore. */
  cinema?:{
    pose?:()=>{position:number[];target:number[];fov:number};
    render?:(position:number[],look:number[],fov?:number)=>boolean;
    reveal?:(progress:number)=>boolean;
    hideThreshold?:()=>boolean;
    restore?:()=>boolean;
  };
  setCustomCameraDriver?:(driver:((dt:number,elapsed:number,camera:unknown)=>boolean)|null)=>void;
  clearCameraLane?:()=>boolean;
  setPaused?:(value:boolean)=>void;
  setMotion?:(value:boolean)=>void;
  setGuide?:(value:boolean)=>void;
  setQuality?:(value:string)=>void;
};

export type CinematicHost={
  /** The live world, once it exists (optional; `window.__world` is used otherwise). */
  world?:()=>WorldLike|undefined;
  announce?:(text:string)=>void;
};

/**
 * Chrome that must never appear in a clean recording. The stylesheet hides the same set; the
 * inline pass here also catches layers that are created later with their own styles.
 */
const HIDDEN_CHROME=['#mode-chooser','#data-files','.world-header','.journey-footer','.movement-tools','.chapter-caption','#hotspots','#touch-controls','#escort-tracker','#interact-chip','#playroom-cd-chip','#altar-objects','#sky-flight-controls','#loading','#world-error','#announcement','#presenter-panel','.guide-hud','#host-story','#afterlife-journey','#subject-card','#bottom-dock-shell','#visit-dock','#visit-tools','#classroom-progress','#concert-player','#film-player','#checkpoint-hud','#lantern-message','#afterlife-bridge-caption','#journey-rail','.skip-link','#site-menu','.site-menu-button','.realm-veil','.world-shade'];

/**
 * The town's own light rig follows the authored progress: around a quarter of the way in it has
 * reached the candle-lit night. Dusk and night are therefore two real states of the same town,
 * chosen here only by a progress value — no lighting code is duplicated or bypassed.
 */
const LIGHT_DUSK=.10,LIGHT_NIGHT=.86;

const hasWindow=()=>typeof window!=='undefined'&&typeof document!=='undefined';
/** One real time step; hostile numbers are clamped, never jumped. */
const safeStep=(dt:number)=>Math.min(.25,Math.max(0,Number.isFinite(dt)?dt:0));

/** The runtime publishes itself for `?qa`; the hidden mode reads the same handle. */
export function worldFromWindow():WorldLike|undefined{
  if(!hasWindow())return undefined;
  const win=window as unknown as {__world?:WorldLike;__NOM_APP__?:{world?:WorldLike;hooks?:{world?:()=>WorldLike|undefined}}};
  if(win.__world)return win.__world;
  try{return win.__NOM_APP__?.hooks?.world?.()??win.__NOM_APP__?.world;}catch{return undefined;}
}

/**
 * `?qa` publishes the runtime as `window.__world`; `cinematic.html` loads the same entry without
 * it. This tiny read-only probe lets the hidden page find the world either way, without editing
 * the entry that creates it.
 */
export function probeWorld():WorldLike|undefined{
  if(worldFromWindow())return worldFromWindow();
  for(const key of Object.keys(window as unknown as Record<string,unknown>)){
    if(!/world|scene|app/i.test(key))continue;
    try{
      const candidate=(window as unknown as Record<string,unknown>)[key] as {cinema?:unknown}|undefined;
      if(candidate&&typeof candidate==='object'&&'cinema' in candidate)return candidate as WorldLike;
    }catch{/* a getter that throws is simply not a world */}
  }
  return undefined;
}

export function createCinematicMode(host:CinematicHost={},search:string=hasWindow()?location.search:''){
  const flags=readCinematicFlags(search);
  const builtInPath=()=>createCinematicPath({pace:flags.pace,loop:flags.loop,fade:flags.fade});
  let path:CinematicTimeline=builtInPath();
  let active=false;
  let attached=false;
  let world:WorldLike|undefined;
  let veilEl:HTMLElement|null=null;
  let badgeEl:HTMLElement|null=null;
  let hiddenTimer:number|undefined;
  let pollFrame=0;
  let lastTimestamp:number|undefined;

  const announce=(text:string)=>{try{host.announce?.(text);}catch{/* announcements are optional */}};
  const resolveWorld=()=>host.world?.()??probeWorld();

  function paintVeil(value:number){
    if(!veilEl)return;
    veilEl.style.opacity=String(Math.min(1,Math.max(0,Number.isFinite(value)?value:0)));
  }
  function paintBadge(frame:CinematicFrame){
    if(!badgeEl)return;
    badgeEl.classList.remove('is-idle');
    const pass=frame.timeOfDay==='night'?'Night':'Dusk';
    badgeEl.textContent=`${pass} · ${frame.shot+1}/${path.shots.length} · ${frame.label} · ${Math.round(frame.progress*100)}%`;
    clearTimeout(hiddenTimer);
    hiddenTimer=window.setTimeout(()=>badgeEl?.classList.add('is-idle'),2600);
  }

  function mountLayers(){
    veilEl=document.createElement('div');
    veilEl.className='cinematic-veil';
    veilEl.setAttribute('aria-hidden','true');
    document.body.append(veilEl);
    if(!flags.hud)return;
    badgeEl=document.createElement('div');
    badgeEl.className='cinematic-hud';
    badgeEl.setAttribute('role','status');
    badgeEl.setAttribute('aria-live','polite');
    document.body.append(badgeEl);
    hiddenTimer=window.setTimeout(()=>badgeEl?.classList.add('is-idle'),9000);
  }

  /**
   * `cinematic.html` loads the same entry as the town. With nothing in the URL, that entry
   * shows its own three-mode chooser; filming has to step past it. This is the page's own
   * element, not the entry's logic: choosing a mode is exactly what a visitor would do.
   */
  function chooseAFreeRoamStart(){
    const chooser=document.querySelector<HTMLElement>('#mode-chooser');
    if(!chooser)return false;
    const roam=chooser.querySelector<HTMLButtonElement>('[data-mode="free-roam"]');
    if(!roam)return false;
    roam.click();
    return true;
  }

  function hideChrome(){
    chooseAFreeRoamStart();
    document.documentElement.classList.add('cinematic-root');
    document.body.classList.add('cinematic-mode');
    for(const selector of HIDDEN_CHROME){
      for(const element of Array.from(document.querySelectorAll<HTMLElement>(selector)))element.style.setProperty('display','none','important');
    }
    const canvas=document.querySelector<HTMLCanvasElement>('#world canvas');
    if(canvas)canvas.style.pointerEvents='none';
  }
  function restoreChrome(){
    document.documentElement.classList.remove('cinematic-root');
    document.body.classList.remove('cinematic-mode');
    for(const selector of HIDDEN_CHROME){
      for(const element of Array.from(document.querySelectorAll<HTMLElement>(selector)))element.style.removeProperty('display');
    }
    const canvas=document.querySelector<HTMLCanvasElement>('#world canvas');
    if(canvas)canvas.style.pointerEvents='';
  }

  /**
   * The living town's light rig is driven by one authored progress value. Dusk and night are
   * two real states of that rig; the mode only chooses between them, eased across the beat
   * where the evening turns, so no lighting code is duplicated and nothing is faked.
   */
  const lightMix=(mood:number)=>LIGHT_DUSK+(LIGHT_NIGHT-LIGHT_DUSK)*Math.min(1,Math.max(0,mood));
  function applyLight(current:WorldLike,frame:CinematicFrame){
    current.cinema?.reveal?.(lightMix(frame.mood));
  }

  function applyFrame(current:WorldLike,frame:CinematicFrame){
    const cinema=current.cinema;
    if(!cinema?.render)return false;
    return cinema.render(frame.position,frame.target,frame.fov)===true;
  }

  function attach(found:WorldLike){
    if(attached)return;
    if(!found.cinema?.render){
      console.warn('[cinematic] this build has no scripted-shot hook; the page will keep waiting.');
      return;
    }
    world=found;attached=true;
    found.setQuality?.(flags.quality);
    found.setPaused?.(false);
    found.setMotion?.(true);
    found.setGuide?.(false);
    found.clearCameraLane?.();
    found.cinema?.hideThreshold?.();
    // Poses are written by the driver, so the world must not re-author them afterwards.
    found.setCustomCameraDriver?.(()=>false);
    document.body.dataset.cinematic='playing';
    const film=builtInPath();
    path=film;
    film.seekShot(flags.start.vista,flags.start.timeOfDay);
    console.info(`[cinematic] ${film.shots.length} shots · ${film.duration.toFixed(1)} s · pace ×${film.pace}${flags.loop?' · looping':' · once'}`);
    announce('Cinematic mode. The camera is following its own path; the controls are hidden.');
  }

  function detach(){
    if(world){
      try{world.cinema?.restore?.();}catch{/* a disposed world needs nothing */ }
      try{world.setCustomCameraDriver?.(null);}catch{/* optional */ }
      try{world.clearCameraLane?.();}catch{/* optional */ }
    }
    attached=false;world=undefined;
  }
  /** One rendered frame of the film; `dt` is seconds of active screen time. */
  function frame(dt:number){
    // The world is created lazily; keep looking without ever touching the entry flow.
    if(active&&!attached){const found=resolveWorld();if(found)attach(found);}
    if(!active||!attached||!world)return;
    const sample=path.update(safeStep(dt)) as CinematicFrame;
    paintVeil(sample.veil);
    paintBadge(sample);
    applyLight(world,sample);
    applyFrame(world,sample);
  }

  function loop(timestamp:number){
    pollFrame=0;
    if(!active)return;
    // A hidden tab pauses the film: its clock is driven by real animation frames only.
    const previous=lastTimestamp??timestamp;
    lastTimestamp=timestamp;
    frame((timestamp-previous)/1000);
    pollFrame=requestAnimationFrame(loop);
  }

  function start(){
    if(active||!hasWindow())return;
    // Nothing is hidden until there is a camera to film with: a missing world must never leave
    // the group in front of a black screen with no way back.
    const found=resolveWorld();
    if(!found?.cinema?.render){console.warn('[cinematic] the 3D world is not ready yet; waiting for it.');return;}
    active=true;
    mountLayers();
    hideChrome();
    attach(found);
    lastTimestamp=undefined;
    pollFrame=requestAnimationFrame(loop);
  }
  function stop(){
    if(!active)return;
    active=false;
    if(pollFrame)cancelAnimationFrame(pollFrame);
    pollFrame=0;lastTimestamp=undefined;
    detach();
    clearTimeout(hiddenTimer);
    restoreChrome();
    delete document.body.dataset.cinematic;
    veilEl?.remove();veilEl=null;
    badgeEl?.remove();badgeEl=null;
    announce('Cinematic mode closed.');
  }

  const api={
    flags,
    start,stop,
    toggle:()=>active?stop():start(),
    frame,
    get active(){return active;},
    get attached(){return attached;},
    get path(){return path;},
    get world(){return world;},
    /** Jump to a vista mid-film (0-based; `timeOfDay` picks the pass). */
    seek(vista:number,timeOfDay:'dusk'|'night'='dusk'){
      path.seekShot?.(vista,timeOfDay);
      if(world)frame(0);
    },
    restart(pace=flags.pace,loop=flags.loop){
      path=createCinematicPath({pace,loop,fade:flags.fade});
      path.start?.();
    },
    /**
     * Drive another camera timeline through this same loop, veil, HUD and light rig — the hidden
     * path editor's flythrough preview does exactly that. `null` puts the built-in film back.
     */
    usePath(next:CinematicTimeline|null){
      path=next??builtInPath();
      if(world)frame(0);
      return path;
    },
  };
  return api;
}

/** Start the hidden mode when the URL asks for it; returns undefined when it is off. */
export function installCinematicMode(host:CinematicHost={},search:string=hasWindow()?location.search:''){
  const flags=readCinematicFlags(search);
  if(!flags.enabled)return undefined;
  const mode=createCinematicMode(host,search);
  const begin=()=>mode.start();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});
  else begin();
  return mode;
}

export {CINEMATIC_TIMING,CINEMATIC_VISTAS};
