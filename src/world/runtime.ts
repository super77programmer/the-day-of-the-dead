import {createRendererWithDiagnostics,configureShaderDiagnostics} from './renderer-diagnostics.mjs';
import {applySurfaceResize} from './surface-size.mjs';
import {probeGraphicsBackend,probeGraphicsInfo,contextAntialias,shaderDiagnostics} from './graphics-capability.mjs';
import {createTheatreViewBounds} from './theatre-view.mjs';
import {createCrossingClock} from '../crossing-clock.mjs';
import {createEscortClock} from './escort-clock.mjs';
import {nearbyLivingNeighbor} from './living-neighbor-dialogue.mjs';
import {realmFrame} from './realm-state.mjs';
import {createCinematicRig} from './cinematic-camera.mjs';
import {createPetalStorm} from './petal-storm.mjs';
import {createModeTransition,MODE_TRANSITIONS} from '../camera/mode-transition.mjs';
import {CAMERA_RESET_REASONS,TOUR_CAMERA_OWNER,createTourCameraArbiter} from '../camera/tour-camera.mjs';
import {captureStudyPose as captureCameraPose,restoreStudyPose as restoreCameraPose,yawPitchFromForward,forwardFromQuaternion} from '../camera/study-pose.mjs';
import {FLY_OVER,flightKeyCancels,flyOverAllowed,flyOverFrame,nearbyVista,orbitFrame} from '../camera/vista-flight.mjs';

