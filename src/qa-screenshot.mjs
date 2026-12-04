/** Production-scene screenshot diagnostic. It deliberately uses the same scene factory,
 * stop resolver, lighting configuration, and journey camera as the Academic Tour. */
import * as T from 'three';
import {stops,journeyPose} from './world/journey.mjs';
import {createProductionLivingScene,createProductionLighting,createProductionAfterlifeScene,createProductionAfterlifeLighting,resolveProductionStop,PRODUCTION_FACTORY_ID,PRODUCTION_LANDMARKS} from './world/production-scene.ts';
import {createPalette} from './world/materials';

export const ROOM_STOPS=stops.map(stop=>stop.id);
export {resolveProductionStop};

export function resolveRoom(raw){
  const value=String(raw??'');
  const index=/^\d+$/.test(value)?Number(value):-1;
  if(index>=0&&index<stops.length)return stops[index].id;
  if(stops.some(stop=>stop.id===value))return value;
  throw new RangeError(`Unknown Academic Tour stop: ${value}`);
}

export function defaultCamera(stopId){
  const resolved=resolveProductionStop(stopId);
  return {position:[...resolved.camera.position],look:[...resolved.camera.target],fov:resolved.camera.fov};
}

export function cameraVariant(base,variant){
  const [px,py,pz]=base.position,[lx,ly,lz]=base.look;
  if(variant==='corner')return {position:[px+3,py+1,pz+3],look:[lx,ly,lz],fov:base.fov};
  if(variant==='door')return {position:[px,py,pz-2],look:[lx,ly,lz],fov:base.fov};
  if(variant==='topdown')return {position:[px,py+6,pz],look:[px,py-1,pz],fov:base.fov};
  return {position:[px,py,pz],look:[lx,ly,lz],fov:base.fov};
}

function visibleSnapshot(root,camera){
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const names=new Set();let renderableObjectCount=0,visibleMeshCount=0;
  root.traverse(o=>{
    if(!(o.isMesh||o.isPoints||o.isLine)||!o.visible)return;
    renderableObjectCount++;
    const geometry=o.geometry;if(!geometry)return;
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    const sphere=geometry.boundingSphere?.clone().applyMatrix4(o.matrixWorld);
    if(!sphere||!frustum.intersectsSphere(sphere))return;
    visibleMeshCount++;
    for(let node=o;node&&node!==root;node=node.parent)if(node.name)names.add(node.name);
  });
  return {renderableObjectCount,visibleMeshCount,semanticObjects:[...names].sort()};
}
let diagnosticWorld;
function getDiagnosticWorld(){
  if(diagnosticWorld)return diagnosticWorld;
  const scene=new T.Scene();scene.background=new T.Color('#0a0e30');scene.fog=new T.FogExp2('#1c1b4a',.0038);
  const lights=createProductionLighting(scene,{shadows:false});
  const production=createProductionLivingScene(scene);
  diagnosticWorld={scene,lights,production};
  return diagnosticWorld;
}
let operaDiagnostic;
function getOperaDiagnostic(){
  if(operaDiagnostic)return operaDiagnostic;
  const scene=new T.Scene();scene.name='World of the Dead realm';
  // The afterlife realm is a different scene from the living neighborhood: it shares only the
  // production palette and lighting factories, so build it without substituting any living content.
  createProductionAfterlifeLighting(scene);
  const world=createProductionAfterlifeScene(scene,createPalette(),{crowd:1,particles:1,effects:1});
  world.setVisible(true);
  operaDiagnostic={scene,world};return operaDiagnostic;
}

/**
 * Synchronous readiness contract: this production world factory is synchronous today.
 * READY is published only after factory resolution, completed construction, root/camera/light
 * validation, and one completed render. If those conditions fail, a FAILED result is exposed.
 */
