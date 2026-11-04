import * as T from 'three';
import type {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {createNeighborhood} from './neighborhood';
import {resolveWalk,journeyPose,blockedAt,chapterAt,stops} from './journey.mjs';
import {createLantern} from './lantern';
import {createLettering} from './lettering';
import {createNightSky} from './night-sky';
import {finaleFrame} from './celebration-motion.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {waitForTownTextures} from './town-materials';
import {createTourGuide} from './tour-guide';

export type World=ReturnType<typeof createWorld>;
export function createWorld(host:HTMLElement,onError:(message:string)=>void,onQualityFallback?:(message:string)=>void) {
  const buildStarted=performance.now();
  const streetFogColor=new T.Color('#696271'),finalFogColor=new T.Color('#111c32');
  const scene=new T.Scene();scene.background=new T.Color('#111c32');scene.fog=new T.FogExp2('#696271',.0105);
  const sky=createNightSky(scene);
  const camera=new T.PerspectiveCamera(53,1,.045,950);
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label','A three-dimensional town with a family home, procession, lantern market, family neighborhood, decorated cemetery and memorial garden');renderer.domElement.setAttribute('role','img');host.append(renderer.domElement);
  const freeze=document.createElement('canvas');freeze.className='world-freeze';freeze.hidden=true;freeze.setAttribute('aria-hidden','true');host.append(freeze);
  const hemi=new T.HemisphereLight('#b0bed5','#6c4439',2.6);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffd5a0',2.8);sun.position.set(-18,26,-2);sun.target.position.set(0,0,-28);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-37;sun.shadow.camera.right=37;sun.shadow.camera.top=37;sun.shadow.camera.bottom=-37;sun.shadow.camera.far=90;sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
  const world=createNeighborhood(scene);
  host.dataset.geometryMs=(performance.now()-buildStarted).toFixed(0);
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  const lettering=createLettering(scene);
  const routeCollisions:{progress:number;name:string}[]=[];
  const routeCheckStarted=performance.now();
  const checkPosition=new T.Vector3();for(let i=2150;i<=10000;i++){const pose=journeyPose(i/10000).position;checkPosition.fromArray(pose);world.prepareNavigation(checkPosition);for(const c of world.colliders)if(blockedAt(pose[0],pose[2],[c],.24,pose[1]))routeCollisions.push({progress:i/10000,name:c.name});}
  host.dataset.routeClear=String(routeCollisions.length===0);host.dataset.routeCollisions=JSON.stringify(routeCollisions);
  host.dataset.routeCheckMs=(performance.now()-routeCheckStarted).toFixed(0);
  const guide=createTourGuide(scene,world.p,world.colliders);
  let composer:EffectComposer|undefined,loadingComposer=false;
  async function ensureComposer(){
    if(composer||loadingComposer)return;loadingComposer=true;
    try{
      const [{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass}]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/UnrealBloomPass.js'),import('three/addons/postprocessing/OutputPass.js')]);
      if(disposed)return;composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new T.Vector2(host.clientWidth,host.clientHeight),.25,.4,.94));composer.addPass(new OutputPass());resize();
    }catch{
      if(!disposed){composer?.dispose();composer=undefined;quality='balanced';renderer.setPixelRatio(Math.min(devicePixelRatio,1));resize();onQualityFallback?.('Candle glow could not load. The balanced view is ready; choose Candle glow to try again.');}
    }finally{loadingComposer=false;}
  }
  let progress=0,mode:'guided'|'explore'='guided',motion=true,paused=false,memory=false,disposed=false,visible=true,quality='balanced';
  let yaw=0,pitch=0,last=0,elapsed=0,drag:{id:number;x:number;y:number}|null=null;
  const keys=new Set<string>(),touch={forward:0,turn:0},lookOffset={x:0,y:0};
  const forward=new T.Vector3(),right=new T.Vector3(),direction=new T.Vector3(),target=new T.Vector3(),project=new T.Vector3();
  const mobilePlayroomTarget=new T.Vector3(-21,4.1,-12.35);
  const mobileHomeStops=stops.filter(s=>['workshop','kitchen','preparation'].includes(s.id));
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);composer?.setSize(w,h);};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const applyPose=()=>{
    const pose=journeyPose(progress);camera.position.fromArray(pose.position);
    if(progress<.1 && camera.aspect<.8)camera.position.z+=(.8-camera.aspect)*5;
    target.fromArray(pose.target);camera.fov=pose.fov+(camera.aspect<.8?7:0);
    if(camera.aspect<.8){const framing=T.MathUtils.smoothstep(progress,.627,.638)*(1-T.MathUtils.smoothstep(progress,.642,.651));camera.position.z+=Math.min(1.1,Math.max(0,-8.45-camera.position.z))*framing;target.lerp(mobilePlayroomTarget,framing);camera.fov=T.MathUtils.lerp(camera.fov,92,framing);}
    if(camera.aspect<.8){let framing=0;for(const s of mobileHomeStops)framing=Math.max(framing,T.MathUtils.smoothstep(progress,s.progress-.0025,s.progress-.0006)*(1-T.MathUtils.smoothstep(progress,s.progress+.0006,s.progress+.0025)));camera.position.x+=.6*framing;camera.fov=T.MathUtils.lerp(camera.fov,78,framing);}
    target.x+=lookOffset.x;target.y+=lookOffset.y;camera.lookAt(target);camera.updateProjectionMatrix();
  };
  applyPose();
  let warmed=false;
  const ready=waitForTownTextures().then(()=>renderer.compileAsync(scene,camera)).then(()=>{world.update(elapsed,progress,false,memory,camera.position);updateLettering();renderer.render(scene,camera);warmed=true;host.dataset.readyMs=(performance.now()-buildStarted).toFixed(0);});
  const updateLettering=()=>{const place=chapterAt(progress).id,chapter=lanternFinale&&lantern&&lantern.state.seconds>12?'farewell':place==='threshold'&&progress>.135?'street':place;lettering.update(elapsed,chapter,motion,camera.aspect,camera.position);host.dataset.spatialText=chapter;host.dataset.textLanguage=!motion||lettering.age<=12?'en':lettering.age>=14?'es':'transition';};
  const isTyping=()=>{const el=document.activeElement;return el instanceof HTMLElement && !!el.closest('input,textarea,select,dialog,[contenteditable]');};
  let onExploreInput:(()=>void)|undefined;
  const keydown=(e:KeyboardEvent)=>{if(mode!=='explore'||paused||isTyping())return;if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){onExploreInput?.();e.preventDefault();keys.add(e.key);}};
  const keyup=(e:KeyboardEvent)=>keys.delete(e.key);
  const clearInput=()=>{keys.clear();touch.forward=touch.turn=0;drag=null;};
  const pointerdown=(e:PointerEvent)=>{if(paused||mode!=='explore'||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);};
  const pointermove=(e:PointerEvent)=>{if(!drag||drag.id!==e.pointerId||paused)return;if(e.clientX!==drag.x||e.clientY!==drag.y)onExploreInput?.();yaw-=(e.clientX-drag.x)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.003,-.55,.55);drag.x=e.clientX;drag.y=e.clientY;};
  const pointerup=()=>{drag=null;};
  const lost=(e:Event)=>{e.preventDefault();paused=true;onError('The 3D view paused. Reload to restore it, or continue with the reading view.');};
  const visibility=()=>{visible=!document.hidden;if(!visible)clearInput();lantern?.timeline.paused(!visible||paused||!motion);};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointermove',pointermove);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('pointercancel',pointerup);renderer.domElement.addEventListener('webglcontextlost',lost);
  let onFrame:((camera:T.PerspectiveCamera)=>void)|undefined;
  let lantern:ReturnType<typeof createLantern>|undefined,lanternProgress=0;
  let lanternFinale=false,finaleNotified=false,onFinaleComplete:(()=>void)|undefined;
  const finaleOrigin=new T.Vector3(),finaleLook=new T.Vector3(),followPosition=new T.Vector3();
  let statsTime=0,statsFrames=0;
  function tick(now:number) {
    if(disposed)return;request= requestAnimationFrame(tick);
    const rawDt=(now-last)/1000||0,dt=Math.min(rawDt,.05);last=now;if(!visible||paused||!warmed)return;
    statsTime+=rawDt;statsFrames++;if(statsTime>2){host.dataset.fps=String(Math.round(statsFrames/statsTime));host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);statsTime=statsFrames=0;}
    if(!paused&&motion)elapsed+=dt;
    if(mode==='guided')applyPose();
    else if(!paused) {
      const walk=Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))+touch.forward;
      const strafe=Number(keys.has('d'))-Number(keys.has('a'));
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))+touch.turn)*dt*1.4;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      direction.copy(forward).multiplyScalar(walk).addScaledVector(right,strafe);if(direction.lengthSq()>1)direction.normalize();direction.multiplyScalar(dt*2.35);
      const bounded=resolveWalk([camera.position.x+direction.x,camera.position.y,camera.position.z+direction.z],camera.position.toArray(),world.colliders);camera.position.fromArray(bounded);
      camera.rotation.set(pitch,yaw,0,'YXZ');
    }
    if(lantern && !paused){
      if(Math.abs(progress-lanternProgress)>.015){lantern.dispose();lantern=undefined;}
      else if(lanternFinale){const frame=finaleFrame(lantern.state.seconds);lantern.group.position.set(frame.x,frame.y,frame.z);followPosition.copy(lantern.group.position);followPosition.x+=MEMORIAL.followOffset[0];followPosition.y+=MEMORIAL.followOffset[1];followPosition.z+=MEMORIAL.followOffset[2];camera.position.lerpVectors(finaleOrigin,followPosition,frame.follow);target.copy(lantern.group.position);target.y+=.8;target.lerpVectors(finaleLook,target,lantern.state.attention);camera.lookAt(target);camera.fov=T.MathUtils.lerp(55,52,frame.follow);camera.updateProjectionMatrix();(scene.fog as T.FogExp2).density=T.MathUtils.lerp(.0105,.008,frame.follow);(scene.fog as T.FogExp2).color.lerpColors(streetFogColor,finalFogColor,frame.follow);host.dataset.finale=lantern.state.seconds.toFixed(1);if(lantern.timeline.progress()===1&&!finaleNotified){finaleNotified=true;onFinaleComplete?.();}}
      else {camera.getWorldDirection(direction);target.copy(camera.position).addScaledVector(direction,8);target.lerp(lantern.group.position,lantern.state.attention*.94);camera.lookAt(target);if(lantern.timeline.progress()===1){lantern.dispose();lantern=undefined;}}
    }
    world.update(elapsed,progress,motion&&!paused,memory,camera.position);guide.update(elapsed,motion,chapterAt(progress).id,camera.position);host.dataset.guideVisible=String(guide.visible);sky.update(elapsed,motion,progress);updateLettering();
    if(quality==='high' && composer && host.clientWidth>700)composer.render();else renderer.render(scene,camera);
    onFrame?.(camera);
  }
  let request=requestAnimationFrame(tick);
  return {
    ready,
    hotspots:world.hotspots,
    get camera(){return camera;},
    get isReleasing(){return !!lantern;},
    get textAge(){return lettering.age;},
    setProgress(value:number){progress=T.MathUtils.clamp(value,0,1);},
    setMode(value:'guided'|'explore') {
      clearInput();lantern?.dispose();lantern=undefined;mode=value;host.dataset.mode=value;
      if(value==='explore'){camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);}
      else lookOffset.x=lookOffset.y=0;
    },
    setPaused(value:boolean){
      if(value===paused&&(!value||!freeze.hidden))return;
      paused=value;clearInput();lantern?.timeline.paused(value||!motion);
      if(mode==='guided')applyPose();world.update(elapsed,progress,false,memory,camera.position);updateLettering();renderer.render(scene,camera);
      if(value){freeze.width=renderer.domElement.width;freeze.height=renderer.domElement.height;freeze.getContext('2d')!.drawImage(renderer.domElement,0,0);}
      freeze.hidden=!value;
    },
    setMotion(value:boolean){motion=value;lantern?.timeline.paused(!value||paused);},
    setMemory(value:boolean){memory=value;},
    setHostSpeech(id:string,active:boolean){world.setHostSpeech(id,active);guide.setSpeaking(active);},
    setGuide(value:boolean){guide.setEnabled(value);},
    releaseLantern(name:string){if(!motion)return;lanternFinale=false;lantern?.dispose();lantern=createLantern(scene,world.p,name);lanternProgress=progress;},
    startFinale(name:string,complete:()=>void){clearInput();applyPose();lantern?.dispose();lanternFinale=true;finaleNotified=false;onFinaleComplete=complete;finaleOrigin.copy(camera.position);camera.getWorldDirection(direction);finaleLook.copy(camera.position).addScaledVector(direction,8);lantern=createLantern(scene,world.p,name||'Con amor',true);lanternProgress=progress;if(!motion){lantern.timeline.pause();complete();}},
    skipFinale(){lantern?.timeline.progress(1);if(!finaleNotified){finaleNotified=true;onFinaleComplete?.();}},
    cancelFinale(){lantern?.dispose();lantern=undefined;lanternFinale=false;finaleNotified=false;onFinaleComplete=undefined;(scene.fog as T.FogExp2).density=.0105;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;applyPose();},
    setQuality(value:string){quality=value;renderer.shadowMap.enabled=value!=='low';renderer.setPixelRatio(value==='low'?1:Math.min(devicePixelRatio,value==='high'?1.6:1));resize();if(value==='high')void ensureComposer();},
    setTouch(forward:number,turn:number){if(forward||turn)onExploreInput?.();touch.forward=forward;touch.turn=turn;},
    onExploreInput(callback:()=>void){onExploreInput=callback;},
    look(x:number,y:number){lookOffset.x=x;lookOffset.y=y;},
    onFrame(callback:(camera:T.PerspectiveCamera)=>void){onFrame=callback;},
    project(point:T.Vector3){project.copy(point).project(camera);return {x:(project.x*.5+.5)*host.clientWidth,y:(-.5*project.y+.5)*host.clientHeight,visible:project.z<1&&project.z>0&&Math.abs(project.x)<.93&&Math.abs(project.y)<.87,distance:camera.position.distanceTo(point)};},
    dispose(){
      disposed=true;lantern?.dispose();sky.dispose();cancelAnimationFrame(request);observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clearInput);document.removeEventListener('visibilitychange',visibility);
      renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointermove',pointermove);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('pointercancel',pointerup);renderer.domElement.removeEventListener('webglcontextlost',lost);
      const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh){geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material]){mats.add(mat);Object.values(mat).forEach(v=>{if(v instanceof T.Texture)textures.add(v);});}}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());composer?.dispose();renderer.dispose();renderer.domElement.remove();freeze.remove();
    },
  };
}
