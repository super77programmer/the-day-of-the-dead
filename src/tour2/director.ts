import * as T from 'three';
import {ARRIVAL_DURATION,sampleArrival,ARRIVAL_GUIDE_SPOT} from './arrival';
import type {Tour2Caption} from './arrival';
import {tour2Stops,tour2StopById,tour2StopPose} from './stops';
import type {Tour2Stop} from './stops';
import type {Tour2Guide} from './guide';
import type {Tour2FinaleAction,Tour2Hud} from './hud';
import {buildTour2Hud} from './hud';
import {framingFor} from './choreography.mjs';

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
 *
 * Camera ownership: the director owns the camera during the arrival and nothing
 * else. `cameraOwner` says so out loud, and `drivesRoute` is the opt-in that lets
 * the host hand the guided route to the director — off by default, because a host
 * that is walking the town must not have its route pinned to a stop.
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
  /** On School devices a slow draw must not extend the opening film indefinitely. */
  arriveInWallTime?:boolean;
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

/**
 * The guide's choreography. She is not switched on between two frames: she is
 * placed at the stop, appears once the visitor is close enough to read her as a
 * person waiting by the road, and turns to face them on an authored timing when
 * they arrive.
 */
export const GUIDE_CHOREOGRAPHY={
  /** How close the camera must be before she appears at all (metres). */
  approach:9,
  /** How far the camera must be before she is put away again (metres). */
  leave:4.5,
};

const distance2=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>{
  const dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z;
  return dx*dx+dy*dy+dz*dz;
};

export function createTour2Director(options:Tour2DirectorOptions){
  const {camera,guide,colliders,onEvent,onExit,arriveInWallTime}=options;
  const stops=tour2Stops();
  const hud=options.host?buildTour2Hud(options.host,action=>handleAction(action)):undefined;
  const emit=(event:Tour2Event)=>onEvent?.(event);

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
  /** Whether the host has handed the guided route to the director. */
  let drivesRoute=false;
  /** The stop the guide is standing at, and the stop she is being moved to. */
  let guideStop:Tour2Stop|undefined;
  let guidePending:Tour2Stop|undefined;
  let guideShown=false;
  let guideRevealed=false;

  const delta=(now:number,limit=.25)=>{
    if(!Number.isFinite(now))return 1/60;
    if(Number.isNaN(lastNow))return 0; // first frame positions but does not advance
    return Math.max(0,Math.min(limit,now-lastNow));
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
    guideStop=undefined;guidePending=undefined;guideShown=true;guideRevealed=true;
  };

  /**
   * Put the guide at a stop. She stays hidden: the choreography decides when she
   * appears, so she is never standing in the previous stop's doorway when the
   * tour moves on.
   */
  const placeStopGuide=(stop:Tour2Stop)=>{
    if(!guide)return;
    const pose=tour2StopPose(stop);
    if(colliders){
      const heading=Math.atan2(pose.target[0]-pose.position[0],pose.target[2]-pose.position[2]);
      const spot=guide.placeNear([pose.position[0],pose.position[1],pose.position[2]],heading,colliders);
      if(spot){guide.show(false);return;}
    }
    // Authored fallback (verified clear in tests), facing the stop's look point.
    guide.place(stop.guideAt[0],stop.guideAt[1],pose.target[0],pose.target[2]);
    guide.show(false);
  };

  /**
   * The guide's mid-tour choreography.
   *
   * She is moved to the next stop while the camera is still on the road, she
   * appears once the visitor is close enough to read her, and she turns to face
   * them when they arrive. Nothing about her is ever switched on between two
   * frames.
   */
  const choreographGuide=(now:number,cameraPosition?:T.Vector3)=>{
    if(!guide||!cameraPosition)return;
    if(guidePending){
      const pendingPose=tour2StopPose(guidePending);
      const pendingDistance=Math.sqrt(distance2(cameraPosition,{x:pendingPose.position[0],y:pendingPose.position[1],z:pendingPose.position[2]}));
      if(pendingDistance<=GUIDE_CHOREOGRAPHY.approach){
        // The camera has closed on the next stop: move her there, still hidden.
        placeStopGuide(guidePending);
        guideStop=guidePending;
        guidePending=undefined;
        guideShown=false;
        guideRevealed=false;
        return;
      }
      if(guideShown&&Math.sqrt(distance2(cameraPosition,guide.group.position))>GUIDE_CHOREOGRAPHY.leave){
        // The camera has left the previous stop: put her away off-camera.
        guide.show(false);
        guideShown=false;
      }
      return;
    }
    if(!guideStop)return;
    const pose=tour2StopPose(guideStop);
    const distance=Math.sqrt(distance2(cameraPosition,{x:pose.position[0],y:pose.position[1],z:pose.position[2]}));
    if(!guideShown&&distance<=GUIDE_CHOREOGRAPHY.approach){
      guide.show(true);
      guideShown=true;
    }
    if(guideShown&&distance>GUIDE_CHOREOGRAPHY.leave&&distance>guideStop.radius){
      guide.show(false);
      guideShown=false;
      return;
    }
    if(guideShown&&!guideRevealed&&distance<=guideStop.radius){
      // The visitor has arrived: she turns into place on an authored timing.
      guide.reveal(now);
      guideRevealed=true;
    }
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
    // The guide is moved to the new stop while the camera is still travelling.
    guideStop=undefined;
    guidePending=stops[stopIndex];
    guideShown=false;
    guideRevealed=false;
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

  const skipToTour=(index=0)=>{
    if(disposed)return;
    clock=ARRIVAL_DURATION;
    enterTour(index);
    emit({type:'arrival-end'});
  };

  /** End the film without starting the tour: the host takes the camera for its own scene. */
  const holdAfterFilm=()=>{
    if(disposed)return;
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
    emit({type:'arrival-start'});
  };

  const restartTour=()=>{
    state='idle';clock=0;stopIndex=0;objectiveDone=false;arrived=false;dwell=0;
    guideStop=undefined;guidePending=undefined;guideShown=false;guideRevealed=false;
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
    /**
     * Who owns the camera right now. The director owns it for the arrival film
     * and hands it straight back: during the tour the host's rail is in charge.
     */
    get cameraOwner(){return state==='arrival'?'arrival':'host';},
    /**
     * Whether the host has handed the guided route to the director. Off unless
     * the host asks for it, so a host that walks the town keeps its own route.
     */
    get drivesRoute(){return drivesRoute;},
    /** Let the director drive the host's route progress (opt-in). */
    setDrivesRoute(value:boolean){drivesRoute=!!value;return drivesRoute;},
    /** The framing of the current stop: 'interior' or 'exterior'. */
    get framing(){return framingFor(stops[stopIndex]?.id??'');},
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
    /** A hidden tab is not time spent watching the opening. */
    resetFrameClock(){lastNow=Number.NaN;},
    /** Per-frame tick. During the arrival this drives the camera; during the tour it
     *  only observes. `now` is the host's clock in seconds (performance.now()/1000). */
    update(now:number,cameraPosition?:T.Vector3){
      if(disposed)return;
      // The slow-device setting only changes the clock of the authored film;
      // movement, pauses, objectives and stop dwell still use their old limits.
      const dt=delta(now,arriveInWallTime&&state==='arrival'?Infinity:.25);lastNow=now;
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
        choreographGuide(now,cameraPosition);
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
      hud?.dispose();
      guide?.show(false);
    },
  };
}

/** Convenience for hosts that want a stop's bilingual line without the director. */
export function tour2StopLine(id:string):Tour2Caption|undefined{
  return tour2StopById(id)?.guideLine;
}
