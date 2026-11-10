import * as T from 'three';
import type {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {createNeighborhood} from './neighborhood';
import {resolveWalk,journeyPose,blockedAt,chapterAt,stops} from './journey.mjs';
import {createLantern} from './lantern';
import {createLettering} from './lettering';
import {createNightSky} from './night-sky';
import {nightPlaces} from './night-locations.mjs';
import {interiorViewDistance} from './interior-view.mjs';
import {UNDERWORLD_EYE_Y,UNDERWORLD_Y,underworldBridgePoint,underworldEscortFrame,underworldFinaleFrame,underworldRecipientWalk} from './celebration-motion.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {createWorldOfTheDead} from './world-of-the-dead';
import {waitForTownTextures} from './town-materials';
import {createTourGuide} from './tour-guide';
import {walkingKey} from '../explore-input.mjs';
import {renderProfile,createFrameBudget} from '../render-policy.mjs';
import {createLevelMarkers,type LevelState} from './level-markers';
import {createLearningObjects,type StudyChallenge} from './learning-objects';

export type World=ReturnType<typeof createWorld>;
export function createWorld(host:HTMLElement,onError:(message:string)=>void,onQualityFallback?:(message:string)=>void) {
  const buildStarted=performance.now();
  const streetFogColor=new T.Color('#1f1d36'),finalFogColor=new T.Color('#130f28');
  const scene=new T.Scene();scene.background=new T.Color('#111c32');scene.fog=new T.FogExp2('#1f1d36',.0038);
  const sky=createNightSky(scene);
  const camera=new T.PerspectiveCamera(53,1,.045,950);
  const device=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
  const hints={coarse:matchMedia('(pointer: coarse)').matches,cores:navigator.hardwareConcurrency||8,memory:device.deviceMemory??8,saveData:device.connection?.saveData??false};
  const budget=createFrameBudget();let profile=renderProfile({width:host.clientWidth,height:host.clientHeight,dpr:devicePixelRatio,...hints});
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(profile.ratio);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=profile.shadows;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label','A three-dimensional town with a family home, procession, lantern market, family neighborhood, decorated cemetery and memorial garden');renderer.domElement.setAttribute('role','img');host.append(renderer.domElement);
  const freeze=document.createElement('canvas');freeze.className='world-freeze';freeze.hidden=true;freeze.setAttribute('aria-hidden','true');host.append(freeze);
  const hemi=new T.HemisphereLight('#b4c5ed','#78493b',1.55);scene.add(hemi);
  const sun=new T.DirectionalLight('#dce6ff',2.18);sun.position.set(-18,26,-2);sun.target.position.set(0,0,-28);sun.castShadow=true;sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);sun.shadow.camera.left=-37;sun.shadow.camera.right=37;sun.shadow.camera.top=37;sun.shadow.camera.bottom=-37;sun.shadow.camera.far=90;sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
  const world=createNeighborhood(scene);
  const worldOfTheDead=createWorldOfTheDead(scene,world.p);
  const levels=createLevelMarkers(scene);
  const studyBackdrop=document.createElement('canvas');let studyBackdropTexture:T.CanvasTexture|undefined;const normalBackground=scene.background;
  function clearStudyBackdrop(){camera.layers.set(0);scene.background=normalBackground;studyBackdropTexture?.dispose();studyBackdropTexture=undefined;studyBackdrop.width=studyBackdrop.height=0;}
  let studyReturnPose:{position:T.Vector3;rotation:T.Quaternion;fov:number}|undefined;
  let onActivityAnswer:((choice:number)=>void)|undefined;
  let onStudyRequest:((id:string)=>void)|undefined,onStudyPiece:((piece:number)=>void)|undefined,onStudyAnswer:((id:string,choice:number)=>string)|undefined;
  const studies=createLearningObjects(scene,host,renderer.domElement,{activityAnswer:choice=>onActivityAnswer?.(choice),request:id=>onStudyRequest?.(id),change:()=>{dirty=true;},piece:n=>onStudyPiece?.(n),answer:(id,choice)=>onStudyAnswer?.(id,choice)??'inactive'});
  host.dataset.geometryMs=(performance.now()-buildStarted).toFixed(0);
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  const lettering=createLettering(scene);
  // The exhaustive geometry audit is a developer check, not startup work for every visitor.
  host.dataset.routeClear='not-run';
  if(new URLSearchParams(location.search).has('auditRoute')){
    const routeCollisions:{progress:number;name:string}[]=[],started=performance.now();
    const checkPosition=new T.Vector3();for(let i=2150;i<=10000;i++){const pose=journeyPose(i/10000).position;checkPosition.fromArray(pose);world.prepareNavigation(checkPosition);for(const c of world.colliders)if(blockedAt(pose[0],pose[2],[c],.24,pose[1]))routeCollisions.push({progress:i/10000,name:c.name});}
    host.dataset.routeClear=String(routeCollisions.length===0);host.dataset.routeCollisions=JSON.stringify(routeCollisions);host.dataset.routeCheckMs=(performance.now()-started).toFixed(0);
  }
  const guide=createTourGuide(scene,world.p,world.colliders);
  let composer:EffectComposer|undefined,loadingComposer=false,bloomDisabled=false;
  async function ensureComposer(){
    if(composer||loadingComposer||bloomDisabled||!profile.bloom||host.clientWidth<=700)return;loadingComposer=true;
    try{
      const [{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass}]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/UnrealBloomPass.js'),import('three/addons/postprocessing/OutputPass.js')]);
      if(disposed||!profile.bloom||host.clientWidth<=700)return;
      const msaaSamples=renderer.capabilities.isWebGL2?Math.min(4,renderer.capabilities.maxSamples||4):0;
      const target=renderer.capabilities.isWebGL2?new T.WebGLRenderTarget(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),{type:T.HalfFloatType,samples:msaaSamples}):undefined;
      composer=new EffectComposer(renderer,target);
      composer.addPass(new RenderPass(scene,camera));
      // High threshold (>1.0) blooms only emissive candle flames, halos, and fireworks so walls, sky, and faces stay razor sharp.
      composer.addPass(new UnrealBloomPass(new T.Vector2(host.clientWidth,host.clientHeight),quality==='high'?.18:.14,.24,1.06));
      composer.addPass(new OutputPass());
      resize();
    }catch{
      if(!disposed){composer?.dispose();composer=undefined;bloomDisabled=true;if(quality==='high')quality='balanced';resize();if(quality==='balanced')onQualityFallback?.('Candle glow could not load. The balanced view is ready; choose Candle glow to try again.');}
    }finally{loadingComposer=false;}
  }
  let progress=0,mode:'guided'|'explore'='guided',motion=true,paused=false,memory=false,disposed=false,visible=!document.hidden,quality='auto';
  let yaw=0,pitch=0,last=0,elapsed=0,drag:{id:number;x:number;y:number}|null=null;
  const keys=new Set<string>(),touch={forward:0,turn:0},lookOffset={x:0,y:0};
  const forward=new T.Vector3(),right=new T.Vector3(),direction=new T.Vector3(),target=new T.Vector3(),project=new T.Vector3();
  let dirty=true,lastRendered=0,renderFrames=0,lastFov=NaN,lastAspect=NaN,warmed=false,request=0;
  const renderedPosition=new T.Vector3(NaN,NaN,NaN),renderedRotation=new T.Quaternion();
  const mobilePlayroomTarget=new T.Vector3(-21,4.1,-12.35);
  const mobileHomeStops=stops.filter(s=>['workshop','kitchen','preparation'].includes(s.id));
  const scheduleTick=()=>{if(!disposed&&!paused&&visible&&warmed&&request===0)request=requestAnimationFrame(tick);};
  const cancelTick=()=>{if(request!==0){cancelAnimationFrame(request);request=0;}last=0;};
  const renderFrame=()=>{if(!studies.active&&profile.bloom&&composer&&host.clientWidth>700)composer.render();else renderer.render(scene,camera);};
  const previousOnLoad=T.DefaultLoadingManager.onLoad;
  T.DefaultLoadingManager.onLoad=()=>{previousOnLoad?.();dirty=true;scheduleTick();};
  const resize=()=>{
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);profile=renderProfile({width:w,height:h,dpr:devicePixelRatio,...hints,quality,tier:budget.tier});
    const restoreShadows=!renderer.shadowMap.enabled&&profile.shadows;renderer.shadowMap.enabled=profile.shadows;
    if(sun.shadow.mapSize.x!==profile.shadowSize){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);sun.shadow.needsUpdate=true;}
    if(restoreShadows){sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;}
    camera.aspect=w/h;camera.updateProjectionMatrix();if(studies.active)studies.applyCamera(camera);if(renderer.getPixelRatio()!==profile.ratio)renderer.setPixelRatio(profile.ratio);renderer.setSize(w,h);if(composer){composer.setPixelRatio(profile.ratio);composer.setSize(w,h);}dirty=true;
    host.dataset.renderProfile=quality;host.dataset.pixelRatio=profile.ratio.toFixed(3);host.dataset.frameLimit=String(profile.fps);host.dataset.adaptiveTier=String(budget.tier);
    if((w<=700||!profile.bloom)&&composer){composer.dispose();composer=undefined;}else if(profile.bloom&&!bloomDisabled&&!composer&&!loadingComposer)void ensureComposer();
  };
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
  let lastSpatialText='',lastTextLang='',lastGuideVis='';
  const updateLettering=()=>{const place=chapterAt(progress).id,chapter=underworldExplore||(lanternFinale&&lantern&&lantern.state.seconds>15.5)?'underworld':lanternFinale&&lantern&&lantern.state.seconds>9?'farewell':place==='threshold'&&progress>.135?'street':place;lettering.update(elapsed,chapter,motion,camera.aspect,camera.position);if(lastSpatialText!==chapter){lastSpatialText=chapter;host.dataset.spatialText=chapter;}const lang=!motion||lettering.age<=12?'en':lettering.age>=14?'es':'transition';if(lastTextLang!==lang){lastTextLang=lang;host.dataset.textLanguage=lang;}};
  const ready=waitForTownTextures().then(async()=>{
    const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()||1);
    scene.traverse(o=>{if(o instanceof T.Mesh){for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const val of Object.values(mat)){if(val instanceof T.Texture&&val.anisotropy<maxAniso){val.anisotropy=maxAniso;val.needsUpdate=true;}}}});
    worldOfTheDead.setVisible(true);worldOfTheDead.update(0,false,1,1,0,1);await renderer.compileAsync(scene,camera);worldOfTheDead.setVisible(false);
  }).then(()=>{world.update(elapsed,progress,false,memory,camera.position);updateLettering();renderFrame();warmed=true;host.dataset.readyMs=(performance.now()-buildStarted).toFixed(0);scheduleTick();});
  const isTyping=()=>{const el=document.activeElement;return el instanceof HTMLElement && !!el.closest('input,textarea,select,dialog,#visit-tools,[contenteditable]');};
  let onExploreInput:(()=>void)|undefined;
  let underworldExplore=false;
  const keydown=(e:KeyboardEvent)=>{if(studies.active||(mode!=='explore'&&!underworldExplore)||paused||isTyping()||e.ctrlKey||e.metaKey||e.altKey)return;const key=walkingKey(e.key);if(key){onExploreInput?.();e.preventDefault();keys.add(key);}};
  const keyup=(e:KeyboardEvent)=>{const key=walkingKey(e.key);if(key)keys.delete(key);};
  const clearInput=()=>{keys.clear();touch.forward=touch.turn=0;drag=null;};
  const pointerdown=(e:PointerEvent)=>{if(studies.active||paused||(mode!=='explore'&&!underworldExplore)||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{renderer.domElement.setPointerCapture(e.pointerId);}catch{}};
  const pointermove=(e:PointerEvent)=>{if(!drag||drag.id!==e.pointerId||paused)return;if(e.clientX!==drag.x||e.clientY!==drag.y)onExploreInput?.();yaw-=(e.clientX-drag.x)*.0044;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.0034,-.78,.72);drag.x=e.clientX;drag.y=e.clientY;};
  const pointerup=(e:PointerEvent)=>{if(drag&&e.pointerId===drag.id)drag=null;};
  const exploreWheel=(e:WheelEvent)=>{if(studies.active||paused||(mode!=='explore'&&!underworldExplore))return;e.preventDefault();camera.fov=T.MathUtils.clamp(camera.fov+e.deltaY*.02,36,72);camera.updateProjectionMatrix();dirty=true;scheduleTick();};
  const lost=(e:Event)=>{e.preventDefault();paused=true;cancelTick();onError('The 3D view paused. Reload to restore it, or continue with the reading view.');};
  const visibility=()=>{visible=!document.hidden;if(!visible){cancelTick();clearInput();studies.pauseWalk();}else{dirty=true;scheduleTick();}lantern?.timeline.paused(!visible||paused||!motion);};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointermove',pointermove);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('pointercancel',pointerup);renderer.domElement.addEventListener('lostpointercapture',pointerup);renderer.domElement.addEventListener('wheel',exploreWheel,{passive:false});renderer.domElement.addEventListener('webglcontextlost',lost);
  let onFrame:((camera:T.PerspectiveCamera)=>void)|undefined;
  let lantern:ReturnType<typeof createLantern>|undefined,lanternProgress=0;
  let lanternFinale=false,finaleNotified=false,onFinaleComplete:(()=>void)|undefined;
  let escortProgress=0,escortAnimating=false;
  const finaleOrigin=new T.Vector3(),finaleLook=new T.Vector3(),followPosition=new T.Vector3();
  let statsTime=0,statsFrames=0;
  function tick(now:number) {
    request=0;if(disposed||paused||!visible)return;scheduleTick();
    const rawDt=last?(now-last)/1000:0,dt=Math.min(rawDt,.05);last=now;if(!warmed)return;
    if(motion)elapsed+=dt;
    if(studies.active)studies.applyCamera(camera);
    else if(underworldExplore){
      if(escortAnimating&&motion){
        escortProgress=Math.min(1,escortProgress+dt/24);
        if(escortProgress>=1)escortAnimating=false;
      }
      const walk=Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))+touch.forward;
      const strafe=Number(keys.has('d'))-Number(keys.has('a'));
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))+touch.turn)*dt*1.85;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      direction.copy(forward).multiplyScalar(walk).addScaledVector(right,strafe);
      if(direction.lengthSq()>0){
        if(direction.lengthSq()>1)direction.normalize();direction.multiplyScalar(dt*3.6);
        const tb=worldOfTheDead.terraceBounds,pb=worldOfTheDead.plazaBounds,plazaRadius=pb.radius-.55;
        let nx=camera.position.x+direction.x,nz=camera.position.z+direction.z;
        const pushOutAABB=(minX:number,maxX:number,minZ:number,maxZ:number)=>{
          if(nx>minX&&nx<maxX&&nz>minZ&&nz<maxZ){
            const dxMin=nx-minX,dxMax=maxX-nx,dzMin=nz-minZ,dzMax=maxZ-nz;
            const m=Math.min(dxMin,dxMax,dzMin,dzMax);
            if(m===dxMin)nx=minX;else if(m===dxMax)nx=maxX;else if(m===dzMin)nz=minZ;else nz=maxZ;
          }
        };
        // Solid obstacles inside the World of the Dead (moving recipient, terrace altar, customs booths, concert stage, wing pedestals).
        const rep=worldOfTheDead.recipientWorldPosition();
        const repDist=Math.hypot(nx-rep[0],nz-rep[2]);
        if(repDist<.85){const s=.85/(repDist||.001);nx=rep[0]+(nx-rep[0])*s;nz=rep[2]+(nz-rep[2])*s;}
        pushOutAABB(60.97,64.23,-146.55,-144.65);
        pushOutAABB(53.0,55.95,-155.1,-152.5);
        pushOutAABB(60.05,63.0,-155.1,-152.5);
        pushOutAABB(53.95,62.05,-181.95,-177.65);
        pushOutAABB(32.5,35.5,-174.5,-173.1); // West portrait shrine table
        pushOutAABB(80.0,84.0,-174.0,-170.0); // East lotus fountain
        pushOutAABB(84.45,85.95,-175.95,-174.45); // East wing alebrije plinth N
        pushOutAABB(85.75,87.25,-172.75,-171.25); // East wing alebrije plinth E
        pushOutAABB(84.45,85.95,-169.55,-168.05); // East wing alebrije plinth S
        pushOutAABB(46.2,49.4,-166.2,-155.0); // West shops row (Panadería + Florería)
        pushOutAABB(66.6,69.8,-166.2,-155.0); // East shops row (Alebrijes + Café)
        const dist=Math.hypot(nx-tb.x,nz-tb.z),distPlaza=Math.hypot(nx-pb.x,nz-pb.z);
        const distWest=Math.hypot(nx-34,nz+172),distEast=Math.hypot(nx-82,nz+172);
        const onPromenade=Math.abs(nx-58)<=2.4&&nz<=-149&&nz>=-161.8;
        const onShopsBoulevard=nx>=47.2&&nx<=68.8&&nz>=-164.5&&nz<=-153.5;
        const onSouthOverlook=((nx>=48.6&&nx<=55.3)||(nx>=60.7&&nx<=67.4))&&nz>=-136.5&&nz<=-131.6;
        const onWestBridge=Math.abs(nz+172)<=1.7&&nx>=33.8&&nx<=48.0;
        const onEastBridge=Math.abs(nz+172)<=1.7&&nx>=68.0&&nx<=82.2;
        if(nz>-134.0&&nz<=-50&&Math.abs(nx-underworldBridgePoint(T.MathUtils.clamp((-18-nz)/116,.28,1)).x)<=2.1){
          const u=T.MathUtils.clamp((-18-nz)/116,.28,1),bp=underworldBridgePoint(u);
          const clampedX=T.MathUtils.clamp(nx,bp.x-1.8,bp.x+1.8);
          camera.position.set(clampedX,bp.y+.35,Math.min(-50,nz));
        }else if(onSouthOverlook||onWestBridge||onEastBridge||distWest<=6.5||distEast<=6.5||dist<=tb.radius||onPromenade||onShopsBoulevard||distPlaza<=plazaRadius){
          camera.position.set(nx,tb.floorY,nz);
        }else if(nz<-161.2){
          camera.position.set(pb.x+(nx-pb.x)/(distPlaza||1)*plazaRadius,pb.floorY,pb.z+(nz-pb.z)/(distPlaza||1)*plazaRadius);
        }else if(nz<-150){
          camera.position.set(T.MathUtils.clamp(nx,55.6,60.4),tb.floorY,nz);
        }else{
          camera.position.set(tb.x+(nx-tb.x)/(dist||1)*tb.radius,tb.floorY,tb.z+(nz-tb.z)/(dist||1)*tb.radius);
        }
      }
      camera.rotation.set(pitch,yaw,0,'YXZ');
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      const endFrame=underworldFinaleFrame(28);
      if(lantern){
        lantern.group.visible=escortProgress<=.02;
        lantern.group.position.fromArray(endFrame.lantern);lantern.group.rotation.y=0;
      }
      worldOfTheDead.setVisible(true);
      worldOfTheDead.setEscortProgress(escortProgress);
      worldOfTheDead.update(elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position);
    }
    else if(mode==='guided')applyPose();
    else {
      const walk=Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))+touch.forward;
      const strafe=Number(keys.has('d'))-Number(keys.has('a'));
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))+touch.turn)*dt*1.85;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      direction.copy(forward).multiplyScalar(walk).addScaledVector(right,strafe);
      if(direction.lengthSq()>0){
        if(direction.lengthSq()>1)direction.normalize();direction.multiplyScalar(dt*2.35);
        const bounded=resolveWalk([camera.position.x+direction.x,camera.position.y,camera.position.z+direction.z],camera.position.toArray(),world.colliders);camera.position.fromArray(bounded);
      }
      camera.rotation.set(pitch,yaw,0,'YXZ');
    }
    if(lantern&&!underworldExplore){
      if(Math.abs(progress-lanternProgress)>.015&&!lanternFinale){lantern.dispose();lantern=undefined;}
      else if(lanternFinale){
        const frame=underworldEscortFrame(lantern.state.seconds);
        escortProgress=frame.escort;
        worldOfTheDead.setVisible(frame.worldReveal>.01);
        lantern.group.visible=frame.escort<.015;
        lantern.group.position.fromArray(frame.lantern);
        lantern.group.rotation.y=MEMORIAL.facing*(1-frame.follow);
        followPosition.fromArray(frame.camera);
        camera.position.lerpVectors(finaleOrigin,followPosition,frame.follow);
        target.fromArray(frame.look);
        target.lerpVectors(finaleLook,target,lantern.state.attention);
        camera.lookAt(target);
        camera.fov=T.MathUtils.lerp(55,60,frame.worldReveal);
        camera.updateProjectionMatrix();
        (scene.fog as T.FogExp2).density=T.MathUtils.lerp(.0038,.0014,frame.horizonReveal);
        (scene.fog as T.FogExp2).color.lerpColors(streetFogColor,finalFogColor,frame.follow);
        worldOfTheDead.update(elapsed,motion&&!paused&&!studies.active,frame.receive,frame.worldReveal,frame.portalPulse,frame.horizonReveal,undefined,frame.escort);
        host.dataset.finale=lantern.state.seconds.toFixed(1);
        host.dataset.worldOfTheDead=frame.escort>.85?'concert':frame.escort>.05?'escort':frame.receive>.9?'received':frame.horizonReveal>.05?'crossing':'portal';
        if(lantern.timeline.progress()===1&&!finaleNotified){finaleNotified=true;onFinaleComplete?.();}
      }
      else {camera.getWorldDirection(direction);target.copy(camera.position).addScaledVector(direction,8);target.lerp(lantern.group.position,lantern.state.attention*.94);camera.lookAt(target);if(lantern.timeline.progress()===1){lantern.dispose();lantern=undefined;}}
    }
    if(studies.update(camera,dt))dirty=true;
    if(levels.update(camera))dirty=true;
    camera.getWorldDirection(forward);
    const viewNear=(studies.active||(progress<=.21&&mode==='guided'&&!lanternFinale&&!underworldExplore))?.045:.08;
    const viewFar=(studies.active||lanternFinale||underworldExplore)?950:interiorViewDistance(camera.position.toArray(),forward.toArray(),camera.aspect,camera.fov);
    if(camera.far!==viewFar||camera.near!==viewNear){camera.near=viewNear;camera.far=viewFar;camera.updateProjectionMatrix();dirty=true;}
    const changed=!camera.position.equals(renderedPosition)||!camera.quaternion.equals(renderedRotation)||camera.fov!==lastFov||camera.aspect!==lastAspect;
    if(!dirty&&(((!motion||studies.active)&&!changed)||now-lastRendered<1000/profile.fps-1))return;
    const renderDt=lastRendered?(now-lastRendered)/1000:0;if(budget.sample(renderDt,{quality,active:motion&&!studies.active}))resize();
    world.update(elapsed,progress,motion&&!paused&&!studies.active,memory,camera.position);guide.update(elapsed,motion&&!studies.active,chapterAt(progress).id,camera.position);const gVis=String(guide.visible);if(lastGuideVis!==gVis){lastGuideVis=gVis;host.dataset.guideVisible=gVis;}sky.update(elapsed,motion&&!studies.active,progress);updateLettering();
    renderFrame();
    dirty=false;lastRendered=now;renderFrames++;renderedPosition.copy(camera.position);renderedRotation.copy(camera.quaternion);lastFov=camera.fov;lastAspect=camera.aspect;
    statsTime+=renderDt;statsFrames++;if(!motion||statsTime>2){host.dataset.renderFrames=String(renderFrames);host.dataset.fps=String(Math.round(statsFrames/(statsTime||1)));host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);statsTime=statsFrames=0;}
    onFrame?.(camera);
  }
  return {
    ready,
    hotspots:world.hotspots,
    get studying(){return studies.active;},
    get studyMode(){return studies.enabled;},
    setStudyMode(value:boolean){studies.setEnabled(value);dirty=true;scheduleTick();},
    studyState:studies.state,
    studyChallenge(value:StudyChallenge|null){studies.setChallenge(value);dirty=true;scheduleTick();},
    setProjectProgress(next:string,done:string[]){studies.setProject(next,done);dirty=true;scheduleTick();},
    onActivityAnswer(callback:(choice:number)=>void){onActivityAnswer=callback;},
    openStudy(id:string){clearInput();if(studies.active){studies.close();clearStudyBackdrop();applyPose();}if(mode==='guided')applyPose();world.update(elapsed,progress,false,memory,camera.position);updateLettering();studies.update(camera,0);studyReturnPose={position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov};host.dataset.studyOrigin=JSON.stringify(camera.position.toArray());renderFrame();studyBackdrop.width=renderer.domElement.width;studyBackdrop.height=renderer.domElement.height;studyBackdrop.getContext('2d')!.drawImage(renderer.domElement,0,0);studyBackdropTexture=new T.CanvasTexture(studyBackdrop);studyBackdropTexture.colorSpace=T.SRGBColorSpace;const opened=studies.open(id);if(opened){scene.background=studyBackdropTexture;camera.layers.set(1);studies.applyCamera(camera);}else clearStudyBackdrop();dirty=true;scheduleTick();return opened;},
    closeStudy(){studies.close();clearStudyBackdrop();if(mode==='explore'&&studyReturnPose){camera.position.copy(studyReturnPose.position);camera.quaternion.copy(studyReturnPose.rotation);camera.fov=studyReturnPose.fov;camera.updateProjectionMatrix();}else applyPose();host.dataset.studyRestored=JSON.stringify(camera.position.toArray());studyReturnPose=undefined;dirty=true;scheduleTick();},
    studyPause:studies.pauseWalk,studyPage:studies.pageBy,studyQuiz:studies.setQuiz,studyAnswer:studies.answer,studyWalk:studies.toggleWalk,studyRestart:studies.restartCourse,studyBone:studies.selectBone,studyJoint:studies.moveJoint,
    studyNearby(){return studies.nearby(camera);},
    onStudy(request:(id:string)=>void,piece:(piece:number)=>void,answer:(id:string,choice:number)=>string){onStudyRequest=request;onStudyPiece=piece;onStudyAnswer=answer;},
    clearInput,
    get camera(){return camera;},
    get isReleasing(){return !!lantern;},
    get exploringUnderworld(){return underworldExplore;},
    get textAge(){return lettering.age;},
    setProgress(value:number){progress=T.MathUtils.clamp(value,0,1);},
    visitPlace(id:string){const place=nightPlaces.find(p=>p.id===id);if(!place)return false;underworldExplore=false;lanternFinale=false;worldOfTheDead.setVisible(false);(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;clearInput();camera.position.fromArray(place.position);camera.fov=60;camera.updateProjectionMatrix();target.fromArray(place.look);camera.lookAt(target);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);mode='explore';host.dataset.mode=mode;host.dataset.nightPlace=id;dirty=true;scheduleTick();return true;},
    setMode(value:'guided'|'explore') {
      dirty=true;clearInput();underworldExplore=false;lanternFinale=false;worldOfTheDead.setVisible(false);(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;lantern?.dispose();lantern=undefined;mode=value;host.dataset.mode=value;
      if(value==='explore'){camera.fov=60;camera.updateProjectionMatrix();camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);}
      else lookOffset.x=lookOffset.y=0;
      scheduleTick();
    },
    setPaused(value:boolean){
      host.dataset.paused=String(value);
      if(value===paused&&(!value||!freeze.hidden))return;
      paused=value;dirty=true;clearInput();lantern?.timeline.paused(value||!motion);
      if(studies.active)studies.applyCamera(camera);else if(mode==='guided'&&!lanternFinale&&!underworldExplore)applyPose();levels.update(camera);world.update(elapsed,progress,false,memory,camera.position);updateLettering();renderFrame();
      if(value){cancelTick();freeze.width=renderer.domElement.width;freeze.height=renderer.domElement.height;freeze.getContext('2d')!.drawImage(renderer.domElement,0,0);}
      else scheduleTick();
      freeze.hidden=!value;
    },
    setMotion(value:boolean){dirty=true;motion=value;lantern?.timeline.paused(!value||paused);scheduleTick();},
    setMemory(value:boolean){dirty=true;memory=value;scheduleTick();},
    setHostSpeech(id:string,active:boolean){dirty=true;world.setHostSpeech(id,active);guide.setSpeaking(active);scheduleTick();},
    triggerInteraction(kind:'candle'|'hearth'|'wheel'|'music'|'shop'){dirty=true;world.triggerInteraction(kind,camera.position);scheduleTick();},
    setGuide(value:boolean){dirty=true;guide.setEnabled(value);scheduleTick();},
    setLevelProgress(active:boolean,states:LevelState[]){levels.set(active,states);host.dataset.activeLevel=active?(states.find(s=>s.state==='active')?.id??'complete'):'none';dirty=true;scheduleTick();},
    levelCue(){return levels.cue(camera);},
    releaseLantern(name:string,crossToUnderworld=false){
      if(!motion)return;
      if(crossToUnderworld){this.startFinale(name,()=>{this.exploreUnderworld(true,'concert');});return;}
      dirty=true;lanternFinale=false;underworldExplore=false;escortProgress=0;escortAnimating=false;worldOfTheDead.setVisible(false);lantern?.dispose();lantern=createLantern(scene,world.p,name);lanternProgress=progress;scheduleTick();
    },
    startFinale(name:string,complete:()=>void){
      dirty=true;clearInput();applyPose();underworldExplore=false;worldOfTheDead.setVisible(false);lantern?.dispose();
      lanternFinale=true;finaleNotified=false;onFinaleComplete=complete;escortProgress=0;escortAnimating=false;
      const label=name||'Con amor';
      worldOfTheDead.setLanternName(label);
      finaleOrigin.copy(camera.position);camera.getWorldDirection(direction);finaleLook.copy(camera.position).addScaledVector(direction,8);
      lantern=createLantern(scene,world.p,label,true,48);lanternProgress=progress;
      if(!motion){
        lantern.timeline.progress(1);escortProgress=1;const end=underworldEscortFrame(48);
        lantern.group.visible=false;worldOfTheDead.setVisible(true);
        camera.position.fromArray(end.camera);camera.fov=60;camera.far=950;camera.lookAt(end.look[0],end.look[1],end.look[2]);camera.updateProjectionMatrix();
        (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
        worldOfTheDead.update(elapsed,false,1,1,0,1,camera.position,1);
        host.dataset.finale='48.0';host.dataset.worldOfTheDead='concert';finaleNotified=true;complete();
      }else scheduleTick();
    },
    skipFinale(){
      if(!lantern)return;
      lantern.timeline.progress(1);escortProgress=1;escortAnimating=false;
      const end=underworldEscortFrame(48);underworldExplore=false;worldOfTheDead.setVisible(true);
      lantern.group.visible=false;
      camera.position.fromArray(end.camera);camera.fov=60;camera.far=950;camera.lookAt(end.look[0],end.look[1],end.look[2]);camera.updateProjectionMatrix();
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      worldOfTheDead.update(elapsed,motion,1,1,0,1,camera.position,1);
      host.dataset.finale='48.0';host.dataset.worldOfTheDead='concert';dirty=true;
      if(!finaleNotified){finaleNotified=true;onFinaleComplete?.();}
      scheduleTick();
    },
    underworldPlaces:worldOfTheDead.places,
    expandedUnderworldPlaces:worldOfTheDead.expandedPlaces,
    setLanternName(name:string){worldOfTheDead.setLanternName(name||'Nuestra Familia');dirty=true;},
    escortStatus(){
      const walk=underworldRecipientWalk(escortProgress);
      return {progress:escortProgress,stage:walk.stage,arrived:walk.arrived,position:worldOfTheDead.recipientWorldPosition()};
    },
    replayEscort(){
      dirty=true;escortProgress=.02;escortAnimating=true;
      worldOfTheDead.setVisible(true);
      worldOfTheDead.setEscortProgress(escortProgress);
      worldOfTheDead.update(elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position);
      scheduleTick();
    },
    followEscort(){
      if(!underworldExplore)return;
      dirty=true;const walk=underworldRecipientWalk(escortProgress);
      camera.position.set(walk.x-1.6,UNDERWORLD_EYE_Y,Math.min(-136,walk.z+4.2));
      target.set(walk.x,UNDERWORLD_Y+1.6,walk.z-2.2);
      camera.fov=62;camera.updateProjectionMatrix();camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      scheduleTick();
    },
    visitUnderworldPlace(destination:'terrace'|'customs'|'shops'|'concert'|'waterfalls'|'overlook'|'portraits'|'falls-terrace'='terrace'){
      dirty=true;clearInput();underworldExplore=true;
      worldOfTheDead.setVisible(true);
      if(destination==='terrace'&&escortProgress===0){escortProgress=.02;escortAnimating=true;}
      else if(destination==='concert'){escortProgress=1;escortAnimating=false;}
      else if(escortProgress<.02){escortProgress=.02;escortAnimating=true;}
      const end=underworldFinaleFrame(28);
      if(lantern){lantern.group.visible=escortProgress<=.02;lantern.group.position.fromArray(end.lantern);lantern.group.rotation.y=0;}
      const place=worldOfTheDead.cityPlaces.find(p=>p.id===destination)??worldOfTheDead.expandedPlaces[0];
      camera.position.fromArray(place.position);
      target.fromArray(place.look);
      camera.fov=destination==='overlook'?58:62;camera.far=950;camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      worldOfTheDead.setEscortProgress(escortProgress);
      worldOfTheDead.update(elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position);
      host.dataset.worldOfTheDead=destination;
      scheduleTick();
    },
    exploreUnderworld(active:boolean,destination:'terrace'|'customs'|'concert'|'waterfalls'='terrace'){
      dirty=true;clearInput();underworldExplore=active;
      if(active){
        this.visitUnderworldPlace(destination);
      }else if(lanternFinale){
        const end=underworldFinaleFrame(28);
        camera.position.fromArray(end.camera);camera.fov=60;camera.updateProjectionMatrix();
        camera.lookAt(end.look[0],end.look[1],end.look[2]);
        host.dataset.worldOfTheDead='received';
      }else{
        worldOfTheDead.setVisible(false);
        (scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);
        delete host.dataset.worldOfTheDead;
        applyPose();
      }
      scheduleTick();
    },
    cancelFinale(){dirty=true;underworldExplore=false;escortProgress=0;escortAnimating=false;worldOfTheDead.setVisible(false);lantern?.dispose();lantern=undefined;lanternFinale=false;finaleNotified=false;onFinaleComplete=undefined;(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;applyPose();scheduleTick();},
    setQuality(value:string){quality=['auto','balanced','high','low'].includes(value)?value:'auto';bloomDisabled=false;budget.reset();resize();if(profile.bloom&&!composer)void ensureComposer();scheduleTick();},
    setTouch(forward:number,turn:number){if(forward||turn)onExploreInput?.();touch.forward=forward;touch.turn=turn;},
    onExploreInput(callback:()=>void){onExploreInput=callback;},
    look(x:number,y:number){lookOffset.x=x;lookOffset.y=y;},
    onFrame(callback:(camera:T.PerspectiveCamera)=>void){onFrame=callback;},
    project(point:T.Vector3){project.copy(point).project(camera);return {x:(project.x*.5+.5)*host.clientWidth,y:(-.5*project.y+.5)*host.clientHeight,visible:project.z<1&&project.z>0&&Math.abs(project.x)<.93&&Math.abs(project.y)<.87,distance:camera.position.distanceTo(point)};},
    dispose(){
      disposed=true;cancelTick();T.DefaultLoadingManager.onLoad=previousOnLoad;clearStudyBackdrop();studies.dispose();levels.dispose();lantern?.dispose();worldOfTheDead.dispose();sky.dispose();observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clearInput);document.removeEventListener('visibilitychange',visibility);
      renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointermove',pointermove);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('pointercancel',pointerup);renderer.domElement.removeEventListener('lostpointercapture',pointerup);renderer.domElement.removeEventListener('wheel',exploreWheel);renderer.domElement.removeEventListener('webglcontextlost',lost);
      const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh){geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material]){mats.add(mat);Object.values(mat).forEach(v=>{if(v instanceof T.Texture)textures.add(v);});}}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());composer?.dispose();renderer.dispose();renderer.domElement.remove();freeze.remove();
    },
  };
}