import {createFarVista} from './far-vista';
import {createSkylineLayer} from './skyline';
import {createRealmThreshold} from './realm-threshold';
import {createDeferredRealm} from './deferred-realm.mjs';
import {afterlifePlaces} from './afterlife-places.mjs';
import {afterlifeStopFov} from './afterlife-concert.mjs';
import {afterlifeFlightDuration,afterlifeFlightPose} from './afterlife-flight.mjs';
import {createFrameGate} from '../frame-gate.mjs';
import {prepareFirstView} from '../startup-readiness.mjs';
import {escortFollowPose,afterlifePose,afterlifeTourPose,afterlifeChapterAt,afterlifeSpiritPose,afterlifeSpiritChapterAt,operaSeatReveal,operaSeatRevealDuration} from './afterlife-layout.mjs';
import * as T from 'three';
import type {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {buildNeighborhood,type WorldCull} from './neighborhood';
import {runStartupSlices} from './startup-slices.mjs';
import {createRallyFireworks} from './rally-fireworks';
import {resolveWalk,journeyPose,blockedAt,chapterAt,stops} from './journey.mjs';
import {createLantern} from './lantern';
import {createLettering} from './lettering';
import {preparationDepartureOpacity} from './lettering-frame.mjs';
import {createNightSky} from './night-sky';
import {createFlameHalos} from './glow';
import {createMusicBreath} from './hero-lighting';
import {updateCharacterLife,releaseCharacterLife} from './anatomy';
import {nightPlaces} from './night-locations.mjs';
import {interiorViewDistance} from './interior-view.mjs';
import {UNDERWORLD_EYE_Y,UNDERWORLD_Y,underworldArrivalFrame,underworldBridgePoint,underworldEscortFrame,underworldFinaleFrame,underworldRecipientWalk} from './celebration-motion.mjs';
import {operaLocalFloorAt,operaParterreFloorAt,operaUpperWalkable} from './opera-layout.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {createWorldOfTheDead} from './world-of-the-dead';
import {createTownMaterials,waitForTownTextures} from './town-materials';
import {createTourGuide} from './tour-guide';
import {walkingKey} from '../explore-input.mjs';
import {createGait,easeWalk,walkSubsteps} from './walk-motion.mjs';
import {createPerfOverlay,perfRequested} from '../perf-overlay.mjs';
import {createDrawGuard} from '../draw-budget.mjs';
import {createShaderWarmup,warmInBackground} from './shader-warmup.mjs';
import {bakeSectors} from './sector-bake.mjs';
import {collectSectors,createSectorCuller,isFrozenSector,bloomResolution,createTextureBudget} from './sector-cull.mjs';
import {createPixelMonitor} from '../pixel-monitor.mjs';
import {createLightPool,lightBudget} from './light-pool.mjs';
import {renderProfile,createFrameBudget,resolvePreset,drawCeiling} from '../render-policy.mjs';
import {renderWithFrameCounters} from '../frame-counters.mjs';
import {createRoomLifecycle} from './room-lifecycle.mjs';
import {createRenderDiagnostics} from './render-diagnostics.mjs';
import {createLevelMarkers,type LevelState} from './level-markers';
import {createLearningObjects,type StudyChallenge} from './learning-objects';
import {AFTERLIFE_HALO_STRENGTH,AFTERLIFE_LIGHT,applyAfterlifeMood,applyLivingMood,livingHaloStrength,LIVING_DUSK,WORLD_EXPOSURE} from './lighting';
import {publishWorldNightMix} from './audio-cycle.mjs';
import {setLivingMoodEffects} from './living-mood-effects';
import {createFootstepAudio,footstepSurfaceAt} from '../audio-cues.ts';

export type World=Awaited<ReturnType<typeof createWorld>>;
/** Bounds for scripted shots; they only guard against a typo in a camera path or a URL. */
const CINEMATIC_CAMERA_LIMITS={fovMin:18,fovMax:96,restoreProgress:.27};
export async function createWorld(host:HTMLElement,onError:(message:string)=>void,onQualityFallback?:(message:string)=>void,onRenderError?:(message:string)=>void,onStartupProgress?:(label:string)=>void,opening?:()=>void) {
  const buildStarted=performance.now();
  const footsteps=createFootstepAudio(),footstepFrameStart=new T.Vector3();
  const streetFogColor=new T.Color('#1c1b4a'),finalFogColor=new T.Color('#130f28');
  let spiritBank=0;
  const scene=new T.Scene();scene.background=new T.Color('#0a0e30');scene.fog=new T.FogExp2('#1c1b4a',.0038);
  const camera=new T.PerspectiveCamera(53,1,.045,950);
  const device=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
  const hints={coarse:matchMedia('(pointer: coarse)').matches,cores:navigator.hardwareConcurrency||8,memory:device.deviceMemory??8,saveData:device.connection?.saveData??false};
  const frameGate=createFrameGate(),budget=createFrameBudget();
  // A CPU software rasteriser pays the MSAA resolve cost every frame. Keep the normal 4x
  // edge sampling on real or unidentified GPUs, and skip it only for a positively identified
  // software backend. This is a throwaway 1×1 capability probe, separate from the world canvas.
  const graphicsBackend=probeGraphicsBackend(),antialias=contextAntialias(graphicsBackend);
  // Hardware uses the same default as before. Software starts in School mode.
  // Explicit URL presets (including Adaptive) remain usable for comparisons.
  const preset=resolvePreset({search:location.search,gpu:()=>probeGraphicsInfo().name,cores:hints.cores,memory:hints.memory,backend:graphicsBackend});
  const automaticSchool=graphicsBackend==='software'&&preset==='school'&&resolvePreset({search:location.search})!=='school';
  let profile=renderProfile({width:host.clientWidth,height:host.clientHeight,dpr:devicePixelRatio,...hints,preset});
  // Submission cost is not covered by the pixel or frame budget: the high preset
  // raises the crowd LOD distance, which can triple draw calls at busy stops.
  // This guard trades only that distance back, never the pixel ratio or shadows.
  // The school and laptop presets carry a hard submission ceiling (the adviser
  // checklist's 150 for a classroom PC); adaptive and high keep the round-20
  // limits and adapt instead.
  const drawGuard=createDrawGuard({limit:preset==='high'?1600:1400,ceiling:drawCeiling(preset)});
  // A frame-time monitor under the tier system: it nudges the pixel ratio by a few
  // percent instead of stepping a whole quality tier.
  let basePixelRatio=profile.ratio;
  const pixelMonitor=createPixelMonitor({targetFps:profile.fps,min:hints.coarse||preset!=='adaptive'?1:.92,max:1});
  host.dataset.qualityPreset=preset;
  const renderer=createRendererWithDiagnostics(document.createElement('canvas'),(canvas:HTMLCanvasElement)=>new T.WebGLRenderer({canvas,antialias,powerPreference:'high-performance'}));
const shaderDiagnosticsResult=configureShaderDiagnostics(renderer,graphicsBackend);
  renderer.debug.checkShaderErrors=shaderDiagnostics(graphicsBackend);
  host.dataset.graphicsBackend=graphicsBackend;host.dataset.antialias=String(antialias);host.dataset.shaderDiagnostics=String(shaderDiagnosticsResult);
  // Lane 15 recovery: explicit realm/room lifecycle plus frame diagnostics.
  // Only active rooms are ticked, so inactive realms/effects consume no frame
  // time; diagnostics report frame time, FPS, draw calls and memory headless.
  const lifecycle=createRoomLifecycle();
  lifecycle.register('living realm',{activate:()=>{},deactivate:()=>{}});
  lifecycle.register('afterlife realm',{activate:()=>{},deactivate:()=>{}});
  lifecycle.register('light pool',{
    update:(_now:number,dt?:number)=>syncLivingPracticalLights(motion&&!studies.active?dt:undefined),
  });
  lifecycle.register('flame halos',{update:()=>updateHalos(elapsed,motion&&!paused)});
  lifecycle.register('night sky',{
    update:()=>{if(livingRoot.visible||!worldOfTheDead.loaded)return;afterSky?.update(elapsed,motion&&!paused,1,frustum,worldCull.inRoom,renderer.domElement.height);},
  });
  const diagnostics=createRenderDiagnostics({read:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs})});
  lifecycle.setActive('living realm',true);
  lifecycle.setActive('afterlife realm',false);
  const sky=createNightSky(scene);
  renderer.setPixelRatio(profile.ratio);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=WORLD_EXPOSURE;renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=profile.shadows;renderer.shadowMap.type=graphicsBackend==='software'?T.BasicShadowMap:T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label','A three-dimensional town with a family home, procession, lantern market, family neighborhood, decorated cemetery and memorial garden');renderer.domElement.setAttribute('role','img');host.append(renderer.domElement);
  const freeze=document.createElement('canvas');freeze.className='world-freeze';freeze.hidden=true;freeze.setAttribute('aria-hidden','true');host.append(freeze);const realmVeil=document.createElement('div');realmVeil.className='realm-veil';realmVeil.setAttribute('aria-hidden','true');host.append(realmVeil);
  const hemi=new T.HemisphereLight(LIVING_DUSK.hemiSky,LIVING_DUSK.hemiGround,LIVING_DUSK.hemiIntensity);scene.add(hemi);
  const sun=new T.DirectionalLight(LIVING_DUSK.sun,LIVING_DUSK.sunIntensity);sun.position.set(-18,26,-2);sun.target.position.set(0,0,-28);sun.castShadow=true;sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);sun.shadow.camera.left=-37;sun.shadow.camera.right=37;sun.shadow.camera.top=37;sun.shadow.camera.bottom=-37;sun.shadow.camera.far=90;sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
  const livingRoot=new T.Group();livingRoot.name='Living World realm';scene.add(livingRoot);
  let openingShown=false;
  function paintOpening(){
    if(!opening||!host.clientWidth||!host.clientHeight)return;
    // Use the real gate and street meshes already built by the town factory.
    // The rest of the world is not rendered while this establishing shot holds.
    const w=host.clientWidth,h=host.clientHeight;
    // Only the first block exists at this point. Frame it from street level,
    // not from a high shot that would expose the unfinished district edges.
    const gateCamera=new T.PerspectiveCamera(w/h<.8?64:54,w/h,.08,55);
    gateCamera.position.set(0,2.0,6.15);gateCamera.lookAt(0,2.0,-14.8);
    const approachGeo=new T.PlaneGeometry(210,170),approachMat=new T.MeshStandardMaterial({color:'#60554c',roughness:1});
    const approach=new T.Mesh(approachGeo,approachMat);
    approach.rotation.x=-Math.PI/2;approach.position.set(0,-.018,12);scene.add(approach);
    const previousFog=scene.fog,shadows=renderer.shadowMap.enabled;
    scene.fog=new T.Fog(0x11182e,12,38);renderer.shadowMap.enabled=false;
    try{
      renderer.setSize(w,h,false);
      renderer.render(scene,gateCamera);
      copyFrameToFreeze();freeze.hidden=false;
      openingShown=true;host.dataset.entranceReadyMs=(performance.now()-buildStarted).toFixed(0);
      host.dataset.startupPhase='entrance';opening();
    }finally{
      scene.fog=previousFog;renderer.shadowMap.enabled=shadows;scene.remove(approach);approachGeo.dispose();approachMat.dispose();
    }
  }
  let built;
  try{
    built=await runStartupSlices(buildNeighborhood(livingRoot,{extraStaticFinishes:automaticSchool}),{
      onProgress:onStartupProgress,onOpening:paintOpening,initialStep:'Entrance gate and first-block frontages',budgetMs:6,
    });
  }catch(error){freeze.hidden=true;delete host.dataset.startupPhase;throw error;}
  let namedStep=built.maxUnitName??'Town geometry';
  let longest=built.maxUnitMs, stepStarted=performance.now();
  const timeSetup=(name:string)=>{
    const cost=performance.now()-stepStarted;
    if(cost>longest){longest=cost;namedStep=name;}
    stepStarted=performance.now();
  };
  const yieldSetup=async(name:string)=>{
    timeSetup(name);
    await new Promise<void>(resolve=>setTimeout(resolve,0));
    stepStarted=performance.now();
  };
  const world=built.value;createRealmThreshold(livingRoot);
  host.dataset.townWorkMs=built.workMs.toFixed(0);
  host.dataset.townYields=String(built.yields);
  // WAVE 4 — the fog is the despawn plane. `profile.fog` comes from the preset; the
  // scene fog makes everything past `far` fade out, so the sector culler can stop
  // submitting it without anything popping.
  scene.fog=new T.Fog(0x1a1526,profile.fog.near,profile.fog.far);
  // WAVE 4 — merge every untextured mesh in a sector into one vertex-coloured draw.
  // This is the school preset's main win: the static town goes from ~1 000 draws to
  // ~250 before any culling. Left out on the high preset, where draw count is free.
  // The auto path batches before the neighborhood captures its visibility table;
  // never run the legacy world-space bake over runtime-driven actors on that path.
  const bakeReport=!automaticSchool&&(preset==='school'||preset==='laptop')?bakeSectors(livingRoot,{minSectorSize:2}):undefined;
  // LIGHT LANE: the capped practical-light pool rides with the living realm so it hides and
  // fades with it, and its size follows the adaptive-DPR profile from render-policy.
  // The Light lane's own practicals are only used on presets without the pool
  // ceiling; with the pool active they would be 4 extra per-fragment lights.
  if(!(preset==='school'||preset==='laptop'))world.lightLane.lights.forEach(l=>livingRoot.add(l));
  // WAVE 4 — at most four real point lights, all of them near the camera. Everything
  // else glows via emissive materials and additive sprites. The pool is created once:
  // adding or removing lights at runtime recompiles every affected shader.
  await yieldSetup('Town threshold, sector setup and lighting policy');
  const anchorPoints=world.lightLane.reflectAnchors.map((a:any)=>({position:new T.Vector3(a.x,a.y,a.z),intensity:12,distance:14,decay:2}));
  const lightPool=createLightPool({size:lightBudget(preset),anchors:anchorPoints,range:22});
  lightPool.lights.forEach(light=>livingRoot.add(light));
  function syncLivingPracticalLights(dt?:number){
    if(!livingRoot.visible)return;
    lightPool.update(camera.position,{despawn:profile.fog.far,dt});
    host.dataset.pooledLights=String(lightPool.active);
  }
  // The default and high-quality routes must never drop visible geometry.
  // Only explicit constrained presets need a temporary static-sector budget.
  const sectorCuller=profile.maxDraws===undefined?undefined:createSectorCuller(collectSectors(livingRoot).filter(s=>isFrozenSector(s.object)),{despawn:profile.fog.far,ceiling:profile.maxDraws});
  world.lightLane.setQuality(profile.detail,preset);
  let rallyFireworks=preset==='school'?undefined:createRallyFireworks(scene);
  // Halo budget follows the preset: more emissive lanterns survive the cut on the high run.
  const livingHalos=createFlameHalos(livingRoot,world.p.flame,{max:Math.round(2600*profile.density.effects)});livingRoot.add(livingHalos.points);let afterHalos:ReturnType<typeof createFlameHalos>|undefined;
  const musicBreath=createMusicBreath();
  // Scene fill comes from the sky. Warm highlights stay on their lamps and candles.
  function updateHalos(time:number,moving:boolean){
    const h=renderer.domElement.height;
    if(!livingRoot.visible&&!afterHalos&&worldOfTheDead.loaded){
      afterHalos=createFlameHalos(afterlifeScene,world.p.flame,{size:1.25,max:Math.round(2600*profile.density.effects)});afterHalos.setStrength(AFTERLIFE_HALO_STRENGTH);
      afterlifeScene.add(afterHalos.points);
    }
    if(livingRoot.visible){livingHalos.resize(h,camera.fov);livingHalos.update(time,moving);}
    else{afterHalos?.resize(h,camera.fov);afterHalos?.update(time,moving);}
  }
  const afterlifeScene=new T.Scene();afterlifeScene.name='World of the Dead realm';afterlifeScene.background=new T.Color(AFTERLIFE_LIGHT.background);afterlifeScene.fog=new T.FogExp2(AFTERLIFE_LIGHT.fog,.0016);const afterSun=new T.DirectionalLight(AFTERLIFE_LIGHT.sun,AFTERLIFE_LIGHT.sunIntensity);afterSun.position.set(38,108,-90);afterSun.target.position.set(76,82,-119);afterSun.castShadow=false;const afterHemi=hemi.clone();applyAfterlifeMood(afterHemi,afterSun,afterlifeScene.fog as T.FogExp2);afterlifeScene.add(afterHemi,afterSun,afterSun.target);
  // The World of the Dead shares the same starlit indigo sky and rising lanterns, lifted to its height.
  const farVista=createFarVista(livingRoot);
  const skyline=createSkylineLayer(livingRoot);
  const makeAfterSky=()=>createNightSky(afterlifeScene,{offset:[46,62,-76],fireworks:false,moon:false});
  // A School visitor doesn't need the separate Afterlife sky until crossing.
  // Build it in the same readiness fence as the realm so it never pops in.
  let afterSky=preset==='school'?undefined:makeAfterSky();
  const worldOfTheDead=createDeferredRealm(()=>{
    afterSky??=makeAfterSky();
    return createWorldOfTheDead(afterlifeScene,world.p,{density:profile.density});
  },{places:afterlifePlaces,expandedPlaces:afterlifePlaces,cityPlaces:afterlifePlaces}) as ReturnType<typeof createWorldOfTheDead>&{prepare:()=>unknown;loaded:boolean};
  let realmPreparation:Promise<void>|undefined;
  function prepareOtherWorld(){return realmPreparation??=(async()=>{worldOfTheDead.prepare();worldOfTheDead.setVisible(true);const warmCamera=camera.clone();warmCamera.position.fromArray(afterlifePlaces[0].position);warmCamera.lookAt(...afterlifePlaces[0].look as [number,number,number]);warmCamera.updateMatrixWorld(true);worldOfTheDead.update(0,false,1,1,0,1,warmCamera.position,0);if(renderer.compileAsync){try{await renderer.compileAsync(afterlifeScene,warmCamera);host.dataset.realmPrewarm='ready';}catch{host.dataset.realmPrewarm='unavailable';}}})().catch(error=>{realmPreparation=undefined;throw error;});}
  await yieldSetup('Living effects and Afterlife shell');
  const walkingColliders=[...world.colliders,...world.npcColliders];
  let levels=preset==='school'?undefined:createLevelMarkers(scene);
  const studyBackdrop=document.createElement('canvas');let studyBackdropTexture:T.CanvasTexture|undefined;const normalBackground=scene.background;
  function clearStudyBackdrop(){camera.layers.set(0);scene.background=normalBackground;studyBackdropTexture?.dispose();studyBackdropTexture=undefined;studyBackdrop.width=studyBackdrop.height=0;}
  let studyReturnPose:{position:number[];quaternion:number[];fov:number}|undefined;
  /**
   * Remember where the visitor's camera is before the reading view takes it.
   * An academic click must never move the camera: the study frames its own model
   * and hands the world back exactly as it found it.
   *
   * The capture is the camera's *actual* pose, not the authored rail pose. The
   * rail keeps re-authoring the camera every frame in guided mode, so restoring
   * "the rail pose" would have snapped the camera somewhere the visitor was
   * never looking — the study would move the camera even though the visitor
   * only asked to read something.
   */
  const captureStudyPose=()=>{
    studyReturnPose=captureCameraPose(camera);
    return studyReturnPose;
  };
  /** Put the camera back where the visitor left it. No re-authoring, no reset. */
  const restoreStudyPose=()=>{
    if(!studyReturnPose)return false;
    if(!restoreCameraPose(camera,studyReturnPose))return false;
    // The heading is recovered from the restored orientation, so free roam
    // continues from where the visitor was looking rather than from wherever
    // the study happened to point the camera.
    const heading=yawPitchFromForward(forwardFromQuaternion(studyReturnPose.quaternion));
    yaw=heading.yaw;pitch=heading.pitch;
    authoredPosition.copy(camera.position);
    return true;
  };
  let onActivityAnswer:((choice:number)=>void)|undefined;
  let onStudyRequest:((id:string)=>void)|undefined,onStudyPiece:((piece:number)=>void)|undefined,onStudyAnswer:((id:string,choice:number)=>string)|undefined;
  const studies=createLearningObjects(scene,host,renderer.domElement,{activityAnswer:choice=>onActivityAnswer?.(choice),request:id=>onStudyRequest?.(id),change:()=>{dirty=true;},piece:n=>onStudyPiece?.(n),answer:(id,choice)=>onStudyAnswer?.(id,choice)??'inactive'},createTownMaterials(world.p).limestone);
  host.dataset.geometryMs=(performance.now()-buildStarted).toFixed(0);
  // WAVE 4 — what the sector bake actually removed, and the ceilings in force.
  if(bakeReport)host.dataset.sectorBake=JSON.stringify({sectors:bakeReport.applied.length,saved:bakeReport.saved,draws:bakeReport.drawsAfter});
  host.dataset.drawCeiling=String(profile.maxDraws??'none');
  host.dataset.fogDespawn=String(profile.fog.far);
  host.dataset.pooledLightCap=String(lightBudget(preset));
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  const lettering=createLettering(scene,{prepareNearby:preset==='school'});
  let signWarmPending=false;
  const warmNearbySign=()=>{
    if(signWarmPending||typeof requestIdleCallback!=='function'||preset!=='school')return;
    signWarmPending=true;
    requestIdleCallback(()=>{
      signWarmPending=false;
      if(disposed||!warmed||document.hidden)return;
      if(!paused&&(worldMoved||modeGlide.active))return;
      lettering.prewarmNext(camera.position,stops.find(s=>s.progress>progress+.003)?.id);
    });
  };
  // The exhaustive geometry audit is a developer check, not startup work for every visitor.
  host.dataset.routeClear='not-run';
  if(new URLSearchParams(location.search).has('auditRoute')){
    const routeCollisions:{progress:number;name:string}[]=[],started=performance.now();
    const checkPosition=new T.Vector3();for(let i=2150;i<=10000;i++){const pose=journeyPose(i/10000).position;checkPosition.fromArray(pose);world.prepareNavigation(checkPosition);for(const c of world.colliders)if(blockedAt(pose[0],pose[2],[c],.24,pose[1]))routeCollisions.push({progress:i/10000,name:c.name});}
    host.dataset.routeClear=String(routeCollisions.length===0);host.dataset.routeCollisions=JSON.stringify(routeCollisions);host.dataset.routeCheckMs=(performance.now()-started).toFixed(0);
  }
  await yieldSetup('Exhibit models, navigation index and lettering');
  let guide:ReturnType<typeof createTourGuide>|undefined;
  let guideRequested=false,academicCastActive=false;
  // Academic narration and exhibit captions still follow the Guide preference.
  // The physical guide for that route is the cast, not a second foreground host.
  const syncGuideModel=()=>{
    const enabled=guideRequested&&!academicCastActive;
    if(enabled)guide??=createTourGuide(scene,world.p,world.colliders);
    guide?.setEnabled(enabled);
  };
  let scenePass:{scene:T.Scene}|undefined;let composer:EffectComposer|undefined,loadingComposer=false,bloomDisabled=false;
  // Reallocating the WebGL drawing buffer stalls the main thread; only touch it on a real change.
  async function ensureComposer(){
    if(composer||loadingComposer||bloomDisabled||!profile.bloom||host.clientWidth<=700)return;loadingComposer=true;
    try{
      const [{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass}]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/UnrealBloomPass.js'),import('three/addons/postprocessing/OutputPass.js')]);
      if(disposed||!profile.bloom||host.clientWidth<=700)return;
      const msaaSamples=renderer.capabilities.isWebGL2?Math.min(profile.msaa,renderer.capabilities.maxSamples||2):0;
      const target=renderer.capabilities.isWebGL2?new T.WebGLRenderTarget(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),{type:T.HalfFloatType,samples:msaaSamples}):undefined;
      composer=new EffectComposer(renderer,target);
      const pass=new RenderPass(scene,camera);scenePass=pass;composer.addPass(pass);
      // Threshold just under white: flames, halos, lit windows and fireworks bloom; plaster, roofs and faces stay crisp.
      // WAVE 4 — half-resolution bloom where the preset asks for it. Bloom is a blur,
      // so quartering its pixels is invisible in motion and is the single cheapest
      // full-screen saving on an integrated GPU.
      const bloomSize=bloomResolution(host.clientWidth,host.clientHeight,profile.halfResBloom===true);
      composer.addPass(new UnrealBloomPass(new T.Vector2(bloomSize.width,bloomSize.height),profile.bloomStrength,.62,.96));
      host.dataset.bloomResolution=`${bloomSize.width}x${bloomSize.height}`;
      composer.addPass(new OutputPass());
      composer.setPixelRatio(profile.ratio);
      composer.setSize(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight));
      dirty=true;
      resize();
    }catch{
      if(!disposed){composer?.dispose();composer=undefined;bloomDisabled=true;if(quality==='high')quality='balanced';resize();if(quality==='balanced')onQualityFallback?.('Candle glow could not load. The balanced view is ready; choose Candle glow to try again.');}
    }finally{loadingComposer=false;}
  }
  let progress=0,mode:'guided'|'explore'='guided',motion=true,paused=false,memory=false,disposed=false,visible=!document.hidden,quality='auto';
  let remembranceProgress=0;
  let yaw=0,pitch=0,last=0,elapsed=0,drag:{id:number;x:number;y:number}|null=null;
  const keys=new Set<string>(),touch={forward:0,turn:0},lookOffset={x:0,y:0};
  const forward=new T.Vector3(),right=new T.Vector3(),direction=new T.Vector3(),target=new T.Vector3(),project=new T.Vector3();
  const projScreenMatrix=new T.Matrix4(),frustum=new T.Frustum(),worldCull:WorldCull={frustum,far:950,inRoom:false,detail:profile.detail,crowd:profile.density.crowd,particles:profile.density.particles};
  // Writes the diagnostic attribute only when it changes; updateFrustum runs every frame.
  const applyCrowdScale=()=>{worldCull.crowd=profile.density.crowd*drawGuard.scale;};
  const updateFrustum=()=>{camera.updateMatrixWorld();projScreenMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(projScreenMatrix);worldCull.far=camera.far;worldCull.inRoom=camera.far<40;worldCull.detail=profile.detail;applyCrowdScale();worldCull.particles=profile.density.particles;worldCull.near=mode==='guided'?2.5:.55;};
  let dirty=true,lastRendered=0,renderFrames=0,lastFov=NaN,lastAspect=NaN,warmed=false,request=0;
  /** Consecutive render-frame exceptions; stops the loop and offers recovery after N. */
  let renderErrorStreak=0;
  const MAX_CONSECUTIVE_RENDER_ERRORS=3;
  let renderFailed=false;
  /** Retry the render loop after a recoverable render error. */
  function recoverRender(){if(!renderFailed)return;renderFailed=false;renderErrorStreak=0;dirty=true;scheduleTick();host.dataset.renderError='false';}
  const renderedPosition=new T.Vector3(NaN,NaN,NaN),renderedRotation=new T.Quaternion();
  const mobilePlayroomTarget=new T.Vector3(-21,4.1,-12.35);
  const preparationStop=stops.find(s=>s.id==='preparation')!;
  const mobileHomeStops=stops.filter(s=>['workshop','kitchen','preparation'].includes(s.id));
  // Camera lane: the rig only ever adds a bounded offset at render time, so
  // walking, collisions and the authored rail poses never read it back.
  const cinematic=createCinematicRig();
  const cinematicHome=new T.Vector3(),cinematicLook=new T.Vector3(),up=new T.Vector3();
  // The authored pose (what the world asked for) is sampled once per frame just
  // before the lane adds its offset. \`worldMoved\` means the world itself moved the
  // camera this frame; the lane's own offset is never mistaken for world motion.
  const authoredPosition=new T.Vector3(NaN,NaN,NaN);
  let worldMoved=true;
  let cinematicFov=0,cinematicWeight=0,cinematicStill=0,cinematicBase=53,arrivalTurn=1,pendingArrival=false;
  /** How much of the arrival move the place allows (a parlour allows less). */
  let arrivalScale=1;
  /** A scripted shot has chosen the time of day; its progress is used exactly, not floored. */
  let cinematicProgress=false;
  /**
   * Removes any cinematic offset from the camera and continues from exactly the
   * pose the world authored. Returns whether anything was baked in, so a caller
   * can request one clean frame. Call it immediately before pose-changing methods.
   */
  const clearCinematic=()=>{const baked=cinematicWeight>.0001;
    camera.position.sub(cinematicHome);target.sub(cinematicLook);
    if(baked&&camera.fov!==cinematicFov){camera.fov=cinematicFov;camera.updateProjectionMatrix();}
    camera.up.set(0,1,0);
    cinematicFov=0;cinematicWeight=0;cinematicHome.set(0,0,0);cinematicLook.set(0,0,0);
    cinematic.reset();cinematicStill=0;
    authoredPosition.copy(camera.position);
    return baked;};
  /** Applies the lane's bounded offset for this frame. Never accumulates: offsets are
   * measured from the exact authored pose, and the next frame subtracts them first. */
  const applyCinematic=(offset:{x:number;y:number;z:number;yaw:number;pitch:number;roll:number;fov:number;weight:number;active:boolean})=>{
    if(!offset.active)return false;
    camera.getWorldDirection(forward);
    right.crossVectors(forward,camera.up).normalize();
    up.crossVectors(right,forward).normalize();
    cinematicHome.copy(camera.position);cinematicLook.copy(target);
    camera.position.addScaledVector(right,offset.x).addScaledVector(up,offset.y).addScaledVector(forward,offset.z);
    target.addScaledVector(right,offset.x*.9).addScaledVector(up,offset.y*.9);
    cinematicBase=camera.fov;cinematicFov=camera.fov;
    if(Math.abs(offset.fov)>.0001)camera.fov=Math.max(camera.near+.5,cinematicBase+offset.fov);
    camera.up.set(Math.sin(offset.roll),Math.cos(offset.roll),0);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    cinematicWeight=offset.weight;
    return true;
  };

  // Mode glides: a short, interruptible move between two authored poses. The world
  // still authors the destination every frame; the glide only decides how the camera
  // travels there, so it can never fight walking, dragging or a rail.
  const modeGlide=createModeTransition();
  /**
   * Camera ownership. The arbiter is the single answer to "who owns the camera
   * right now", and it keeps a ledger of every reset so an unintended one can be
   * counted instead of guessed at.
   */
  const cameraArbiter=createTourCameraArbiter({reducedMotion:false,onChange:owner=>{host.dataset.cameraOwner=owner;}});
  host.dataset.cameraOwner=TOUR_CAMERA_OWNER.RAIL;
  /** Record a deliberate camera reset so the ledger can tell it from a stray one. */
  const noteCameraReset=(reason:string)=>{cameraArbiter.reset(reason);};
  /**
   * Who owns the camera this frame, derived from what the world is actually doing.
   * A scripted shot always wins; the reading view wins over the lane; the lane only
   * ever decorates a pose somebody else authored.
   */
  const cameraOwnerOf=():string=>{
    if(lanternFinale)return TOUR_CAMERA_OWNER.FINALE;
    if(underworldExplore)return (escortFollowing||skyFlight)?TOUR_CAMERA_OWNER.ESCORT:TOUR_CAMERA_OWNER.RAIL;
    if(studies.active)return TOUR_CAMERA_OWNER.STUDY;
    if(vistaFlight!==null||vistaOrbit!==null)return TOUR_CAMERA_OWNER.VISTA;
    if(modeGlide.active)return TOUR_CAMERA_OWNER.GLIDE;
    if(cinematicWeight>0)return TOUR_CAMERA_OWNER.LANE;
    if(mode==='explore')return TOUR_CAMERA_OWNER.FREE;
    return TOUR_CAMERA_OWNER.RAIL;
  };
  /** The camera's exact pose right now — the start of any glide begun this frame. */
  const currentPose=()=>({position:camera.position.toArray() as [number,number,number],target:target.toArray() as [number,number,number],fov:camera.fov});
  /** Glide from `start` to the pose the world has just authored. */
  const glideToAuthoredPose=(start:ReturnType<typeof currentPose>,move:string)=>
    move in MODE_TRANSITIONS && modeGlide.begin(start,currentPose(),{reducedMotion:!motion||reducedMotionQuery.matches,mode:move});

  // Free-roam vistas: an optional fly-over over the living town, and slow orbits
  // at three landmarks. Both are render-time poses that hand the camera straight
  // back, so walking and collisions never read them.
  let vistaFlight:number|null=null,vistaOrbit:ReturnType<typeof nearbyVista>=null,vistaOrbitTime=0,vistaOrbitIdle=0,landmarkOrbits=true;
  let vistaOrbitHome:{position:[number,number,number];target:[number,number,number];fov:number}|null=null;
  // Armed by `reveal()`, fired the first frame the visitor is actually walking.
  let flyOverArmed=false;
  /** The town is quiet enough for a vista: living realm, no tour, no reading view. */
  const vistaStage=()=>mode==='explore'&&flyOverAllowed({underworldExplore,lanternFinale,paused,studies:studies.active,motion});
  /** Where the fly-over should leave the visitor standing when it ends. */
  const flyOverLandingPose=()=>({
    position:[FLY_OVER.vista.position[0],FLY_OVER.vista.position[1],FLY_OVER.vista.position[2]] as [number,number,number],
    target:[FLY_OVER.vista.target[0],FLY_OVER.vista.target[1],FLY_OVER.vista.target[2]] as [number,number,number],
    fov:FLY_OVER.vista.fov,
  });
  const stopVistaOrbit=()=>{
    if(!vistaOrbit)return;
    // Put the camera back exactly where the visitor left it: an orbit must never
    // strand them a metre off the spot they chose to stand on.
    if(vistaOrbitHome){
      camera.position.fromArray(vistaOrbitHome.position);
      target.fromArray(vistaOrbitHome.target);
      camera.fov=vistaOrbitHome.fov;camera.updateProjectionMatrix();camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      authoredPosition.copy(camera.position);
    }
    vistaOrbit=null;vistaOrbitTime=0;vistaOrbitIdle=0;vistaOrbitHome=null;
    if(host.dataset.cameraVista)delete host.dataset.cameraVista;
  };
  const stopVistaFlyOver=()=>{
    if(vistaFlight===null)return false;
    vistaFlight=null;
    if(host.dataset.cameraFlight)delete host.dataset.cameraFlight;
    return true;
  };
  /** Begin the shot if the living town, motion and the visitor all allow it. */
  const startVistaFlight=()=>{
    if(disposed||vistaFlight!==null||!vistaStage())return false;
    if(cinematicWeight>0)clearCinematic();
    modeGlide.cancel();stopVistaOrbit();clearInput();
    vistaFlight=0;dirty=true;scheduleTick();
    return true;
  };
  /** End the shot and leave the visitor standing where the shot was headed. */
  const landVistaFlyOver=()=>{
    if(!stopVistaFlyOver())return false;
    const landing=flyOverLandingPose();
    camera.position.fromArray(landing.position);target.fromArray(landing.target);
    camera.fov=landing.fov;camera.updateProjectionMatrix();camera.lookAt(target);
    camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
    authoredPosition.copy(camera.position);worldMoved=true;
    dirty=true;scheduleTick();
    return true;
  };

  /** Move the camera out of a walking collider to the nearest free spot on the same floor. */
  function recoverFromWall(x:number,z:number,eye:number,colliders:typeof walkingColliders):[number,number,number]|null{
    const step=.5,maxR=8;
    for(let r=step;r<=maxR;r+=step){
      const steps=Math.max(8,Math.ceil(r*6));
      for(let s=0;s<steps;s++){
        const a=(s/steps)*Math.PI*2;
        const cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;
        if(!blockedAt(cx,cz,colliders,.24,eye))return [cx,eye,cz];
      }
    }
    return null;
  }

  // Marigold veil: one instanced draw that lives in whichever realm is showing.
  // It is built once and reused, so a crossing never allocates or hitches.
  const petalStorm=createPetalStorm();
  const reducedMotionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  let petalVeil=0,petalStormFired=false,lastPetalState='';
  /** Starts the storm fully closed over the new realm, then blows the petals clear. */
  const startPetalStorm=()=>{
    if(disposed)return false;
    petalStorm.start(!motion||reducedMotionQuery.matches,true,camera);
    petalStormFired=true;dirty=true;scheduleTick();
    return true;
  };
  // Computed outside the tick body so TypeScript can see the rig contract; the
  // values it reads (stillness, free roam, motion, tier) are tick-local.
  let laneStill=0,laneFreeRoam=false;
  const cinematicRigUpdate=(dt:number)=>cinematic.update(dt,{still:laneStill>0,freeRoam:laneFreeRoam,motion,tier:budget.tier});
  /** A frame is needed when the authored pose moved or the lane is contributing. */
  const worldOrLaneChanged=()=>vistaFlight!==null||vistaOrbit!==null||modeGlide.active||cinematicWeight>1e-3||petalStorm.active||worldMoved||camera.fov!==lastFov||camera.aspect!==lastAspect;
  const scheduleTick=()=>{if(!disposed&&!paused&&visible&&warmed&&request===0)request=requestAnimationFrame(tick);};
  const cancelTick=()=>{if(request!==0){cancelAnimationFrame(request);request=0;}last=0;lastRendered=0;statsTime=statsFrames=0;};
  let lastRenderTime=0;
  let frameCapture:((frame:ReturnType<typeof readQaFrame>)=>void)|undefined;
  function readQaFrame(activeScene:T.Scene,frameTimeMs:number){
    const renderList=renderer.renderLists.get(activeScene,0);
    const meshes=new Set([...renderList.opaque,...renderList.transmissive,...renderList.transparent]
      .map(item=>item.object).filter(object=>(object as T.Mesh).isMesh));
    const inAfterlife=activeScene===afterlifeScene;
    const realmRoot=inAfterlife?activeScene.getObjectByName('World of the Dead'):livingRoot;
    const counts=new Map<string,number>();
    let realmMeshCount=0;
    for(const mesh of meshes){
      for(let node:T.Object3D|null=mesh;node;node=node.parent){
        if(node===realmRoot){realmMeshCount++;break;}
      }
      const label=mesh.name||mesh.parent?.name||mesh.type;
      counts.set(label,(counts.get(label)??0)+1);
    }
    const canvas=document.createElement('canvas');
    canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height;
    canvas.getContext('2d')!.drawImage(renderer.domElement,0,0);
    return {canvas,...currentPose(),near:camera.near,far:camera.far,
      drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      meshCount:meshes.size,meshBreakdown:[...counts].map(([name,count])=>({name,count})),
      factoryId:inAfterlife?'world-of-the-dead':'living-neighborhood',
      rootId:realmRoot?.name,realmMeshCount,rootActive:realmRoot?.visible===true&&realmRoot.parent===activeScene,
      lightingReady:(inAfterlife?[afterHemi,afterSun]:[hemi,sun]).every(light=>light.parent===activeScene&&light.intensity>0),
      lights:host.dataset.pooledLights,frameTimeMs};
  }
  const renderFrame=()=>{const started=performance.now();try{const result=renderWithFrameCounters(renderer.info,()=>{const frame=realmFrame(underworldExplore,lanternFinale,lantern?.state.seconds),activeScene=frame.afterlife?afterlifeScene:scene;livingRoot.visible=!frame.afterlife;host.dataset.realm=frame.afterlife?'afterlife':'living';host.dataset.afterlifeBuilt=String(worldOfTheDead.loaded);
    // The petal veil rides on the realm veil, never replaces its timing.
    realmVeil.style.opacity=String(Math.max(frame.veil,petalVeil));
    if(petalStorm.active&&petalStorm.root.parent!==activeScene)activeScene.add(petalStorm.root);if(lantern&&lantern.group.parent!==activeScene)activeScene.add(lantern.group);if(scenePass)scenePass.scene=activeScene;
    // After world.update: temporarily mask static draws without taking ownership
    // of chapter, transition, interaction, or authored mesh visibility.
    if(sectorCuller&&!frame.afterlife&&!studies.active&&scene.fog instanceof T.Fog){
      sectorCuller.configure({despawn:scene.fog.far,ceiling:profile.maxDraws,fogNear:scene.fog.near,fogMatchesBackground:scene.background instanceof T.Color&&scene.background.equals(scene.fog.color),protectShadows:profile.shadows});
      sectorCuller.apply(camera);
    }
    if(!studies.active&&profile.bloom&&composer&&host.clientWidth>700)composer.render();else renderer.render(activeScene,camera);
    const now=performance.now(),dt=lastRenderTime?(now-lastRenderTime)/1000:0;lastRenderTime=now;
    diagnostics.sample(dt);
  });
    if(frameCapture){
      const capture=frameCapture;
      frameCapture=undefined;
      capture(readQaFrame(host.dataset.realm==='afterlife'?afterlifeScene:scene,performance.now()-started));
    }
    return result;
  }finally{sectorCuller?.restore();}};
  const previousOnLoad=T.DefaultLoadingManager.onLoad;
  T.DefaultLoadingManager.onLoad=()=>{previousOnLoad?.();dirty=true;scheduleTick();};
  let surfaceState:{width:number;height:number;ratio:number}|undefined;
  const resize=()=>{
    const w=host.clientWidth,h=host.clientHeight;
    // The reading view hides this canvas. Retain its buffers until it has a real viewport again.
    if(!w||!h)return;
    const next=renderProfile({width:w,height:h,dpr:devicePixelRatio,...hints,quality,tier:budget.tier,preset});
    if(next.ratio!==basePixelRatio||next.fps!==profile.fps)pixelMonitor.reset(1);
    basePixelRatio=next.ratio;profile=next;
    if(quality==='auto')profile.ratio=basePixelRatio*pixelMonitor.ratio;
    const restoreShadows=!renderer.shadowMap.enabled&&profile.shadows;renderer.shadowMap.enabled=profile.shadows;
    if(sun.shadow.mapSize.x!==profile.shadowSize){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);sun.shadow.needsUpdate=true;}
    if(restoreShadows){sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;}
    if((w<=700||!profile.bloom)&&composer){composer.dispose();composer=undefined;}else if(profile.bloom&&!bloomDisabled&&!composer&&!loadingComposer)void ensureComposer();
    const surfacePlan=applySurfaceResize(surfaceState,{width:w,height:h,ratio:profile.ratio},{renderer,composer});
    surfaceState=surfacePlan.state;
    host.dataset.canvasBuffer=renderer.domElement.width+'x'+renderer.domElement.height;
    if(surfacePlan.sizeChanged){camera.aspect=w/h;camera.updateProjectionMatrix();if(studies.active)studies.applyCamera(camera);}
    if(surfacePlan.changed||restoreShadows)dirty=true;
    worldCull.detail=profile.detail;applyCrowdScale();worldCull.particles=profile.density.particles;worldOfTheDead.setDetail(profile.detail);
    world.lightLane.setQuality(profile.detail,preset);
    host.dataset.renderProfile=quality;host.dataset.pixelRatio=profile.ratio.toFixed(3);host.dataset.frameLimit=String(profile.fps);host.dataset.adaptiveTier=String(budget.tier);host.dataset.qualityPreset=preset;host.dataset.crowdScale=(profile.density.crowd*drawGuard.scale).toFixed(2);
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
  /** The authored pose with none of the handheld/mobile composition; only scripted shots use it. */
  const applyAuthoredPose=()=>{
    const pose=journeyPose(progress);
    camera.position.fromArray(pose.position);
    target.fromArray(pose.target);
    camera.fov=pose.fov;camera.up.set(0,1,0);
    camera.lookAt(target);camera.updateProjectionMatrix();
    camera.getWorldDirection(forward);
    yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(T.MathUtils.clamp(forward.y,-1,1));
  };
  applyPose();
  /**
   * Cinematic tooling (`?cinematic=1`, see `docs/cinematic-mode.md`).
   *
   * The hidden mode needs three things the visitor-facing API never exposes: the camera's exact
   * pose *after* the frame has been authored (so a shot starts where the last one ended), the
   * sky group the entry threshold used (so a scripted shot is never hidden behind it), and a
   * way to set the authored progress without the mobile framing offsets, which cannot hold an
   * arbitrary pose. Nothing here changes behaviour for a normal visit: `cinema.render` writes
   * straight into the camera and returns; no geometry, lighting or crowd budget is touched.
   */
  const cinema={
    /** The pose the camera actually holds; reading it never moves or resets anything. */
    pose(){
      return {
        position:camera.position.toArray() as [number,number,number],
        target:[target.x,target.y,target.z] as [number,number,number],
        fov:camera.fov,
        realm:underworldExplore?'dead' as const:'living' as const,
        exploring:underworldExplore,
        mode,
      };
    },
    /** Write a scripted pose. Only reachable while a custom driver or this method owns the view. */
    render(position:[number,number,number],look:[number,number,number],fov?:number){
      if(disposed)return false;
      clearCinematic();pendingArrival=false;modeGlide.cancel();
      camera.position.fromArray(position);
      target.fromArray(look);
      camera.fov=T.MathUtils.clamp(Number.isFinite(fov)?fov!:camera.fov,CINEMATIC_CAMERA_LIMITS.fovMin,CINEMATIC_CAMERA_LIMITS.fovMax);
      camera.up.set(0,1,0);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.getWorldDirection(forward);
      yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(T.MathUtils.clamp(forward.y,-1,1));
      host.dataset.cinematicPose='scripted';
      dirty=true;
      return true;
    },
    /**
     * Choose the town's own time of day by moving its authored progress. The light rig, the
     * night sky and the candle halos all read this one value, so a scripted shot gets the
     * dusk or the candle-lit night the visitor already knows — no lighting is duplicated.
     */
    reveal(progressValue:number){
      if(!Number.isFinite(progressValue))return false;
      progress=T.MathUtils.clamp(progressValue,0,1);
      cinematicProgress=true;
      dirty=true;scheduleTick();
      return true;
    },
    /** The entry threshold's own skull and mask, so a scripted shot may stand where they sit. */
    hideThreshold(){
      world.thresholdMask.visible=false;
      world.skull.visible=false;
      dirty=true;
      return true;
    },
    /** Put the town back the way an ordinary visit expects to find it. */
    restore(){
      cinematicProgress=false;
      delete host.dataset.cinematicPose;
      progress=CINEMATIC_CAMERA_LIMITS.restoreProgress;
      mode='guided';
      applyAuthoredPose();
      sky.update(scoreTime??elapsed,motion&&!paused&&!studies.active,progress,frustum,false,renderer.domElement.height,0);
      dirty=true;scheduleTick();
      return true;
    },
  };
  let lastSpatialText='',lastTextLang='',lastGuideVis='';
  const updateLettering=()=>{const place=chapterAt(progress).id,chapter=underworldExplore||(lanternFinale&&lantern&&lantern.state.seconds>15.5)?'underworld':lanternFinale&&lantern&&lantern.state.seconds>9?'farewell':place==='threshold'&&progress>.135?'street':place;const preparationFade=mode==='guided'?preparationDepartureOpacity(progress,preparationStop.progress):1;lettering.update(elapsed,chapter,motion,camera.aspect,camera.position,camera,preparationFade);if(lastSpatialText!==chapter){lastSpatialText=chapter;host.dataset.spatialText=chapter;}const lang=!motion||lettering.age<=12?'en':lettering.age>=14?'es':'transition';if(lastTextLang!==lang){lastTextLang=lang;host.dataset.textLanguage=lang;}};
  timeSetup('Camera, resize and render pipeline setup');
  host.dataset.townMaxUnitMs=longest.toFixed(1);
  host.dataset.townMaxUnitName=namedStep;
  const ready=prepareFirstView({textures:waitForTownTextures(),refresh:()=>{dirty=true;scheduleTick();},prepare:()=>{
    const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()||1);
    const seen=new Set<T.Material>();
    scene.traverse(o=>{if(o instanceof T.Mesh){for(const mat of Array.isArray(o.material)?o.material:[o.material]){
      if(seen.has(mat))continue;
      seen.add(mat);
      for(const val of Object.values(mat)){if(val instanceof T.Texture&&val.anisotropy<maxAniso){val.anisotropy=maxAniso;if(val.image)val.needsUpdate=true;}}
    }}});
    updateFrustum();world.update(scoreTime??elapsed,progress,false,memory,camera.position,worldCull);syncLivingPracticalLights();updateLettering();
  },compile:()=>graphicsBackend==='software'?Promise.resolve():renderer.compileAsync(scene,camera),reveal:()=>{renderFrame();if(openingShown)freeze.hidden=true;host.dataset.startupPhase='town';warmed=true;host.dataset.readyMs=(performance.now()-buildStarted).toFixed(0);flyOverArmed=wantsFlyOver;scheduleTick();warmNearbySign();void warmFirstUseShaders();}});
  // First-use hitches: three.js compiles a material the first time it is drawn, so the
  // cemetery's variants, the Afterlife realm, bloom and the wave-1 lanes would each hitch
  // on first visit. Queue every distinct variant after the entry view is up and warm it in
  // idle slices; three.js' program cache makes anything the entry view already built free.
  // Fire-and-forget by design: it never blocks input, touring, or the first painted frame.
  const shaderWarmup=createShaderWarmup({slice:8,onDone:summary=>{host.dataset.shaderWarm='ready';host.dataset.shaderWarmCount=String(summary.compiled);}});
  let cancelWarmup:(()=>void)|undefined;
  async function warmFirstUseShaders(){
   if(disposed)return;
   // On CPU rendering, compiling the rest of the world competes with the arrival.
   if(graphicsBackend==='software'||preset==='school'){host.dataset.shaderWarm='deferred';return;}
   try{
    shaderWarmup.add(scene);shaderWarmup.add(afterlifeScene);
    host.dataset.shaderWarmQueue=String(shaderWarmup.total);
    host.dataset.shaderWarm='warming';
    // If the idle budget runs out before the queue empties, say so rather than
    // leaving the host stuck on "warming": the variants are still compiled on
    // first use, exactly as before this round.
    cancelWarmup=warmInBackground(shaderWarmup,renderer,camera,{doc:document,slices:64,onExhausted:()=>{host.dataset.shaderWarm='deferred';}});
   }catch{host.dataset.shaderWarm='unavailable';}
  }
  const isTyping=()=>{const el=document.activeElement;return el instanceof HTMLElement && !!el.closest('input,textarea,select,dialog,#visit-tools,[contenteditable]');};
  let onExploreInput:(()=>void)|undefined;
  let escortFollowing=false;
  let underworldExplore=false,interactionBlocked=false,scoreControlled=false;let scoreTime:number|null=null,musicEnergy=0,smoothMusicEnergy=0;
  const ofrendaLayer=document.getElementById('experience')??host;
  const ofrendaPrompt=document.createElement('div');ofrendaPrompt.className='ofrenda-key-prompt';ofrendaPrompt.hidden=true;ofrendaPrompt.dataset.state='away';
  const ofrendaMessage=document.createElement('span');ofrendaMessage.className='ofrenda-key-message';ofrendaMessage.setAttribute('role','status');ofrendaMessage.setAttribute('aria-live','polite');
  const ofrendaAction=document.createElement('button');ofrendaAction.type='button';ofrendaAction.className='ofrenda-key-action';ofrendaAction.setAttribute('aria-keyshortcuts','E');ofrendaAction.setAttribute('aria-label','Light the community ofrenda candles with E');
  ofrendaAction.append(document.createTextNode('Light candles '));const ofrendaKey=document.createElement('kbd');ofrendaKey.className='ofrenda-keycap';ofrendaKey.textContent='E';ofrendaAction.append(ofrendaKey);
  ofrendaPrompt.append(ofrendaMessage,ofrendaAction);ofrendaLayer.append(ofrendaPrompt);
  let lastOfrendaPromptState='away';
  const syncOfrendaPrompt=()=>{
    const eligible=visible&&!paused&&!interactionBlocked&&!underworldExplore&&mode==='explore'&&!studies.active&&livingRoot.visible;
    const state=eligible?world.ofrendaStatus(camera.position):'away';
    ofrendaPrompt.hidden=state==='away';ofrendaPrompt.dataset.state=state;ofrendaAction.hidden=state!=='ready';
    if(state!==lastOfrendaPromptState){
      lastOfrendaPromptState=state;
      if(state==='ready')ofrendaMessage.textContent='Nearby: community ofrenda. Press E or select Light candles.';
      else if(state==='lit')ofrendaMessage.textContent='The community ofrenda candles are lit.';
    }
  };
  const lightNearbyOfrenda=()=>{
    if(!visible||paused||interactionBlocked||studies.active||underworldExplore||mode!=='explore'||!livingRoot.visible)return false;
    const result=world.lightOfrenda(camera.position);if(!result)return false;
    if(result==='lit')world.triggerInteraction('candle',camera.position);
    onExploreInput?.();lastOfrendaPromptState='lit';ofrendaMessage.textContent=result==='lit'?'You lit the community ofrenda candles.':'The community ofrenda is already glowing.';
    dirty=true;syncOfrendaPrompt();scheduleTick();return true;
  };
  ofrendaAction.addEventListener('click',lightNearbyOfrenda);
  // A small original spirit guide leads the optional aerial circuit.
  const flightGuide=new T.Group();flightGuide.name='Flying spirit guide';flightGuide.visible=false;
  const guideBody=new T.Mesh(new T.SphereGeometry(.42,12,8),new T.MeshStandardMaterial({color:'#39bdb1',roughness:.7}));guideBody.scale.set(.85,.7,1.4);flightGuide.add(guideBody);
  const guideHead=new T.Mesh(new T.SphereGeometry(.25,10,8),new T.MeshStandardMaterial({color:'#f6b951',roughness:.7}));guideHead.position.set(0,.17,-.52);flightGuide.add(guideHead);
  const earGeometry=new T.ConeGeometry(.10,.35,6);for(const side of [-1,1]){const ear=new T.Mesh(earGeometry,guideHead.material);ear.position.set(side*.16,.43,-.53);ear.rotation.z=side*-.25;flightGuide.add(ear);}const tail=new T.Mesh(new T.ConeGeometry(.14,.7,7),guideHead.material);tail.position.set(0,.12,.8);tail.rotation.x=Math.PI/2;flightGuide.add(tail);flightGuide.scale.setScalar(.7);
  const wingMaterial=new T.MeshBasicMaterial({color:'#ed70b3',side:T.DoubleSide});
  const flightWings=[-1,1].map(side=>{const pivot=new T.Group();pivot.position.set(side*.28,.1,0);const wing=new T.Mesh(new T.ConeGeometry(.4,1.5,4),wingMaterial);wing.rotation.z=side*Math.PI/2;wing.position.x=side*.7;pivot.add(wing);flightGuide.add(pivot);return pivot;});
  afterlifeScene.add(flightGuide);
  let skyFlight:{clock:ReturnType<typeof createCrossingClock>;paused:boolean;position:T.Vector3;rotation:T.Quaternion;fov:number}|undefined;
  const flightRunning=()=>!!skyFlight&&!skyFlight.paused&&visible&&!paused&&motion;
  const stopSkyFlight=(restore=true)=>{if(!skyFlight)return;const saved=skyFlight;skyFlight=undefined;flightGuide.visible=false;clearInput();if(restore&&underworldExplore){camera.position.copy(saved.position);camera.quaternion.copy(saved.rotation);camera.fov=saved.fov;camera.updateProjectionMatrix();camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);}delete host.dataset.skyFlight;delete host.dataset.skyFlightProgress;dirty=true;scheduleTick();};

  const keydown=(e:KeyboardEvent)=>{
    // The fly-over is skippable with any key at all, before anything else reads it.
    if(vistaFlight!==null&&!isTyping()&&flightKeyCancels(e.key)){e.preventDefault();landVistaFlyOver();return;}
    if(interactionBlocked||studies.active||(mode!=='explore'&&!underworldExplore)||paused||isTyping()||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key.toLowerCase()==='e'){if(!e.repeat&&lightNearbyOfrenda())e.preventDefault();return;}
    if(e.key==='Shift')keyboardRunning=true;
    const key=walkingKey(e.key);if(key){escortFollowing=false;onExploreInput?.();e.preventDefault();keys.add(key);}
  };
  const keyup=(e:KeyboardEvent)=>{if(e.key==='Shift')keyboardRunning=false;const key=walkingKey(e.key);if(key)keys.delete(key);};
  const gait=createGait();let keyboardRunning=false,padRunning=false;
  const isRunning=()=>keyboardRunning||padRunning;
  const releaseControls=()=>{keys.clear();touch.forward=touch.turn=0;drag=null;keyboardRunning=false;padRunning=false;gait.forward=gait.strafe=0;};
  const clearInput=()=>{escortFollowing=false;releaseControls();};
  const pointerdown=(e:PointerEvent)=>{if(vistaFlight!==null){e.preventDefault();landVistaFlyOver();return;}if(interactionBlocked||studies.active||paused||(mode!=='explore'&&!underworldExplore)||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{renderer.domElement.setPointerCapture(e.pointerId);}catch{}};
  const pointermove=(e:PointerEvent)=>{if(!drag||drag.id!==e.pointerId||paused)return;if(e.clientX!==drag.x||e.clientY!==drag.y){escortFollowing=false;cinematic.interrupt();modeGlide.interrupt();stopVistaOrbit();onExploreInput?.();}yaw-=(e.clientX-drag.x)*.0044;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.0034,-.78,.72);drag.x=e.clientX;drag.y=e.clientY;};
  const pointerup=(e:PointerEvent)=>{if(drag&&e.pointerId===drag.id)drag=null;};
  const exploreWheel=(e:WheelEvent)=>{if(interactionBlocked||studies.active||paused||(mode!=='explore'&&!underworldExplore))return;e.preventDefault();camera.fov=T.MathUtils.clamp(camera.fov+e.deltaY*.02,36,72);camera.updateProjectionMatrix();dirty=true;scheduleTick();};
  const lost=(e:Event)=>{e.preventDefault();paused=true;cancelTick();onError('The 3D view paused. Reload to restore it, or continue with the reading view.');};
  const visibility=()=>{visible=!document.hidden;crossingClock?.setRunning(visible&&!paused&&motion&&!scoreControlled,performance.now());skyFlight?.clock.setRunning(flightRunning(),performance.now());escortClock?.setRunning(escortRunning(),performance.now());if(!visible){cancelTick();releaseControls();studies.pauseWalk();}else{dirty=true;scheduleTick();}lantern?.timeline.paused(lanternFinale||!visible||paused||!motion||scoreControlled);};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',releaseControls);document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointermove',pointermove);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('pointercancel',pointerup);renderer.domElement.addEventListener('lostpointercapture',pointerup);renderer.domElement.addEventListener('wheel',exploreWheel,{passive:false});renderer.domElement.addEventListener('webglcontextlost',lost);
  let onFrame:((camera:T.PerspectiveCamera)=>void)|undefined;
  let customCameraDriver:((dt:number,elapsed:number,camera:T.PerspectiveCamera)=>boolean)|null=null;
  let navigationFocus:T.Vector3|null=null;
  let lantern:ReturnType<typeof createLantern>|undefined,lanternProgress=0,lanternGiven=false;
  // While exploring, the visitor's lantern waits beside the path so it never hides Abuela; once given, she holds it.
  const parkLantern=()=>{if(!lantern)return;lantern.group.visible=escortProgress<=.02&&!lanternGiven;lantern.group.position.set(59.15,83.15,-102.3);lantern.group.scale.setScalar(.4);lantern.group.rotation.y=0;};
  let lanternFinale=false,finaleNotified=false,onFinaleComplete:(()=>void)|undefined;
  let crossingClock:ReturnType<typeof createCrossingClock>|undefined;
  let escortProgress=0,escortAnimating=false;
  let escortClock:ReturnType<typeof createEscortClock>|undefined;
  const escortRunning=()=>escortAnimating&&underworldExplore&&visible&&!paused&&motion&&!studies.active;
  const stopEscortWalk=()=>{escortClock=undefined;escortAnimating=false;escortFollowing=false;};
  const theatreBounds=createTheatreViewBounds();
  const finaleOrigin=new T.Vector3(),finaleLook=new T.Vector3(),followPosition=new T.Vector3();
  let statsTime=0,statsFrames=0;
  // Camera-wall recovery: if the camera ends up inside a walking collider (e.g. pushed
  // into a wall on Lantern Street), track consecutive stuck frames and recover by moving
  // to the nearest free spot on the same floor.
  let wallStuckFrames=0;
  // `?perf=1` (and the older `?stats`) show a live readout for checking real devices:
  // frame rate with a frame-time graph, draw calls, triangles and the active quality.
  const overlay=perfRequested(location.search)||new URLSearchParams(location.search).has('stats')?createPerfOverlay():undefined;
  const statsPanel=overlay?.enabled?document.createElement('div'):undefined;
  // Opt-in cinematic intro for Free Roam: `?flyover`. Same convention as `?stats`
  // and `?auditRoute` — an explicit request, so an ordinary visit is untouched and
  // the entry flow in main.ts never has to know this exists.
  const wantsFlyOver=new URLSearchParams(location.search).has('flyover');
  if(statsPanel){statsPanel.className='world-stats';statsPanel.setAttribute('aria-hidden','true');statsPanel.style.cssText='position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:2147483000;font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#ffe9b8;background:rgba(10,8,20,.78);padding:5px 10px;border-radius:6px;white-space:pre;pointer-events:none';document.body.append(statsPanel);}
  let classEncounterFrame:{quaternion:T.Quaternion;fov:number}|undefined;
  function copyFrameToFreeze(){
    const {width,height}=renderer.domElement;
    if(freeze.width!==width)freeze.width=width;
    if(freeze.height!==height)freeze.height=height;
    const context=freeze.getContext('2d');
    context?.clearRect(0,0,width,height);
    context?.drawImage(renderer.domElement,0,0);
  }
  function tick(now:number) {
    request=0;if(disposed||paused||!visible)return;scheduleTick();
    if(!frameGate.due(now,profile.fps))return;
    const rawDt=last?(now-last)/1000:0,dt=Math.min(rawDt,.05);last=now;if(!warmed)return;
    const footstepIntent=mode==='explore'&&!paused&&!studies.active&&!customCameraDriver&&!scoreControlled&&(keys.has('w')||keys.has('s')||keys.has('ArrowUp')||keys.has('ArrowDown')||keys.has('a')||keys.has('d')||touch.forward!==0);
    footstepFrameStart.copy(camera.position);

    if(motion)elapsed+=dt;
    rallyFireworks?.update(elapsed,motion&&!paused&&!studies.active);
    smoothMusicEnergy=motion?T.MathUtils.lerp(smoothMusicEnergy,musicEnergy,.16):0;worldOfTheDead.setMusicEnergy(smoothMusicEnergy);
    // Hero glow breathing: one shared beat follower drives pools, shafts, lane sprites and flame halos.
    world.setBreath(musicBreath.update(elapsed,smoothMusicEnergy));
    if(studies.active)studies.applyCamera(camera);
    else if(customCameraDriver?.(dt,elapsed,camera)){
      if(underworldExplore){
        (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
        (afterlifeScene.fog as T.FogExp2).density=.0016;(afterlifeScene.fog as T.FogExp2).color.copy(finalFogColor);
        parkLantern();
        worldOfTheDead.setVisible(true);
        worldOfTheDead.setEscortProgress(1);
        updateFrustum();
        worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position,1,frustum,elapsed);
      }else{
        worldOfTheDead.setVisible(false);
        (scene.fog as T.FogExp2).density=.0038;
      }
      dirty=true;
    }
    else if(underworldExplore){
      if(escortAnimating&&motion)escortProgress=escortClock?.sample(now)??escortProgress;
      const seatedSeconds=escortProgress>=1 ? escortClock?.seatedSeconds(now)??operaSeatRevealDuration : 0;
      if(escortFollowing&&motion){
        const pose=escortFollowPose(escortProgress);
        camera.position.fromArray(pose.position);
        if(escortProgress>=1){
          const reveal=operaSeatReveal(seatedSeconds);
          target.fromArray(reveal.look);
          if(camera.fov!==reveal.fov){camera.fov=reveal.fov;camera.updateProjectionMatrix();}
        }else target.fromArray(pose.look);
        camera.lookAt(target);
        camera.getWorldDirection(forward);
        yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      }
      if(escortProgress>=1&&(!escortFollowing||seatedSeconds>=operaSeatRevealDuration)){
        escortAnimating=false;escortFollowing=false;escortClock=undefined;
      }
      if(skyFlight){
        const seconds=skyFlight.clock.sample(now);
        if(seconds>=afterlifeFlightDuration){stopSkyFlight();}
        else if(!skyFlight.paused){const pose=afterlifeFlightPose(seconds);camera.position.fromArray(pose.position);target.fromArray(pose.look);camera.lookAt(target);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);host.dataset.skyFlightProgress=String(Math.round(pose.progress*100));}
        else {yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.4;pitch=T.MathUtils.clamp(pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt,-.78,.72);camera.rotation.set(pitch,yaw,0,'YXZ');}
        if(skyFlight){flightGuide.scale.setScalar(.7*Math.min(1,camera.aspect/.75));flightGuide.position.set(0,-1.0,-3.6).applyQuaternion(camera.quaternion).add(camera.position);flightGuide.quaternion.copy(camera.quaternion);flightWings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(skyFlight!.paused?0:Math.sin(seconds*5)*.35);});}
      }else{
      const stride=easeWalk(gait,Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))+touch.forward,Number(keys.has('d'))-Number(keys.has('a')),dt,isRunning()),walk=stride.forward,strafe=stride.strafe;
      const turning=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))+touch.turn);
      if(walk||strafe||turning){cinematic.interrupt();modeGlide.interrupt();stopVistaOrbit();}
      yaw+=turning*dt*1.85;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      direction.copy(forward).multiplyScalar(walk).addScaledVector(right,strafe);
      if(direction.lengthSq()>0){
        direction.multiplyScalar(dt*3.6);if(direction.lengthSq()>.04)direction.setLength(.2);
        const tb=worldOfTheDead.terraceBounds,pb=worldOfTheDead.plazaBounds,plazaRadius=pb.radius-.55;
        const curX=camera.position.x,curZ=camera.position.z,prevLocalY=camera.position.y-UNDERWORLD_EYE_Y;
        const groundObstacles=(tx:number,tz:number)=>{
          let nx=tx,nz=tz;
          const pushOutAABB=(minX:number,maxX:number,minZ:number,maxZ:number)=>{
            if(nx>minX&&nx<maxX&&nz>minZ&&nz<maxZ){
              const dxMin=nx-minX,dxMax=maxX-nx,dzMin=nz-minZ,dzMax=maxZ-nz;
              const m=Math.min(dxMin,dxMax,dzMin,dzMax);
              if(m===dxMin)nx=minX;else if(m===dxMax)nx=maxX;else if(m===dzMin)nz=minZ;else nz=maxZ;
            }
          };
          for(const person of worldOfTheDead.npcSpaces()){
            if(Math.abs(person.y-(UNDERWORLD_Y+prevLocalY))>2.2)continue;
            const dx=nx-person.x,dz=nz-person.z,distance=Math.hypot(dx,dz),space=person.radius+.30;
            if(distance<space){const directionX=distance>.001?dx/distance:1,directionZ=distance>.001?dz/distance:0;nx=person.x+directionX*space;nz=person.z+directionZ*space;}
          }
          if(prevLocalY<2.2){
            pushOutAABB(60.97,64.23,-107.6,-105.6);
            for(const [x0,x1,z0,z1] of worldOfTheDead.theatreSolids)pushOutAABB(x0-.30,x1+.30,z0-.30,z1+.30);
            for(const s of worldOfTheDead.districtSolids)pushOutAABB(s.x0-.28,s.x1+.28,s.z0-.28,s.z1+.28);
          }
          return [nx,nz] as const;
        };
        const [nx,nz]=groundObstacles(curX+direction.x,curZ+direction.z);
        const resolveUpper=(tx:number,tz:number):[number,number,number]|null=>{
          if(operaUpperWalkable(tx,tz,prevLocalY)){
            const localY=operaLocalFloorAt(tx,tz,prevLocalY);
            if(localY!==null&&Math.abs(localY-prevLocalY)<=1.6)return [tx,UNDERWORLD_EYE_Y+localY,tz];
          }
          return null;
        };
        const resolveGround=(tx:number,tz:number,anyHeight=false):[number,number,number]|null=>{
          if(!anyHeight&&prevLocalY>2.2)return null;
          const onTheatre=worldOfTheDead.theatreSupport.some(([x0,x1,z0,z1])=>tx>=x0&&tx<=x1&&tz>=z0&&tz<=z1);
          const onDistrict=worldOfTheDead.districtFloors.some(r=>tx>=r.x0&&tx<=r.x1&&tz>=r.z0&&tz<=r.z1);
          const dist=Math.hypot(tx-tb.x,tz-tb.z),distPlaza=Math.hypot(tx-pb.x,tz-pb.z);
          const onPromenade=Math.abs(tx-58)<=3.2&&tz<=-109.5&&tz>=-117.5;
          if(onTheatre||onDistrict||dist<=tb.radius||onPromenade||distPlaza<=plazaRadius){
            const eyeY=onTheatre?UNDERWORLD_EYE_Y+operaParterreFloorAt(tx,tz):onDistrict?UNDERWORLD_Y+0.055+1.75:tb.floorY;
            return [tx,eyeY,tz];
          }
          return null;
        };
        const stepTo=(tx:number,tz:number)=>resolveUpper(tx,tz)??resolveGround(tx,tz);
        const moved=stepTo(nx,nz)??stepTo(nx,curZ)??stepTo(curX,nz);
        if(moved){
          camera.position.set(moved[0],moved[1],moved[2]);
        }else if(prevLocalY>2.2){
          const fx=curX+direction.x,fz=curZ+direction.z;
          const ground=resolveGround(fx,fz,true);
          const flyY=camera.position.y+Math.sin(pitch)*walk*dt*3.8;
          if(ground&&flyY<=ground[1]+0.4){
            camera.position.set(ground[0],ground[1],ground[2]);
          }else{
            const minY=ground?ground[1]:UNDERWORLD_EYE_Y;
            camera.position.set(fx,T.MathUtils.clamp(flyY,minY,148),fz);
          }
        }else if(prevLocalY<=2.2){
          const dist=Math.hypot(nx-tb.x,nz-tb.z),distPlaza=Math.hypot(nx-pb.x,nz-pb.z);
          if(nz<-115.5&&curX>=48&&curX<=68)camera.position.set(pb.x+(nx-pb.x)/(distPlaza||1)*plazaRadius,pb.floorY,pb.z+(nz-pb.z)/(distPlaza||1)*plazaRadius);
          else if(nz<-111&&curX>=54&&curX<=62)camera.position.set(T.MathUtils.clamp(nx,54.8,61.2),tb.floorY,nz);
          else if(dist<=tb.radius+1.2&&curX>=48&&curX<=68&&curZ>=-115)camera.position.set(tb.x+(nx-tb.x)/(dist||1)*tb.radius,tb.floorY,tb.z+(nz-tb.z)/(dist||1)*tb.radius);
        }
      }
      camera.rotation.set(pitch,yaw,0,'YXZ');
      }
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      (afterlifeScene.fog as T.FogExp2).density=.0016;(afterlifeScene.fog as T.FogExp2).color.copy(finalFogColor);
      parkLantern();
      worldOfTheDead.setVisible(true);
      worldOfTheDead.setEscortProgress(escortProgress);
      updateFrustum();
      worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position,escortProgress,frustum,elapsed);
    }
    else if(mode==='guided')applyPose();
    else {
      const stride=easeWalk(gait,Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))+touch.forward,Number(keys.has('d'))-Number(keys.has('a')),dt,isRunning()),walk=stride.forward,strafe=stride.strafe;
      const turning=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))+touch.turn);
      if(walk||strafe||turning){cinematic.interrupt();modeGlide.interrupt();stopVistaOrbit();}
      yaw+=turning*dt*1.85;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
      direction.copy(forward).multiplyScalar(walk).addScaledVector(right,strafe);
      const preWalkEye=camera.position.y;
      if(direction.lengthSq()>0){
        direction.multiplyScalar(dt*2.35);
        // Hurried or low-frame-rate steps are resolved in short pieces so they cannot skip past a thin wall.
        const pieces=walkSubsteps(direction.length());direction.divideScalar(pieces);
        for(let piece=0;piece<pieces;piece++){
          const proposed=[camera.position.x+direction.x,camera.position.y,camera.position.z+direction.z];
          const bounded=resolveWalk(proposed,camera.position.toArray(),walkingColliders);camera.position.fromArray(bounded);
        }
      }
      // Camera-wall recovery: if stuck inside a collider for several frames, move to
      // the nearest free spot on the same floor (e.g. Lantern Street wall probe).
      // Use preWalkEye so recovery keeps the current floor even if resolveWalk
      // snapped eye height down (e.g. Playroom upper floor -> street level).
      if(blockedAt(camera.position.x,camera.position.z,walkingColliders,.24,preWalkEye)){
        wallStuckFrames++;
        if(wallStuckFrames>=5){
          const recovered=recoverFromWall(camera.position.x,camera.position.z,preWalkEye,walkingColliders);
          if(recovered)camera.position.set(recovered[0],preWalkEye,recovered[2]);
          wallStuckFrames=0;
        }
      }else wallStuckFrames=0;
      camera.rotation.set(pitch,yaw,0,'YXZ');
    }
    if(footstepIntent){
      const distance=Math.hypot(camera.position.x-footstepFrameStart.x,camera.position.z-footstepFrameStart.z);
      if(distance>.001)footsteps.step(distance,footstepSurfaceAt(camera.position,!!worldCull.inRoom));
    }else footsteps.reset();
    if(lantern&&!underworldExplore){
      if(Math.abs(progress-lanternProgress)>.015&&!lanternFinale){lantern.dispose();lantern=undefined;}
      else if(lanternFinale){
        if(!scoreControlled&&crossingClock)lantern.timeline.time(crossingClock.sample(now),false);
        const frame=underworldArrivalFrame(lantern.state.seconds);
        escortProgress=frame.escort;
        worldOfTheDead.setVisible(true);
        lantern.group.visible=frame.escort<.015;
        lantern.group.position.fromArray(frame.lantern);
        lantern.group.scale.setScalar(1);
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
        updateFrustum();
        worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,frame.receive,frame.worldReveal,frame.portalPulse,frame.horizonReveal,camera.position,frame.escort,frustum,elapsed);
        // The finale swaps the realm at 9.5 s: close the petals over that same
        // instant, then let them blow clear of the new city.
        if(lantern.state.seconds>=9.5&&!petalStormFired)startPetalStorm();
        host.dataset.finale=lantern.state.seconds.toFixed(1);
        host.dataset.worldOfTheDead=frame.escort>.85?'concert':frame.escort>.05?'escort':frame.receive>.9?'received':frame.horizonReveal>.05?'crossing':'portal';
        if(lantern.timeline.progress()===1&&!finaleNotified){finaleNotified=true;onFinaleComplete?.();}
      }
      else {camera.getWorldDirection(direction);target.copy(camera.position).addScaledVector(direction,8);target.lerp(lantern.group.position,lantern.state.attention*.94);camera.lookAt(target);if(lantern.timeline.progress()===1){lantern.dispose();lantern=undefined;}}
    }
    // A settled authored pose must never be interpreted while a lane offset is
    // still baked from the previous frame.
    if(cinematicWeight>0)clearCinematic();
    if(studies.update(camera,dt))dirty=true;
    if(levels?.update(camera))dirty=true;
    camera.getWorldDirection(forward);
    const effectiveProgress=customCameraDriver&&!cinematicProgress?Math.max(progress,.55):progress;
    const viewNear=(studies.active||(!customCameraDriver&&progress<=.21&&mode==='guided'&&!lanternFinale&&!underworldExplore))?.045:.08;
    const viewFar=(studies.active||lanternFinale||underworldExplore||(customCameraDriver&&camera.position.y>11))?950:customCameraDriver?Math.max(150,interiorViewDistance(camera.position.toArray(),forward.toArray(),camera.aspect,camera.fov)):interiorViewDistance(camera.position.toArray(),forward.toArray(),camera.aspect,camera.fov);
    if(camera.far!==viewFar||camera.near!==viewNear){camera.near=viewNear;camera.far=viewFar;camera.updateProjectionMatrix();dirty=true;}
    // The fly-over owns the camera outright while it plays: it is a shot, not a nudge.
    let vistaClaimed=false;
    if(vistaFlight!==null){
      if(!vistaStage()){stopVistaFlyOver();}
      else{
        const frame=flyOverFrame(vistaFlight,FLY_OVER.seconds);
        vistaFlight+=dt;
        camera.position.set(frame.position[0],frame.position[1],frame.position[2]);
        target.set(frame.target[0],frame.target[1],frame.target[2]);
        camera.fov=frame.fov;camera.updateProjectionMatrix();
        camera.lookAt(target);
        camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
        authoredPosition.copy(camera.position);worldMoved=true;laneStill=0;stopVistaOrbit();
        host.dataset.cameraFlight=frame.progress.toFixed(2);
        dirty=true;vistaClaimed=true;
        if(frame.landed)stopVistaFlyOver();
      }
    }
    // A landmark orbit is a small drift around the pose the visitor already chose.
    // It is measured from a home pose captured once, never added to the previous
    // frame's offset, so it cannot creep away from the landmark it belongs to.
    if(!vistaClaimed&&vistaOrbit){
      const orbitIdle=keys.size===0&&!drag&&!touch.forward&&!touch.turn&&Math.abs(gait.forward)<.02&&Math.abs(gait.strafe)<.02;
      vistaOrbitIdle=orbitIdle?vistaOrbitIdle+dt:0;
      if(!vistaStage()||mode!=='explore'||vistaOrbitIdle<=0||!vistaOrbitHome){stopVistaOrbit();}
      else{
        const offset=orbitFrame(vistaOrbit,vistaOrbitTime);
        vistaOrbitTime+=dt;
        camera.position.set(
          vistaOrbitHome.position[0]+offset.x,
          vistaOrbitHome.position[1]+offset.y,
          vistaOrbitHome.position[2]+offset.z);
        camera.fov=T.MathUtils.clamp(vistaOrbitHome.fov+offset.fov,camera.near+.5,120);camera.updateProjectionMatrix();
        const anchorTarget=vistaOrbit.anchor.target;
        target.set(anchorTarget[0],anchorTarget[1],anchorTarget[2]);
        camera.lookAt(target);
        camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
        authoredPosition.copy(camera.position);worldMoved=true;
        host.dataset.cameraVista=vistaOrbit.id;
        dirty=true;vistaClaimed=true;
      }
    }
    const changed=!camera.position.equals(renderedPosition)||!camera.quaternion.equals(renderedRotation)||camera.fov!==lastFov||camera.aspect!==lastAspect;
    const renderDt=lastRendered?(now-lastRendered)/1000:0;
    // A mode glide is driven by the visitor changing modes, so it only plays on
    // the living side and never while a reading view, finale or pause owns the view.
    const glideSample=modeGlide.active&&!underworldExplore&&!lanternFinale&&!paused&&!studies.active?modeGlide.blend(dt):null;
    if(glideSample){
      if(glideSample.active){
        camera.position.fromArray(glideSample.position);
        target.fromArray(glideSample.target);
        camera.fov=glideSample.fov;camera.updateProjectionMatrix();
        camera.lookAt(target);
        camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
        authoredPosition.copy(camera.position);worldMoved=true;laneStill=0;
      }
      dirty=true;
    }
    let cinematicApplied=false;
    if(!vistaClaimed&&!glideSample&&!studies.active&&!paused&&!lanternFinale){
      // The authored camera either moved this frame (rail, walk, door, jump) or settled.
      worldMoved=!camera.position.equals(authoredPosition);
      authoredPosition.copy(camera.position);
      laneFreeRoam=underworldExplore?(mode==='explore'&&!escortFollowing&&!skyFlight):(mode==='explore'&&!customCameraDriver);
      const inputIdle=keys.size===0&&!drag&&!touch.forward&&!touch.turn&&Math.abs(gait.forward)<.02&&Math.abs(gait.strafe)<.02;
      laneStill=laneFreeRoam&&inputIdle&&!worldMoved?laneStill+dt:0;
      // `?flyover`: play the intro once, as soon as Free Roam really owns the camera.
      if(flyOverArmed&&worldMoved===false&&vistaStage()&&vistaFlight===null){
        flyOverArmed=false;
        if(startVistaFlight())dirty=true;
      }
      // Standing still at one of the three landmarks earns a slow orbit. It is
      // chosen from where the visitor already stands, never a cut elsewhere.
      if(landmarkOrbits&&!underworldExplore&&mode==='explore'&&laneStill>2.6&&!vistaOrbit){
        const near=nearbyVista(camera.position.toArray());
        if(near){
          vistaOrbit=near;vistaOrbitTime=0;vistaOrbitIdle=laneStill;
          vistaOrbitHome={position:camera.position.toArray(),target:target.toArray(),fov:camera.fov};
        }
      }
      // A tour says "we have arrived" in main.ts; the move starts on the first
      // settled frame so it always decorates the destination, never the journey.
      if(pendingArrival&&!worldMoved){
        pendingArrival=false;
        if(cinematic.arrive(arrivalTurn,{motion,tier:budget.tier,scale:arrivalScale}))arrivalTurn=-arrivalTurn;
      }
      cinematicApplied=applyCinematic(cinematicRigUpdate(dt))===true;
      const laneState=cinematic.phase==='arrival'?'arrival':cinematic.phase==='off'?'off':'idle';
      if(host.dataset.cameraCinematic!==laneState)host.dataset.cameraCinematic=laneState;
    } else if(cinematicWeight>0)clearCinematic();
    // One honest answer to "who owns the camera right now", published for QA and
    // for the tour layer, so a stop can never be left without an owner.
    cameraArbiter.force(cameraOwnerOf(),'frame');
    if(!dirty&&(!motion||studies.active)&&!changed){if(cinematicApplied)clearCinematic();drawGuard.sample(renderDt,0);return;}
    if(budget.sample(renderDt,{quality,active:motion&&!studies.active,fps:profile.fps}))resize();
    // WAVE 4 — the fine control under the tier system: nudge the pixel ratio a few
    // percent from a median frame time. Never on an explicit quality, and never while
    // the visitor is reading the studies panel (that is not a representative load).
    if(quality==='auto'&&!studies.active&&!cinematicWeight){
      const pixel=pixelMonitor.sample(renderDt,{active:motion,fps:profile.fps});
      if(pixel.changed){
        profile.ratio=basePixelRatio*pixel.ratio;
        surfaceState=applySurfaceResize(surfaceState,{width:host.clientWidth,height:host.clientHeight,ratio:profile.ratio},{renderer,composer}).state;
        host.dataset.canvasBuffer=renderer.domElement.width+'x'+renderer.domElement.height;
        host.dataset.pixelRatio=profile.ratio.toFixed(3);host.dataset.pixelMonitor=String(Math.round(pixel.ratio*1000)/1000);
      }
    }
    updateFrustum();
    livingRoot.visible=!underworldExplore&&!(lanternFinale&&lantern&&lantern.state.seconds>=9.5);
    // Lane 15 recovery: tick only active realms/rooms. Inactive realms receive
    // zero routine per-frame updates regardless of what is registered.
    lifecycle.setActive('living realm',livingRoot.visible);
    lifecycle.setActive('afterlife realm',!livingRoot.visible&&worldOfTheDead.loaded);
    lifecycle.setActive('flame halos',livingRoot.visible);
    lifecycle.setActive('light pool',livingRoot.visible);
    lifecycle.setActive('night sky',!livingRoot.visible&&worldOfTheDead.loaded);
    lifecycle.updateActive(elapsed,renderDt);
    updateCharacterLife(elapsed,motion&&!paused&&!studies.active,livingRoot.visible?scene:afterlifeScene);
    if(livingRoot.visible)farVista.update(elapsed,renderer.domElement.height);
    if(livingRoot.visible){skyline.setFreeRoam(mode==='explore');skyline.update(elapsed);}
    let moodNightMix=0;
    if(livingRoot.visible&&!lanternFinale){
      const moodProgress=mode==='explore'?T.MathUtils.smoothstep(elapsed%420,0,360):effectiveProgress;
      const nightMix=applyLivingMood(hemi,sun,scene.fog as T.FogExp2,moodProgress,smoothMusicEnergy);
      moodNightMix=nightMix;
      setLivingMoodEffects(nightMix);
      livingHalos.setStrength(livingHaloStrength(nightMix)*musicBreath.value);
    }
    publishWorldNightMix(moodNightMix);
    if(livingRoot.visible){world.update(scoreTime??elapsed,effectiveProgress,motion&&!paused&&!studies.active,memory,camera.position,worldCull,elapsed);if(navigationFocus)world.prepareNavigation(navigationFocus);guide?.update(elapsed,motion&&!studies.active,chapterAt(effectiveProgress).id,camera.position);sky.update(scoreTime??elapsed,motion&&!studies.active,effectiveProgress,frustum,worldCull.inRoom,renderer.domElement.height,moodNightMix);if(!customCameraDriver)updateLettering();}const gVis=String(livingRoot.visible&&!!guide?.visible);if(lastGuideVis!==gVis){lastGuideVis=gVis;host.dataset.guideVisible=gVis;}
    // Clamp the camera above the scenery so it never drops below ground
    // (seen in Playroom, Lantern Street after disc inspector, pad collapse,
    // district jump). Only clamp in the living realm, never in the underworld
    // or during scripted flights where low altitude is intended.
    if(!underworldExplore&&!skyFlight&&!vistaFlight&&!customCameraDriver&&camera.position.y<0.15){
      camera.position.y=0.15;camera.updateProjectionMatrix();dirty=true;
    }
    // Step the storm with the final camera pose so the petals wrap the lens,
    // not the authored pose the lane may have just offset.
    // The world simulation caps `dt` to keep movement stable after a stall.
    // The brief transition veil must still follow wall time, or a slow renderer
    // can stretch a one-second crossing into many seconds of obscured scenery.
    const petalFrame=petalStorm.active?petalStorm.step(Math.max(0,rawDt),camera):undefined;
    petalVeil=petalFrame?petalFrame.opacity*.72:0;
    const petalState=petalStorm.active?'swirling':'off';
    if(lastPetalState!==petalState){lastPetalState=petalState;host.dataset.petalStorm=petalState;}
    try{renderFrame();renderErrorStreak=0;if(renderFailed){renderFailed=false;host.dataset.renderError='false';onRenderError?.('Render recovered — the 3D view is back.');}}
    catch(error){renderErrorStreak++;if(renderErrorStreak>=MAX_CONSECUTIVE_RENDER_ERRORS&&!renderFailed){renderFailed=true;cancelTick();host.dataset.renderError='true';onRenderError?.('The 3D view stopped after repeated render errors. Try Retry 3D or open Data / Files to keep visiting without 3D.');console.error('Render loop error',error);}else{console.error('Render frame error',error);}}
    if(drawGuard.sample(renderDt,renderer.info.render.calls)){applyCrowdScale();host.dataset.crowdScale=(worldCull.crowd??1).toFixed(2);dirty=true;scheduleTick();}
    dirty=false;lastRendered=now;renderFrames++;renderedPosition.copy(camera.position);renderedRotation.copy(camera.quaternion);lastFov=camera.fov;lastAspect=camera.aspect;
    if(cinematicApplied)clearCinematic();
    statsTime+=renderDt;statsFrames++;
    overlay?.frame(renderDt,{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0,preset,quality,tier:budget.tier,ratio:profile.ratio,width:renderer.domElement.width,height:renderer.domElement.height,realm:livingRoot.visible?'living':'afterlife',fpsLimit:profile.fps,shaders:shaderWarmup.done?undefined:`${shaderWarmup.pending}/${shaderWarmup.total}`,note:profile.shadows?'shadows':''});
    if(!motion||statsTime>(statsPanel?.5:2)){const fps=Math.round(statsFrames/(statsTime||1));host.dataset.renderFrames=String(renderFrames);host.dataset.fps=String(fps);host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);if(statsPanel)statsPanel.textContent=`${fps} fps (limit ${profile.fps}) · ${renderer.info.render.calls} draws · ${(renderer.info.render.triangles/1000).toFixed(0)}k triangles\n${preset} preset · ${quality} quality · tier ${budget.tier} · ×${profile.ratio.toFixed(2)} pixels · detail ${profile.detail.toFixed(2)}${profile.shadows?' · shadows':''}${profile.bloom&&composer?' · glow':''}`;statsTime=statsFrames=0;}
    onFrame?.(camera);
    if(!worldMoved)warmNearbySign();
  }
  return {
    ready,
    get skyFlightActive(){return !!skyFlight;},
    get skyFlightPaused(){return !!skyFlight?.paused;},
    isPaused(){return paused;},
    startSkyFlight(){if(!underworldExplore||!motion||skyFlight||paused||studies.active)return false;if(cinematicWeight>0)clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();clearInput();skyFlight={clock:createCrossingClock(afterlifeFlightDuration,performance.now(),true),paused:false,position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov};stopEscortWalk();flightGuide.visible=true;host.dataset.skyFlight='playing';dirty=true;scheduleTick();return true;},
    pauseSkyFlight(value:boolean){if(!skyFlight)return;skyFlight.paused=value;skyFlight.clock.setRunning(flightRunning(),performance.now());host.dataset.skyFlight=value?'paused':'playing';clearInput();dirty=true;scheduleTick();},
    stopSkyFlight(){stopSkyFlight();},
    setMusicEnergy(value:number){musicEnergy=Number.isFinite(value)?T.MathUtils.clamp(value,0,1):0;},
    triggerRallyFireworks(){(rallyFireworks??=createRallyFireworks(scene)).trigger(elapsed);dirty=true;scheduleTick();},
    setScoreTime(seconds:number){scoreTime=Math.max(0,seconds);dirty=true;},
    releaseScore(keepClock=false){scoreControlled=false;if(!keepClock)scoreTime=null;lantern?.timeline.pause();},
    startScoreCrossing(name:string){this.startFinale(name,()=>{});scoreControlled=true;lantern?.timeline.pause();},
    setScoreCrossing(seconds:number){if(!lantern)return;scoreControlled=true;lantern.timeline.pause().time(motion?Math.max(0,Math.min(32,seconds)):(seconds<9.5?0:32),false);dirty=true;scheduleTick();},
    prepareOtherWorld,
    setAfterlifeTour(value:number){spiritBank=0;stopSkyFlight(false);stopEscortWalk();scoreControlled=true;underworldExplore=true;lanternFinale=false;lantern?.dispose();lantern=undefined;worldOfTheDead.setVisible(true);escortProgress=1;escortAnimating=false;worldOfTheDead.setEscortProgress(1);const pose=afterlifeTourPose(value);camera.position.fromArray(pose.position);target.fromArray(pose.look);camera.lookAt(target);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);camera.fov=60;camera.updateProjectionMatrix();dirty=true;scheduleTick();},
    setAfterlifePose(value:number){spiritBank=0;stopSkyFlight(false);stopEscortWalk();scoreControlled=false;underworldExplore=true;lanternFinale=false;lantern?.dispose();lantern=undefined;worldOfTheDead.setVisible(true);const p=T.MathUtils.clamp(value,0,1);escortProgress=p<0.02?0:1;escortAnimating=false;worldOfTheDead.setEscortProgress(escortProgress);const pose=afterlifePose(p);camera.position.fromArray(pose.position);target.fromArray(pose.target);camera.fov=pose.fov;camera.far=950;camera.updateProjectionMatrix();camera.lookAt(target);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);(scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);host.dataset.worldOfTheDead=afterlifeChapterAt(p).id;dirty=true;scheduleTick();},
    setAfterlifeSpiritPose(value:number){stopSkyFlight(false);stopEscortWalk();scoreControlled=false;underworldExplore=true;lanternFinale=false;lantern?.dispose();lantern=undefined;worldOfTheDead.setVisible(true);const p=T.MathUtils.clamp(value,0,1);escortProgress=p<0.015?0:1;escortAnimating=false;worldOfTheDead.setEscortProgress(escortProgress);const pose=afterlifeSpiritPose(p);camera.position.fromArray(pose.position);target.fromArray(pose.target);camera.fov=pose.fov;camera.far=950;camera.updateProjectionMatrix();camera.lookAt(target);if(pose.position[1]>86.5){const prev=afterlifeSpiritPose(Math.max(0,p-.015)),next=afterlifeSpiritPose(Math.min(1,p+.015));const yPrev=Math.atan2(prev.target[0]-prev.position[0],prev.target[2]-prev.position[2]);const yNext=Math.atan2(next.target[0]-next.position[0],next.target[2]-next.position[2]);let dYaw=yNext-yPrev;while(dYaw>Math.PI)dYaw-=Math.PI*2;while(dYaw<-Math.PI)dYaw+=Math.PI*2;const aerialWeight=T.MathUtils.smoothstep(pose.position[1],86.5,93);spiritBank=T.MathUtils.lerp(spiritBank,T.MathUtils.clamp(-dYaw*.22,-.055,.055)*aerialWeight,.15);camera.rotateZ(spiritBank);}else spiritBank=T.MathUtils.lerp(spiritBank,0,.22);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);(scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);host.dataset.worldOfTheDead=afterlifeSpiritChapterAt(p).checkpointId;dirty=true;scheduleTick();},
    adoptAfterlifeInPlace(){clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();spiritBank=0;stopSkyFlight(false);stopEscortWalk();scoreControlled=false;scoreTime=null;underworldExplore=true;lanternFinale=false;mode='explore';lantern?.dispose();lantern=undefined;worldOfTheDead.setVisible(true);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);clearInput();dirty=true;scheduleTick();},
    setInteractionBlocked(value:boolean){interactionBlocked=value;clearInput();},
    clearInput,
    hotspots:world.hotspots,
    nearbyLivingNeighbor(){return nearbyLivingNeighbor(camera.position,[...world.npcAgents,...world.householdNeighbors],world.colliders);},
    get studying(){return studies.active;},
    get studyMode(){return studies.enabled;},
    setStudyMode(value:boolean){studies.setEnabled(value);escortClock?.setRunning(escortRunning(),performance.now());dirty=true;scheduleTick();},
    insertPlayroomDisc(animate:boolean){world.insertPlayroomDisc(animate);dirty=true;scheduleTick();},
    resetPlayroomDisc(){world.resetPlayroomDisc();dirty=true;scheduleTick();},
    setTourExhibits(value:boolean){studies.setTourExhibits(value);world.setCityEntrance(value);if(academicCastActive!==value){academicCastActive=value;syncGuideModel();}dirty=true;scheduleTick();},
    studyState:studies.state,
    studyChallenge(value:StudyChallenge|null){studies.setChallenge(value);dirty=true;scheduleTick();},
    setProjectProgress(next:string,done:string[]){studies.setProject(next,done);dirty=true;scheduleTick();},
    onActivityAnswer(callback:(choice:number)=>void){onActivityAnswer=callback;},
    openStudy(id:string,firstPage=0){if(cinematicWeight>0)clearCinematic();clearInput();if(studies.active){studies.close();clearStudyBackdrop();restoreStudyPose();}else captureStudyPose();updateFrustum();world.update(scoreTime??elapsed,progress,false,memory,camera.position,worldCull);syncLivingPracticalLights();updateLettering();studies.update(camera,0);host.dataset.studyOrigin=JSON.stringify(camera.position.toArray());renderFrame();studyBackdrop.width=renderer.domElement.width;studyBackdrop.height=renderer.domElement.height;studyBackdrop.getContext('2d')!.drawImage(renderer.domElement,0,0);studyBackdropTexture=new T.CanvasTexture(studyBackdrop);studyBackdropTexture.colorSpace=T.SRGBColorSpace;const opened=studies.open(id,motion,firstPage);escortClock?.setRunning(escortRunning(),performance.now());if(opened){scene.background=studyBackdropTexture;camera.layers.set(1);studies.applyCamera(camera);}else clearStudyBackdrop();dirty=true;scheduleTick();return opened;},
    closeStudy(){studies.close();escortClock?.setRunning(escortRunning(),performance.now());clearStudyBackdrop();
      // Hand the camera back exactly as it was found, in every mode. The guided
      // rail re-authors the camera from the route, so re-authoring here would
      // have snapped the view to wherever the route had moved to while the
      // visitor was reading. The captured pose is the visitor's own.
      restoreStudyPose();
      host.dataset.studyRestored=JSON.stringify(camera.position.toArray());studyReturnPose=undefined;dirty=true;scheduleTick();},
    studyPause:studies.pauseWalk,studyPage:studies.pageBy,studyQuiz:studies.setQuiz,studyAnswer:studies.answer,studyWalk:studies.toggleWalk,studyRestart:studies.restartCourse,studyBone:studies.selectBone,studyJoint:studies.moveJoint,studyMaterialView:studies.setMaterialView,
    studyNearby(optional=false){return studies.nearby(camera,optional);},
    onStudy(request:(id:string)=>void,piece:(piece:number)=>void,answer:(id:string,choice:number)=>string){onStudyRequest=request;onStudyPiece=piece;onStudyAnswer=answer;},
    get camera(){return camera;},
    get isReleasing(){return !!lantern&&!underworldExplore;},
    get exploringUnderworld(){return underworldExplore;},
    get textAge(){return lettering.age;},
    setProgress(value:number){progress=T.MathUtils.clamp(value,0,1);},
    visitPlace(id:string){noteCameraReset(CAMERA_RESET_REASONS.NAVIGATE);clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();stopSkyFlight(false);const place=nightPlaces.find(p=>p.id===id);if(!place)return false;stopEscortWalk();underworldExplore=false;lanternFinale=false;worldOfTheDead.setVisible(false);(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;clearInput();camera.position.fromArray(place.position);camera.fov=60;camera.updateProjectionMatrix();target.fromArray(place.look);camera.lookAt(target);camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);mode='explore';host.dataset.mode=mode;host.dataset.nightPlace=id;dirty=true;scheduleTick();return true;},
    setMode(value:'guided'|'explore',{glide=true}:{glide?:boolean}={}) {
      noteCameraReset(CAMERA_RESET_REASONS.MODE);
      // Sample where the visitor actually is before the mode change authors a new pose.
      const glideStart=glide?currentPose():undefined,previousMode=mode;
      clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight(false);stopEscortWalk();if(value==='explore'&&mode==='guided'&&!underworldExplore&&!lanternFinale)applyPose();
      dirty=true;clearInput();underworldExplore=false;lanternFinale=false;worldOfTheDead.setVisible(false);(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;lantern?.dispose();lantern=undefined;mode=value;host.dataset.mode=value;
      if(value==='explore'){camera.fov=60;camera.updateProjectionMatrix();camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);}
      else{lookOffset.x=lookOffset.y=0;applyPose();}
      // Tour <-> free roam are the two mode changes worth a camera move: the camera
      // glides from the old view to the new one instead of cutting.
      const glideMove=value==='explore'&&previousMode==='guided'?'toFreeRoam':value==='guided'&&previousMode==='explore'?'toTour':'';
      if(glideMove&&glideStart&&glideToAuthoredPose(glideStart,glideMove))host.dataset.modeGlide=glideMove;
      else delete host.dataset.modeGlide;
      scheduleTick();
    },
    // Wait on the real scene from a stationary camera. No travel or forced
    // far-plane expansion; only framing is different during the conversation.
    frameClassEncounter(focus:[number,number,number],zoom=1){
      if(!warmed||!paused||studies.active)return;
      resize();
      if(!classEncounterFrame)classEncounterFrame={quaternion:camera.quaternion.clone(),fov:camera.fov};
      const before=classEncounterFrame;
      camera.quaternion.copy(before.quaternion);camera.fov=before.fov;
      if(motion){
        camera.lookAt(focus[0],focus[1],focus[2]);
        camera.quaternion.rotateTowards(before.quaternion,Math.max(0,camera.quaternion.angleTo(before.quaternion)-.27));
        camera.fov=Math.max(26,before.fov*T.MathUtils.clamp(zoom,.70,1));
      }
      camera.updateProjectionMatrix();updateFrustum();renderFrame();copyFrameToFreeze();freeze.hidden=false;
    },
    clearClassEncounterFrame(){
      if(!classEncounterFrame)return;
      camera.quaternion.copy(classEncounterFrame.quaternion);camera.fov=classEncounterFrame.fov;
      classEncounterFrame=undefined;camera.updateProjectionMatrix();dirty=true;
    },
    setPaused(value:boolean,capture=true){
      host.dataset.paused=String(value);
      if(value===paused&&(!value||!freeze.hidden))return;
      paused=value;if(!value)resize();skyFlight?.clock.setRunning(flightRunning(),performance.now());escortClock?.setRunning(escortRunning(),performance.now());crossingClock?.setRunning(visible&&!paused&&motion&&!scoreControlled,performance.now());dirty=true;releaseControls();lantern?.timeline.paused(lanternFinale||value||!motion||scoreControlled);
      if(studies.active)studies.applyCamera(camera);else if(mode==='guided'&&!lanternFinale&&!underworldExplore)applyPose();
      levels?.update(camera);
      // A class encounter immediately renders its own shot. Capturing both
      // the rail and encounter here doubles synchronous GPU readbacks.
      if(!underworldExplore){updateFrustum();world.update(scoreTime??elapsed,progress,false,memory,camera.position,worldCull);syncLivingPracticalLights();updateLettering();}
      if(!value||capture)renderFrame();
      if(value){cancelTick();if(capture)copyFrameToFreeze();warmNearbySign();}
      else scheduleTick();
      freeze.hidden=!value||!capture;
    },
    setMotion(value:boolean){dirty=true;motion=value;escortClock?.setRunning(escortRunning(),performance.now());if(!motion){
      stopSkyFlight();
      if(lanternFinale&&!scoreControlled&&!finaleNotified)this.skipFinale();
    }crossingClock?.setRunning(visible&&!paused&&motion&&!scoreControlled,performance.now());lantern?.timeline.paused(lanternFinale||!value||paused||scoreControlled);scheduleTick();},
    /** Saved activity state for the Afterlife stops; safe to call before the realm is built. */
    setAfterlifeActivities(states:Record<string,Record<string,unknown>>){lanternGiven=states.terrace?.given===true;worldOfTheDead.setActivities(states);dirty=true;scheduleTick();},
    setRemembranceProgress(value:number){remembranceProgress=T.MathUtils.clamp(value,0,1);worldOfTheDead.setConnection(Math.max(remembranceProgress,memory?1:0));dirty=true;scheduleTick();},
    setMemory(value:boolean){dirty=true;memory=value;worldOfTheDead.setConnection(Math.max(remembranceProgress,value?1:0));scheduleTick();},
    setHostSpeech(id:string,active:boolean){dirty=true;world.setHostSpeech(id,active);guide?.setSpeaking(active);scheduleTick();},
    triggerInteraction(kind:'candle'|'hearth'|'wheel'|'music'|'shop'){dirty=true;world.triggerInteraction(kind,underworldExplore?new T.Vector3(...MEMORIAL.camera):camera.position);if(kind==='candle'||kind==='shop')worldOfTheDead.setConnection(1);scheduleTick();},
    setGuide(value:boolean){dirty=true;guideRequested=value;syncGuideModel();scheduleTick();},
    setLevelProgress(active:boolean,states:LevelState[]){if(active)levels??=createLevelMarkers(scene);levels?.set(active,states);host.dataset.activeLevel=active?(states.find(s=>s.state==='active')?.id??'complete'):'none';dirty=true;scheduleTick();},
    levelCue(){return levels?.cue(camera)??null;},
    releaseLantern(name:string,crossToUnderworld=false){if(cinematicWeight>0)clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight(false);stopEscortWalk();if(!motion)return;
      if(crossToUnderworld){this.startFinale(name,()=>{this.exploreUnderworld(true,'concert');});return;}
      dirty=true;lanternFinale=false;underworldExplore=false;escortProgress=0;escortAnimating=false;worldOfTheDead.setVisible(false);lantern?.dispose();lantern=createLantern(scene,world.p,name);lanternProgress=progress;scheduleTick();
    },
    startFinale(name:string,complete:()=>void){
      if(cinematicWeight>0)clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      petalStormFired=false;petalStorm.stop();petalVeil=0;
      stopSkyFlight(false);stopEscortWalk();dirty=true;clearInput();applyPose();underworldExplore=false;worldOfTheDead.setVisible(false);lantern?.dispose();
      lanternFinale=true;finaleNotified=false;onFinaleComplete=complete;escortProgress=0;escortAnimating=false;
      const label=name||'Con amor';
      worldOfTheDead.setLanternName(label);
      finaleOrigin.copy(camera.position);camera.getWorldDirection(direction);finaleLook.copy(camera.position).addScaledVector(direction,8);
      lantern=createLantern(scene,world.p,label,true,32);lantern.timeline.pause();
      crossingClock=createCrossingClock(32,performance.now(),visible&&!paused&&motion&&!scoreControlled);lanternProgress=progress;
      if(!motion)this.skipFinale();
      else scheduleTick();
    },
    skipFinale(){
      if(!lantern)return;
      stopEscortWalk();lantern.timeline.progress(1);escortProgress=0;escortAnimating=false;
      const end=underworldArrivalFrame(32);underworldExplore=false;worldOfTheDead.setVisible(true);
      lantern.group.visible=false;
      camera.position.fromArray(end.camera);camera.fov=60;camera.far=950;camera.lookAt(end.look[0],end.look[1],end.look[2]);camera.updateProjectionMatrix();
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      worldOfTheDead.update(scoreTime??elapsed,motion,1,1,0,1,camera.position,0);
      host.dataset.finale='32.0';host.dataset.worldOfTheDead='terrace';dirty=true;
      // Skipping mid-crossing jumps straight to the arrived terrace: veil that jump too.
      if(!petalStormFired)startPetalStorm();
      if(!finaleNotified){finaleNotified=true;onFinaleComplete?.();}
      scheduleTick();
    },
    underworldPlaces:worldOfTheDead.places,
    /** Renderer internals for QA scripts (`?qa`); the visit never reads them. */
    qa:{renderer,scene,afterlifeScene,captureFrame:()=>new Promise<ReturnType<typeof readQaFrame>>((resolve,reject)=>{
      const timeout=window.setTimeout(()=>{frameCapture=undefined;reject(new Error('Production renderer did not submit a frame'));},20000);
      frameCapture=frame=>{clearTimeout(timeout);resolve(frame);};dirty=true;scheduleTick();
    })},
    rendererDom:renderer.domElement,
    /**
     * The tour says when it has arrived at a district. The lane then plays a
     * 2.8 s dolly-and-orbit on the first settled frame — always on the
     * destination, never during the journey, and cancelled by any input.
     * `scale` trims the move for tighter rooms (0..1).
     */
    announceArrival(direction=1,{scale=1}={}){
      pendingArrival=true;arrivalTurn=direction<0?-1:1;arrivalScale=Number.isFinite(scale)?Math.min(1,Math.max(0,scale)):1;
      dirty=true;scheduleTick();
      return true;
    },
    clearCameraLane(){const baked=clearCinematic();modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();if(baked){dirty=true;scheduleTick();}return baked;},
    /**
     * Glide between the pose the camera holds right now and the pose the world is
     * about to author. Returns false (and plays nothing) under reduced motion, so
     * the caller's own arrival is simply immediate. Input cancels it immediately.
     */
    beginModeGlide(to:{position:[number,number,number];target:[number,number,number];fov:number},options:{reducedMotion?:boolean;durationSeconds?:number;fromMode?:string;toMode?:string}={}){
      if(disposed)return false;
      const start={position:camera.position.toArray() as [number,number,number],target:target.toArray() as [number,number,number],fov:camera.fov};
      const playing=modeGlide.begin(start,to,options);
      if(playing){dirty=true;scheduleTick();host.dataset.modeGlide=`${options.fromMode??''}>${options.toMode??''}`;}
      return playing;
    },
    get modeGlide(){return modeGlide.active?'playing':'off';},
    /**
     * The optional Free Roam intro: a nine-second glide over the living town that
     * settles on the hero vista. Returns false (and plays nothing) when motion is
     * off, the visitor is not in the living realm, or a shot is already running.
     */
    startVistaFlyOver(){return startVistaFlight();},
    /** Any key, click or wheel ends the fly-over on the spot. */
    skipVistaFlyOver(){return landVistaFlyOver();},
    get vistaFlight(){return vistaFlight===null?'off':'flying';},
    /** Hide or show the landmark orbits without touching motion settings. */
    setLandmarkOrbits(enabled:boolean){
      landmarkOrbits=enabled;
      if(!enabled)stopVistaOrbit();
      dirty=true;scheduleTick();
    },
    get landmarkOrbits(){return landmarkOrbits;},
    get cameraLane(){return host.dataset.cameraCinematic??'off';},
    /**
     * Camera ownership and the reset ledger, for the recovery audit and for QA.
     * `unintended` counts the resets that carried no known reason.
     *
     * The tour layer reads this rather than keeping its own opinion: the world
     * is the only writer of the camera, so it is the only thing that can say
     * who owns it.
     */
    cameraOwnership(){
      return {owner:cameraArbiter.owner,resets:cameraArbiter.resets.length,unintended:cameraArbiter.unintendedResets};
    },
    /**
     * Record a camera reset from the tour layer.
     *
     * A reset without a known reason is counted as unintended, which is exactly
     * what the recovery audit asserts against: every reset the tour causes must
     * be able to say why.
     */
    recordCameraReset(reason=''){
      noteCameraReset(reason);
      return cameraArbiter.resets.length;
    },
    /**
     * The bilingual signage state: which place the sign belongs to, and which
     * language it is currently speaking.
     */
    letteringState(){
      return {chapter:lastSpatialText,language:lastTextLang||'en',age:lettering.age};
    },
    /** Scripted camera shots for the hidden `?cinematic=1` mode; see `docs/cinematic-mode.md`. */
    cinema,
    setCustomCameraDriver(driver:((dt:number,elapsed:number,camera:T.PerspectiveCamera)=>boolean)|null){
      if(cinematicWeight>0)clearCinematic();modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      customCameraDriver=driver;
      if(!driver)navigationFocus=null;
      dirty=true;
      scheduleTick();
    },
    adventureContext:{
      scene,
      livingRoot,
      afterlifeScene,
      palette:world.p,
      walkingColliders,
      worldOfTheDead,
      setNavigationFocus(focus:T.Vector3|null){
        navigationFocus=focus;
        if(focus&&livingRoot.visible)world.prepareNavigation(focus);
      },
      setRealmState(realm:'living'|'afterlife'){
        if(realm==='afterlife'&&!worldOfTheDead.loaded)worldOfTheDead.prepare();
        underworldExplore=realm==='afterlife';
        lanternFinale=false;
        worldOfTheDead.setVisible(underworldExplore);
        dirty=true;
        scheduleTick();
      },
      prepareOtherWorld,
    },
    expandedUnderworldPlaces:worldOfTheDead.expandedPlaces,
    setLanternName(name:string){worldOfTheDead.setLanternName(name||'Nuestra Familia');dirty=true;},
    escortStatus(){
      const walk=underworldRecipientWalk(escortProgress);
      return {progress:escortProgress,stage:walk.stage,arrived:walk.arrived&&!escortAnimating,position:worldOfTheDead.recipientWorldPosition()};
    },
    get followingEscort(){return escortFollowing;},
    replayEscort(){if(cinematicWeight>0)clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight();dirty=true;escortProgress=.02;escortAnimating=true;escortClock=createEscortClock(escortProgress,performance.now(),escortRunning());
      worldOfTheDead.setVisible(true);
      worldOfTheDead.setEscortProgress(escortProgress);
      worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position);
      scheduleTick();
    },
    followEscort(){if(cinematicWeight>0)clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight();if(!underworldExplore)return;
      dirty=true;escortFollowing=escortAnimating;const pose=escortFollowPose(escortProgress);
      camera.position.fromArray(pose.position);
      target.fromArray(pose.look);
      camera.fov=62;camera.updateProjectionMatrix();camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      scheduleTick();
    },
    /** QA only: stand anywhere and look anywhere in the realm that is currently shown. */
    qaView(position:[number,number,number],look:[number,number,number]){
      dirty=true;clearInput();if(!underworldExplore){mode='explore';host.dataset.mode=mode;}
      camera.position.fromArray(position);target.fromArray(look);camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);scheduleTick();
    },
    visitUnderworldPlace(destination:string='terrace'){
      const enteredFromLiving=!underworldExplore;
      clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight(false);stopEscortWalk();dirty=true;clearInput();underworldExplore=true;
      worldOfTheDead.setVisible(true);
      if(destination==='terrace'){escortProgress=0;escortAnimating=false;}
      else if(destination==='concert'){escortProgress=1;escortAnimating=false;}
      else escortAnimating=false;
      const end=underworldFinaleFrame(28);
      parkLantern();
      const place=worldOfTheDead.cityPlaces.find(p=>p.id===destination)??worldOfTheDead.expandedPlaces[0];
      camera.position.fromArray(place.position);
      target.fromArray(place.look);
      // On a tall phone screen the story sheet covers the lower half, so the subject is framed in the upper half.
      const scenicView=destination==='court'||destination==='sky-crown'||destination==='waterfalls'||destination==='upper-galleries';
      if(!scenicView&&host.clientHeight>host.clientWidth*1.15){
        if(destination==='terrace')camera.position.z+=1.7;
        if(destination==='sky-overlook'){camera.position.z-=1.6;target.x+=1.8;}
        target.y-=Math.hypot(target.x-camera.position.x,target.z-camera.position.z)*.315;
      }
      camera.fov=afterlifeStopFov(destination,host.clientWidth,host.clientHeight);camera.far=950;camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.getWorldDirection(forward);yaw=Math.atan2(-forward.x,-forward.z);pitch=Math.asin(forward.y);
      (scene.fog as T.FogExp2).density=.0016;(scene.fog as T.FogExp2).color.copy(finalFogColor);
      worldOfTheDead.setEscortProgress(escortProgress);
      worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position);
      host.dataset.worldOfTheDead=destination;
      // Only a true realm change is veiled; moving between afterlife places is not.
      if(enteredFromLiving)startPetalStorm();
      scheduleTick();
    },
    exploreUnderworld(active:boolean,destination:string='terrace'){
      noteCameraReset(CAMERA_RESET_REASONS.REALM);
      const enteredFromLiving=active&&!underworldExplore;
      clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();
      stopSkyFlight(false);if(!active)stopEscortWalk();dirty=true;clearInput();underworldExplore=active;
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
      if(enteredFromLiving)startPetalStorm();
      scheduleTick();
    },
    cancelFinale(){noteCameraReset(CAMERA_RESET_REASONS.REALM);clearCinematic();pendingArrival=false;modeGlide.cancel();stopVistaFlyOver();stopVistaOrbit();stopSkyFlight(false);stopEscortWalk();crossingClock=undefined;dirty=true;underworldExplore=false;escortProgress=0;escortAnimating=false;worldOfTheDead.setVisible(false);lantern?.dispose();lantern=undefined;lanternFinale=false;finaleNotified=false;onFinaleComplete=undefined;(scene.fog as T.FogExp2).density=.0038;(scene.fog as T.FogExp2).color.copy(streetFogColor);delete host.dataset.finale;delete host.dataset.worldOfTheDead;applyPose();scheduleTick();},
    setQuality(value:string){quality=['auto','balanced','high','low'].includes(value)?value:'auto';bloomDisabled=false;budget.reset();drawGuard.reset();resize();dirty=true;if(profile.bloom&&!composer)void ensureComposer();scheduleTick();},
    setTouch(forward:number,turn:number){if(forward||turn){escortFollowing=false;onExploreInput?.();}touch.forward=forward;touch.turn=turn;},
    setRunning(value:boolean){const wasRunning=padRunning;padRunning=Boolean(value);if(value&&!wasRunning){escortFollowing=false;onExploreInput?.();}},
    onExploreInput(this:{setTouch(forward:number,turn:number):void;setRunning(value:boolean):void;setPaused(value:boolean):void;isPaused():boolean;look(x:number,y:number):void},callback:()=>void){
      onExploreInput=callback;
      // The Phone pad is a game controller (pad.html, maths rally). It is not mounted in the non-game 3D presentation.
    },
    look(x:number,y:number){lookOffset.x=x;lookOffset.y=y;},
    onFrame(callback:(camera:T.PerspectiveCamera)=>void){onFrame=callback;},
    theatreViewBounds(){return underworldExplore?theatreBounds(camera,host.clientWidth,host.clientHeight):[];},
    pickPlayroomAction(clientX:number,clientY:number):'cd'|'ps5'|null{
      if(underworldExplore||camera.position.x>-14||camera.position.x<-27.5||camera.position.y<2.5||camera.position.z<-18||camera.position.z>-7)return null;
      const rect=renderer.domElement.getBoundingClientRect();
      if(!rect.width||!rect.height)return null;
      const ndc=new T.Vector2(((clientX-rect.left)/rect.width)*2-1,-((clientY-rect.top)/rect.height)*2+1);
      const rc=new T.Raycaster();rc.far=12;rc.setFromCamera(ndc,camera);
      const hits=rc.intersectObjects(scene.children,true);
      for(const h of hits){
        let o:T.Object3D|null=h.object;
        while(o){
          if(o.userData?.playroomAction==='cd'||o.userData?.playroomAction==='ps5')return o.userData.playroomAction;
          o=o.parent;
        }
      }
      return null;
    },
    startMalekWalk(){
      if(worldOfTheDead.loaded){worldOfTheDead.startMalekWalk();dirty=true;scheduleTick();}
    },
    project(point:T.Vector3,id?:string){
      if(id==='class-afterlife:terrace'&&worldOfTheDead.loaded&&underworldExplore)point=worldOfTheDead.malekNameplate();
      if(id==='afterlife-alebrije'){
        const guardian=underworldExplore&&worldOfTheDead.loaded&&camera.position.y>120?worldOfTheDead.guardianPosition():undefined;
        if(!guardian)return {x:0,y:0,visible:false,distance:Infinity};
        point=guardian;
      }
      project.copy(point).project(camera);return {x:(project.x*.5+.5)*host.clientWidth,y:(-.5*project.y+.5)*host.clientHeight,visible:project.z<1&&project.z>0&&Math.abs(project.x)<.93&&Math.abs(project.y)<.87,distance:camera.position.distanceTo(point)};},
    /** Reset the camera to the current authored pose (checkpoint). */
    resetCamera(){applyPose();authoredPosition.copy(camera.position);noteCameraReset(CAMERA_RESET_REASONS.REQUESTED);worldMoved=true;dirty=true;scheduleTick();},
    /** Retry the 3D render loop after a recoverable render error. */
    recoverRender(){recoverRender();},
    get renderFailed(){return renderFailed;},
    dispose(){
      disposed=true;footsteps.dispose();releaseCharacterLife(scene);releaseCharacterLife(afterlifeScene);cancelTick();rallyFireworks?.dispose();T.DefaultLoadingManager.onLoad=previousOnLoad;clearStudyBackdrop();studies.dispose();levels?.dispose();lantern?.dispose();sky.dispose();afterSky?.dispose();farVista.dispose();skyline.dispose();petalStorm.dispose();observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',releaseControls);document.removeEventListener('visibilitychange',visibility);
      renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointermove',pointermove);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('pointercancel',pointerup);renderer.domElement.removeEventListener('lostpointercapture',pointerup);renderer.domElement.removeEventListener('wheel',exploreWheel);renderer.domElement.removeEventListener('webglcontextlost',lost);
      const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>(),skeletons=new Set<T.Skeleton>();for(const ownedScene of [scene,afterlifeScene])ownedScene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.SkinnedMesh)skeletons.add(o.skeleton);if(o instanceof T.Mesh){geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material]){mats.add(mat);Object.values(mat).forEach(v=>{if(v instanceof T.Texture)textures.add(v);});}}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());skeletons.forEach(s=>s.dispose());worldOfTheDead.dispose();composer?.dispose();renderer.dispose();renderer.domElement.remove();freeze.remove();realmVeil.remove();statsPanel?.remove();overlay?.dispose();cancelWarmup?.();shaderWarmup.reset();lightPool.dispose();
    },
  };
}
