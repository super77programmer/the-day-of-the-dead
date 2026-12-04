import * as T from 'three';
import {ARRIVAL_DURATION,sampleArrival,ARRIVAL_GUIDE_SPOT} from './arrival';
import type {Tour2Caption} from './arrival';
import {tour2Stops,tour2StopById,tour2StopPose} from './stops';
import type {Tour2Stop} from './stops';
import type {Tour2Guide} from './guide';
import type {Tour2FinaleAction,Tour2Hud} from './hud';
import {buildTour2Hud} from './hud';

/**
 * R35 DIRECTOR — sequencing for the cinematic arrival and the objective-driven tour.
 *
 * The director owns no rendering and no world: it produces camera poses during the
 * arrival, tracks proximity to stop poses during the tour, gates advancement behind
 * objectives, and drives the optional HUD + guide. The host keeps full ownership of
 * its camera outside the arrival — during the tour it only feeds the director the
 * live camera position (walk mode or guided playback both work).
 *
 * States: idle → arrival → tour → complete.
 *   idle      nothing applied; `start()` begins the film.
 *   arrival   `update()` applies sampled poses to the camera; skippable.
 *   tour      stops advance when the visitor both arrives (proximity) and completes
 *             the objective (`completeActiveObjective()`).
 *   complete  finale card; the host returns to its own free-roam flow.
 *
 * Timing: `update(now)` takes the host's clock in seconds; the director derives
 * deltas itself, so the runtime's `onFrame(camera)` hook needs no extra plumbing.
 */

export type Tour2Camera={
  position:T.Vector3;
  fov:number;
  lookAt(v:T.Vector3):unknown;
  updateProjectionMatrix():void;
};

export type Tour2DirectorOptions={
  camera:Tour2Camera;
  /** Optional DOM mount for the built-in HUD (created and owned by the director). */
  host?:HTMLElement;
  /** Optional guide handle (see guide.ts). */
  guide?:Tour2Guide;
  /** Optional colliders; only used to refine guide placement. */
  colliders?:{minX:number;maxX:number;minZ:number;maxZ:number;minY?:number;maxY?:number}[];
  /** Observability for the host (analytics, QA dataset attributes). */
  onEvent?:(event:Tour2Event)=>void;
  /** Called when the visitor chooses "Exit the tour" on the thank-you card. */
  onExit?:()=>void;
};

export type Tour2Event=
  |{type:'arrival-start'}
  |{type:'arrival-shot';shot:string}
  |{type:'arrival-end'}
  |{type:'stop-presented';stopId:string;number:number;total:number}
  |{type:'stop-arrive';stopId:string}
  |{type:'objective-complete';stopId:string}
  |{type:'stop-advance';stopId:string}
  |{type:'tour-complete'}
  |{type:'tour-dismiss'}
  |{type:'tour-replay'}
  |{type:'tour-exit'};

export type Tour2State='idle'|'arrival'|'tour'|'complete';

/** Seconds an objective stays on screen with its checkmark before advancing. */
export const OBJECTIVE_DWELL=1.6;