export function runQA({room='street',stop,landmark,cam='default',quality='lowest',rendererCtor=T.WebGLRenderer}={}){
  const requested=stop??room;
  let canvas,renderer,production;
  const initial={state:'LOADING',ready:false,requestedStop:String(requested),quality};
  window.__qaReady=false;window.__qaInfo=initial;
  try{
    let selection=null,scene,activeRoot,lights,base,factoryId,factorySource,rootId,stopId=null,locationId,world;
    let operaWorld=null;
    if(landmark){
      if(!['opera-exterior','opera-interior'].includes(landmark))throw new RangeError(`Unknown QA landmark: ${landmark}`);
      const opera=getOperaDiagnostic();scene=opera.scene;operaWorld=opera.world;activeRoot=operaWorld.root;
      world=operaWorld;
      lights={hemi:scene.children.find(o=>o.isHemisphereLight),sun:scene.children.find(o=>o.isDirectionalLight)};
      const landmarkSpec=PRODUCTION_LANDMARKS[landmark];
      base={position:[...landmarkSpec.camera.position],look:[...landmarkSpec.camera.target],fov:landmarkSpec.camera.fov};
      factoryId=landmarkSpec.factoryId;factorySource=landmarkSpec.factorySource;rootId=landmarkSpec.rootId;
      locationId=landmarkSpec.locationId;
    }else{
      const resolvedRoom=resolveRoom(requested);selection=resolveProductionStop(resolvedRoom);
      const diagnostic=getDiagnosticWorld();scene=diagnostic.scene;lights=diagnostic.lights;
      const production=diagnostic.production;activeRoot=production.livingRoot;world=production.world;
      base=defaultCamera(resolvedRoom);factoryId=PRODUCTION_FACTORY_ID;factorySource=selection.factorySource;rootId=selection.rootId;
      stopId=selection.stopId;locationId=selection.locationId;
    }
    canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
    canvas.style.position='fixed';canvas.style.inset='0';canvas.style.width='100vw';canvas.style.height='100vh';canvas.style.zIndex='2147483647';canvas.id='qa-screenshot-canvas';
    document.body?.appendChild(canvas);
    renderer=new rendererCtor({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.setSize(640,360);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=T.SRGBColorSpace;

    if(!activeRoot.visible||activeRoot.parent!==scene)throw new Error('Selected production scene root is not active');
    const camObj=cameraVariant(base,cam);
    const camera=new T.PerspectiveCamera(camObj.fov,640/360,.045,950);
    camera.position.fromArray(camObj.position);camera.lookAt(...camObj.look);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    if(!lights.hemi?.parent||!lights.sun?.parent)throw new Error('Selected production lighting was not initialized');
    if(operaWorld)operaWorld.update(0,false,1,1,0,1,camera.position,0);
    else world.update(0,selection.stop.progress,false,false,camera.position);
    activeRoot.updateMatrixWorld(true);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const snapshot=visibleSnapshot(activeRoot,camera),meshCount=snapshot.renderableObjectCount;
    if(snapshot.visibleMeshCount===0)throw new Error('Selected production factory constructed no mesh visible to the selected camera');

    // Do one uncounted warm-up, then reset renderer counters and capture the actual ready frame.
    renderer.render(scene,camera);
    renderer.info?.reset?.();
    const t0=performance.now();renderer.render(scene,camera);const frameTimeMs=performance.now()-t0;
    const renderStats=renderer.info?.render??{};
    const dataUrl=canvas.toDataURL?.()??'';
    if(!dataUrl||dataUrl==='data:,')throw new Error('Ready frame did not produce a screenshot');
    const info={
      state:'READY',ready:true,stopId,locationId,landmark:landmark??null,
      factoryId,factorySource,rootId,
      cameraPos:camObj.position,cameraTarget:camObj.look,fov:camObj.fov,
      drawCalls:renderStats.calls??0,triangles:renderStats.triangles??0,meshCount,
      renderableObjectCount:snapshot.renderableObjectCount,visibleMeshCount:snapshot.visibleMeshCount,
      presentSemanticObjectIds:snapshot.semanticObjects,semanticObjects:snapshot.semanticObjects,
      drawCallsSource:'renderer.info.render after one completed ready-scene render; shadow map disabled',
      frameTimeMs,fps:frameTimeMs>0?1000/frameTimeMs:0,dataUrl,
      quality,completedRender:true,lightingReady:true,constructionComplete:true,
    };
    window.__qaInfo=info;window.__qaReady=true;
    return {ready:true,state:'READY',info};
  }catch(error){
    const info={...initial,state:'FAILED',ready:false,error:error instanceof Error?error.message:String(error)};
    window.__qaInfo=info;window.__qaReady=false;
    return {ready:false,state:'FAILED',info};
  }
}

const params=new URLSearchParams(location.search);
export const QA=params.get('qa')==='1';
export const ROOM=resolveRoom(params.get('stop')??params.get('room')??'street');
export const CAM=params.get('cam')??'default';
export const FRAME=Number(params.get('frame')??'1');
if(QA)runQA({stop:ROOM,landmark:params.get('landmark')??undefined,cam:CAM,quality:params.get('quality')??'lowest',frame:FRAME});
