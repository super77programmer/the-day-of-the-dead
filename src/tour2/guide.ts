import * as T from 'three';
import {createEverydayResident} from '../world/everyday-resident';
import {ball,box,cylinder} from '../world/objects';
import {revealFrame} from './choreography.mjs';
import type {Palette} from '../world/materials';

/**
 * R35 GUIDE — Marisol, the town guide who hosts the cinematic arrival and waits at
 * every tour stop.
 *
 * One resident rig (the shared everyday-resident builder), dressed with a paper-teal
 * wrap and a gold sash, carrying a farolito lantern. Her flame uses the shared palette
 * flame material, so wherever she is mounted under a runtime-managed tree the existing
 * emissive handling treats her like every other lantern carrier. No new materials ship
 * with this module beyond per-instance skin variants the resident builder already owns.
 *
 * Placement is data-driven: the arrival spot and every stop spot are authored in
 * arrival.ts / stops.ts and verified clear of world colliders in tests. When the host
 * can supply world colliders, `placeNear` refines placement with the same candidate
 * search the legacy entrance guide uses.
 */

export type Tour2Guide={
  group:T.Group;
  /** The rig's head, for hosts that add their own attention behavior. */
  head:T.Group;
  /** Idle animation + optional head tracking toward the camera. */
  update(time:number,camera?:T.Vector3):void;
  /** Place at a clear authored spot and face a point. */
  place(x:number,z:number,faceX:number,faceZ:number):void;
  /**
   * Refine placement with real colliders (candidate search around `origin`, the stop's
   * camera pose). Returns the chosen spot, or null when nothing clear was found — the
   * caller should then hide the guide rather than place her inside geometry.
   */
  placeNear(origin:[number,number,number],heading:number,colliders:{minX:number;maxX:number;minZ:number;maxZ:number;minY?:number;maxY?:number}[]):[number,number]|null;
  show(value:boolean):void;
  /**
   * Arm the authored reveal: the guide turns into place and settles over a fixed
   * number of seconds instead of being switched on between two frames.
   */
  reveal(time:number):boolean;
  /** Is the reveal playing right now? */
  readonly revealing:boolean;
  readonly visible:boolean;
};

export function createTour2Guide(parent:T.Object3D,p:Palette):Tour2Guide{
  const rig=createEverydayResident(p,p.paperTeal,4);
  rig.group.name='Tour2 town guide';
  parent.add(rig.group);
  // Gold sash over the wrap, matching the gate's folk bands.
  box(rig.torso,p.gold,-.12,1.06,.152,.05,.42,.012);
  // Farolito lantern carried in the left hand: iron cage, glowing pane, flame.
  const lantern=new T.Group();rig.torso.add(lantern);lantern.position.set(.31,.82,.30);
  cylinder(lantern,p.iron,0,.11,0,.009,.36);
  box(lantern,p.iron,0,-.09,0,.15,.19,.14);
  box(lantern,p.window,0,-.09,0,.11,.13,.10);
  ball(lantern,p.flame,0,-.09,0,.05,.08,.05);
  ball(lantern,p.gold,0,.20,0,.027);
  rig.arms[0].rotation.x=-.35;rig.arms[1].rotation.x=-.42;
  rig.elbows.forEach(e=>e.rotation.x=-.5);

  const position=new T.Vector3(),facing=new T.Vector3();
  // The authored pose the reveal starts from and returns to.
  const basePosition=new T.Vector3();
  let baseYaw=0;
  let placed=false;
  let revealStart=NaN,revealing=false;
  function place(x:number,z:number,faceX:number,faceZ:number){
    position.set(x,.02,z);facing.set(faceX,0,faceZ);
    basePosition.copy(position);
    baseYaw=Math.atan2(faceX-x,faceZ-z);
    rig.group.position.copy(basePosition);
    rig.group.rotation.y=baseYaw;
    rig.group.scale.setScalar(1);
    placed=true;
  }
  function show(value:boolean){
    const next=!!value&&placed;
    if(!next){revealing=false;revealStart=NaN;}
    rig.group.visible=next;
  }
  return {
    group:rig.group,
    head:rig.head,
    update(time,camera){
      if(!placed||!rig.group.visible)return;
      if(revealing){
        // The authored reveal: she turns into place and settles. It is timing on the
        // rig's own transform — no new animation asset, and it can never snap.
        const frame=revealFrame(time-revealStart);
        rig.group.position.set(basePosition.x,basePosition.y+frame.rise,basePosition.z);
        rig.group.rotation.y=baseYaw+frame.turn;
        rig.group.scale.setScalar(frame.scale);
        if(frame.progress>=1){
          revealing=false;
          rig.group.position.copy(basePosition);
          rig.group.rotation.y=baseYaw;
          rig.group.scale.setScalar(1);
        }
      }
      // Gentle idle: weight shift, breathing shoulders, small head turns.
      rig.torso.rotation.z=Math.sin(time*1.05)*.028;
      rig.head.rotation.y=Math.sin(time*.7)*.14;
      rig.head.rotation.x=Math.sin(time*.9)*.03;
      if(camera){
        const dx=camera.x-rig.group.position.x,dz=camera.z-rig.group.position.z;
        if(dx*dx+dz*dz<36){
          const yaw=Math.atan2(dx,dz)-rig.group.rotation.y;
          const wrapped=Math.atan2(Math.sin(yaw),Math.cos(yaw));
          rig.head.rotation.y+=T.MathUtils.clamp(wrapped,-.7,.7)*.55;
        }
      }
      rig.arms[1].rotation.x=-.42+Math.sin(time*1.3)*.05;
    },
    place,
    placeNear(origin,heading,colliders){
      const [ox,oy,oz]=origin;
      // Candidate ladder around the stop pose, mirrors the legacy guide's search:
      // nearest first, both sides, always outside the walking line.
      for(const distance of [1.45,1.9,2.4,1.0,2.9,3.4,.65,4.0]){
        for(const side of [1,-1]){
          const a=heading+side*(Math.PI/2),x=ox+Math.sin(a)*distance,z=oz+Math.cos(a)*distance;
          if(blockedCircle(x,z,oy,colliders))continue;
          let visible=true;
          for(let u=.15;u<.95;u+=.1){
            const yy=1.75+(oy-1.75)*u;
            if(blockedCircle(ox+(x-ox)*u,oz+(z-oz)*u,yy,colliders)){visible=false;break;}
          }
          if(!visible)continue;
          place(x,z,ox,oz);
          return [x,z];
        }
      }
      return null;
    },
    show,
    reveal(time:number){
      if(!placed||!rig.group.visible)return false;
      revealStart=Number.isFinite(time)?time:0;
      revealing=true;
      return true;
    },
    get revealing(){return revealing;},
    get visible(){return rig.group.visible;},
  };
}

function blockedCircle(x:number,z:number,eye:number,colliders:{minX:number;maxX:number;minZ:number;maxZ:number;minY?:number;maxY?:number}[]){
  // Same vertical envelope as the runtime's blockedAt: torso band around the eye.
  return colliders.some(c=>(c.minY??-Infinity)<eye+.15&&(c.maxY??Infinity)>eye-1.55&&x>c.minX-.34&&x<c.maxX+.34&&z>c.minZ-.34&&z<c.maxZ+.34);
}