export function createTour2Director(options:Tour2DirectorOptions){
  const {camera,guide,colliders,onEvent,onExit}=options;
  const stops=tour2Stops();
  const hud=options.host?buildTour2Hud(options.host,action=>handleAction(action)):undefined;
  const emit=(event:Tour2Event)=>onEvent?.(event);
  /** Escape skips the film from the keyboard, matching the visible Skip button. */
  const onKey=(event:KeyboardEvent)=>{
    if(event.key!=='Escape'||state!=='arrival'||disposed)return;
    event.preventDefault();
    handleAction('skip');
  };
  const keyTarget=hud&&typeof window!=='undefined'&&typeof window.addEventListener==='function'?window:undefined;
  keyTarget?.addEventListener('keydown',onKey);

  let state:Tour2State='idle';
  let clock=0;          // seconds into the arrival film
  let lastNow=Number.NaN; // host clock, for delta computation
  let stopIndex=0;
  let objectiveDone=false;
  let arrived=false;
  let dwell=0;
  let lastShot='';
  let disposed=false;
  // What the film hands off to: the twelve-stop tour (default) or nothing, so the host can
  // cut to its own first scene without the tour driving the camera.
  let afterFilm:'tour'|'hold'='tour';

  const delta=(now:number)=>{
    if(!Number.isFinite(now))return 1/60;
    if(Number.isNaN(lastNow))return 0; // first frame positions but does not advance
    return Math.max(0,Math.min(.25,now-lastNow));
  };

  const applyArrivalPose=()=>{
    const sample=sampleArrival(clock);
    camera.position.set(sample.position[0],sample.position[1],sample.position[2]);
    camera.lookAt(new T.Vector3(sample.look[0],sample.look[1],sample.look[2]));
    camera.fov=sample.fov;
    camera.updateProjectionMatrix();
    if(hud){
      hud.setHidden(false);
      hud.setShot(sample.caption,sample.captionAlpha);
      hud.setObjectiveState('hidden');
      hud.setGuideLine(null);
      hud.showComplete(false);
      hud.setSkippable(true);
    }
    return sample;
  };

  const placeArrivalGuide=()=>{
    if(!guide)return;
    guide.place(ARRIVAL_GUIDE_SPOT[0],ARRIVAL_GUIDE_SPOT[1],0,4);
    guide.show(true);
  };

  const placeStopGuide=(stop:Tour2Stop)=>{
    if(!guide)return;
    const pose=tour2StopPose(stop);
    if(colliders){
      const heading=Math.atan2(pose.target[0]-pose.position[0],pose.target[2]-pose.position[2]);
      const spot=guide.placeNear([pose.position[0],pose.position[1],pose.position[2]],heading,colliders);
      if(spot){guide.show(true);return;}
    }
    // Authored fallback (verified clear in tests), facing the stop's look point.
    guide.place(stop.guideAt[0],stop.guideAt[1],pose.target[0],pose.target[2]);
    guide.show(true);
  };

  const syncStopHud=()=>{
    if(!hud)return;
    const stop=stops[stopIndex];
    hud.setHidden(false);
    hud.setShot(null,0);
    hud.setStop(stop,stop.number,stops.length);
    hud.setObjectiveState(objectiveDone?'done':arrived?'pending':'hidden');
    hud.setGuideLine(arrived?stop.guideLine:null);
    hud.setDots(stopIndex,stops.length);
    hud.showComplete(false);
    hud.setSkippable(false);
  };

  const enterTour=(index:number)=>{
    state='tour';
    stopIndex=Math.max(0,Math.min(stops.length-1,index));
    objectiveDone=false;
    arrived=false;
    dwell=0;
    placeStopGuide(stops[stopIndex]);
    syncStopHud();
    const stop=stops[stopIndex];
    emit({type:'stop-presented',stopId:stop.id,number:stop.number,total:stops.length});
  };

  const advance=()=>{
    const stop=stops[stopIndex];
    emit({type:'stop-advance',stopId:stop.id});
    if(stop.finish||stopIndex>=stops.length-1){
      state='complete';
      if(hud){
        hud.setShot(null,0);
        hud.setObjectiveState('hidden');
        hud.setGuideLine(null);
        hud.setDots(stops.length-1,stops.length);
        hud.showComplete(true);
        hud.setSkippable(false);
      }
      emit({type:'tour-complete'});
      return;
    }
    enterTour(stopIndex+1);
  };

  /** Return the visitor to free roam: stop driving the camera and hide every overlay. */
  const dismiss=()=>{
    if(disposed)return;
    state='idle';clock=0;lastShot='';stopIndex=0;objectiveDone=false;arrived=false;dwell=0;
    guide?.show(false);
    if(hud){
      hud.setShot(null,0);
      hud.setObjectiveState('hidden');
      hud.setGuideLine(null);
      hud.showComplete(false);
      hud.setSkippable(false);
      hud.setHidden(true);
    }
    emit({type:'tour-dismiss'});
  };

  /** Thank-you card and film skip control. Only the choices the card offers are honoured. */
  function handleAction(action:Tour2FinaleAction){
    if(disposed)return;
    if(action==='skip'){
      if(state==='arrival'){if(afterFilm==='hold')holdAfterFilm();else skipToTour(0);}
      return;
    }
    if(state!=='complete')return;
    if(action==='replay'){
      emit({type:'tour-replay'});
      restartTour();
      startFilm();
    }else if(action==='exit'){
      dismiss();
      emit({type:'tour-exit'});
      onExit?.();
    }else{
      dismiss();
    }
  }

  /** Land the camera on the film's final pose so a skip never leaves a mid-film frame behind. */
  const settleOnHandoff=()=>{
    clock=ARRIVAL_DURATION;
    const sample=sampleArrival(ARRIVAL_DURATION);
    camera.position.set(sample.position[0],sample.position[1],sample.position[2]);
    camera.lookAt(new T.Vector3(sample.look[0],sample.look[1],sample.look[2]));
    camera.fov=sample.fov;
    camera.updateProjectionMatrix();
    hud?.setShot(null,0);
  };

  const skipToTour=(index=0)=>{
    if(disposed)return;
    if(state==='arrival')settleOnHandoff();
    clock=ARRIVAL_DURATION;
    enterTour(index);
    emit({type:'arrival-end'});
  };

  /** End the film without starting the tour: the host takes the camera for its own scene. */
  const holdAfterFilm=()=>{
    if(disposed)return;
    if(state==='arrival')settleOnHandoff();
    state='idle';clock=0;lastShot='';
    guide?.show(false);
    if(hud){
      hud.setShot(null,0);
      hud.setObjectiveState('hidden');
      hud.setGuideLine(null);
      hud.showComplete(false);
      hud.setSkippable(false);
      hud.setHidden(true);
    }
    emit({type:'arrival-end'});
  };

  const startFilm=()=>{
    if(disposed)return;
    state='arrival';clock=0;lastNow=Number.NaN;lastShot='';
    placeArrivalGuide();
    applyArrivalPose();
    emit({type:'arrival-start'});
  };

  const restartTour=()=>{
    state='idle';clock=0;stopIndex=0;objectiveDone=false;arrived=false;dwell=0;
    guide?.show(false);
    hud?.showComplete(false);
    hud?.setHidden(true);
  };

  return {
    get state(){return state;},
    get stopIndex(){return stopIndex;},
    get objectiveDone(){return objectiveDone;},
    get arrived(){return arrived;},
    get currentStop():Tour2Stop|undefined{return state==='tour'?stops[stopIndex]:undefined;},
    get stops(){return stops;},
    /** Guided-route progress the host should feed to `world.setProgress` while touring. */
    tourProgress(){
      if(state==='tour'||state==='complete')return stops[stopIndex].progress;
      return 0;
    },
    /** Seconds left in the arrival film (0 outside the arrival). */
    arrivalRemaining(){
      return state==='arrival'?Math.max(0,ARRIVAL_DURATION-clock):0;
    },
    /** Begin the arrival film from its first frame. `afterFilm:'hold'` leaves the camera to the host. */
    start(options?:{afterFilm?:'tour'|'hold'}){
      afterFilm=options?.afterFilm??'tour';
      startFilm();
    },
    /** Jump straight into the tour (skips or resumes the film). */
    skip(index=0){skipToTour(index);},
    /** Per-frame tick. During the arrival this drives the camera; during the tour it
     *  only observes. `now` is the host's clock in seconds (performance.now()/1000). */
    update(now:number,cameraPosition?:T.Vector3){
      if(disposed)return;
      const dt=delta(now);lastNow=now;
      if(state==='arrival'){
        clock+=dt;
        const sample=applyArrivalPose();
        if(sample.shot!==lastShot){lastShot=sample.shot;emit({type:'arrival-shot',shot:sample.shot});}
        guide?.update(now,camera?.position);
        if(sample.done){
          if(afterFilm==='hold'){holdAfterFilm();return;}
          emit({type:'arrival-end'});
          enterTour(0);
        }
        return;
      }
      if(state==='tour'){
        guide?.update(now,cameraPosition??camera.position);
        if(!arrived&&cameraPosition){
          const stop=stops[stopIndex],pose=tour2StopPose(stop);
          const dx=cameraPosition.x-pose.position[0],dz=cameraPosition.z-pose.position[2];
          if(dx*dx+dz*dz<=stop.radius*stop.radius){
            arrived=true;
            syncStopHud();
            emit({type:'stop-arrive',stopId:stop.id});
          }
        }
        if(objectiveDone&&arrived){
          dwell+=dt;
          if(dwell>=OBJECTIVE_DWELL){objectiveDone=false;advance();}
        }
        return;
      }
    },
    /** Mark the active stop's objective complete (called by the host's interactions). */
    completeActiveObjective(){
      if(state!=='tour'||objectiveDone||!arrived)return false;
      objectiveDone=true;dwell=0;
      const stop=stops[stopIndex];
      hud?.setObjectiveState('done');
      emit({type:'objective-complete',stopId:stop.id});
      return true;
    },
    /** For hosts that advance stops directly (presentation mode). */
    forceAdvance(){if(state==='tour')advance();},
    restart(){
      if(disposed)return;
      restartTour();
    },
    /** Leave the film or tour and hand the camera back to the host (free roam). */
    dismiss,
    hud,
    dispose(){
      disposed=true;
      keyTarget?.removeEventListener('keydown',onKey);
      hud?.dispose();
      guide?.show(false);
    },
  };
}

/** Convenience for hosts that want a stop's bilingual line without the director. */
export function tour2StopLine(id:string):Tour2Caption|undefined{
  return tour2StopById(id)?.guideLine;
}
