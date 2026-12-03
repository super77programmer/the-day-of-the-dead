import * as T from 'three';
import {createNeighborhood} from '../world/neighborhood';
import {createPalette} from '../world/materials';
import {createTour2Director} from './director';
import {createTour2Guide} from './guide';

/**
 * R35 PREVIEW — a standalone page that runs the cinematic arrival + guided tour
 * against the real town, without touching the app's entry flow (src/main.ts).
 *
 * This page is the reference wiring for the integrator: world → guide → director →
 * HUD → dev controls. Everything it does maps 1:1 onto the hooks in HOOKS.md.
 */

const stage=document.getElementById('tour2-stage');
const host=document.getElementById('tour2-hud');
const fail=(message:string)=>{
  if(!stage)return;
  stage.replaceChildren();
  const note=document.createElement('div');
  note.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#f6ead2;font:16px system-ui;text-align:center;padding:24px;';
  note.textContent=message;
  stage.appendChild(note);
};

if(!(stage&&host)){
  fail('Preview mount missing: #tour2-stage and #tour2-hud are required.');
}else{
  let renderer:T.WebGLRenderer;
  try{
    renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  }catch{
    fail('WebGL is unavailable in this browser, so the 3D preview cannot run.');
    throw new Error('WebGL unavailable');
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;';
  stage.appendChild(renderer.domElement);

  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(43,window.innerWidth/Math.max(1,window.innerHeight),.08,950);
  camera.position.set(0,2.65,7.9);

  const world=createNeighborhood(scene);
  const p=createPalette();
  const guide=createTour2Guide(scene,p);

  const status=document.getElementById('tour2-status')!;
  const director=createTour2Director({
    camera,
    host,
    guide,
    colliders:world.colliders,
    onEvent:event=>{
      if(event.type==='stop-presented'||event.type==='stop-arrive'){
        status.textContent=`state: ${director.state} · stop: ${director.currentStop?.id??'—'} · objective: ${director.objectiveDone?'done':'pending'}`;
      }else if(event.type==='arrival-end'){
        status.textContent='arrival complete — the guided tour takes over';
      }else if(event.type==='tour-complete'){
        status.textContent='tour complete';
      }
      (window as unknown as {__tour2Event?:unknown}).__tour2Event=event;
    },
  });

  const sync=()=>{
    const aspect=window.innerWidth/Math.max(1,window.innerHeight);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
  };
  window.addEventListener('resize',sync);

  const buttons:[string,()=>void][]=[
    ['tour2-skip',()=>director.skip()],
    ['tour2-objective',()=>director.completeActiveObjective()],
    ['tour2-restart',()=>{director.restart();director.start();}],
    ['tour2-advance',()=>director.forceAdvance()],
  ];
  for(const [id,fn] of buttons){
    const node=document.getElementById(id);
    if(node)node.addEventListener('click',fn);
  }

  const clock=new T.Clock();
  director.start();
  status.textContent='state: arrival · the film is playing';

  renderer.setAnimationLoop(()=>{
    const dt=clock.getElapsedTime();
    // The arrival drives the camera; the tour observes it, exactly like the hooks.
    director.update(dt,camera.position);
    world.update(dt,director.tourProgress(),true,false,camera.position);
    guide.update(dt,camera.position);
    renderer.render(scene,camera);
  });
}
