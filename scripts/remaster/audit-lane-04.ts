import * as T from 'three';
import {buildSet,roomSpecs} from '../../src/remaster/rooms/10-12/rooms.mjs';
import {writeFileSync} from 'node:fs';

const commit=process.env.GIT_COMMIT||'working-tree';
const resolutions=[[1366,768],[1920,1080]],results=[];
function projectedCoverage(mesh,camera,width,height){
 const box=new T.Box3().setFromObject(mesh);if(box.isEmpty())return 0;
 const corners=[];for(let i=0;i<8;i++)corners.push(new T.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).project(camera));
 const inFront=corners.filter(p=>p.z<1&&p.z>-1);if(inFront.length<2)return 0;
 const xs=inFront.map(p=>p.x),ys=inFront.map(p=>p.y),x0=Math.max(-1,Math.min(...xs)),x1=Math.min(1,Math.max(...xs)),y0=Math.max(-1,Math.min(...ys)),y1=Math.min(1,Math.max(...ys));
 return Math.max(0,x1-x0)*Math.max(0,y1-y0)/4;
}
for(const tier of ['high','low'])for(const room of buildSet(tier)){ 
 const {scene,camera,spec}=room;const bySemantic=new Map();let meshes=0,activeMeshes=0,triangles=0,activeTriangles=0,withTexture=0,withoutTexture=0,near=0,characters=0,faceParts={eyes:0,brows:0,nose:0,mouth:0,hair:0,clothing:0},props=0,litWindows=0,shadowReceivers=0;
 scene.updateMatrixWorld(true);camera.aspect=1366/768;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 scene.traverse(o=>{if(!(o instanceof T.Mesh))return;meshes++;let shown=o.visible;for(let p=o.parent;p&&shown;p=p.parent)shown=p.visible;if(shown)activeMeshes++;triangles+=o.geometry.index?o.geometry.index.count/3:(o.geometry.getAttribute('position')?.count??0)/3;if(shown)activeTriangles+=o.geometry.index?o.geometry.index.count/3:(o.geometry.getAttribute('position')?.count??0)/3;
  const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.some(m=>m.map||m.emissiveMap))withTexture++;else if(!String(o.userData.semantic).startsWith('shadow:')&&o.userData.semantic!=='eye'&&o.userData.semantic!=='pupil'&&o.userData.semantic!=='brow'&&o.userData.semantic!=='nose'&&o.userData.semantic!=='mouth'&&o.userData.semantic!=='ear'&&o.userData.semantic!=='flame'&&o.userData.semantic!=='hand'&&o.userData.semantic!=='foot'&&o.userData.semantic!=='limb'&&o.userData.semantic!=='trim'&&o.userData.semantic!=='curtain-detail')withoutTexture++;
  if(o.userData.character){characters++;for(const k of Object.keys(faceParts))faceParts[k]+=o.userData.face?.[k]??0;}
  if(String(o.userData.semantic).startsWith('prop:'))props++;
  if(o.userData.semantic==='window-glazing'&&mats.some(m=>m.emissiveIntensity>0))litWindows++;
  if(o.receiveShadow)shadowReceivers++;
  if(o.userData.solid){const worldBounds=new T.Box3().setFromObject(o);const nearest=worldBounds.clampPoint(camera.position,new T.Vector3());const dist=camera.position.distanceTo(nearest);if(dist<1)near++;
   const key=o.userData.semantic??o.name;bySemantic.set(key,(bySemantic.get(key)??0)+projectedCoverage(o,camera,1366,768));}
 });
 const defects=[];
 if(near)defects.push(`${near} solid meshes <1m camera clearance`);
 const faceDefects=Object.entries(faceParts).filter(([,n])=>n<characters).map(([k])=>k);if(faceDefects.length)defects.push(`character face missing: ${faceDefects.join(',')}`);
 if(withoutTexture>0)defects.push(`${withoutTexture} materials without texture map`);
 if(litWindows<1)defects.push('window lacks emissive glazing');
 if(shadowReceivers<props)defects.push('contact grounding below prop count');
 if(props/(spec.size[0]*spec.size[2])<.20)defects.push('prop density <0.20/m²');
 const coverageByResolution={};
 for(const [w,h] of resolutions){camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);const groups=new Map();scene.traverse(o=>{if(!(o instanceof T.Mesh)||!String(o.userData.semantic).startsWith('prop:'))return;const id=o.userData.semantic;groups.set(id,(groups.get(id)??0)+projectedCoverage(o,camera,w,h));});const vals=Object.fromEntries(groups);coverageByResolution[`${w}x${h}`]=vals;const exempt=new Set(['prop:Woven rug',...(spec.id===10?['prop:Ofrenda altar']:spec.id===11?['prop:Headboard','prop:Bed','prop:Ofrenda niche']:['prop:Reading table'])]);const incidental=Object.entries(vals).filter(([id])=>!exempt.has(id));const largest=Math.max(0,...incidental.map(([,v])=>v));if(largest>.20)defects.push(`single incidental semantic object covers ${(largest*100).toFixed(1)}% viewport`);}
 results.push({tier,room:spec.id,name:spec.name,camera:spec.camera,target:spec.target,fov:spec.fov,resolutions,defectCount:defects.length,defects,coverageByResolution,metrics:{meshes,activeMeshes,estimatedDrawCalls:tier==='low'?activeMeshes:meshes,triangles:tier==='low'?activeTriangles:triangles,materialsTextured:withTexture,materialsUntextured:withoutTexture,props,propsPerSquareMetre:props/(spec.size[0]*spec.size[2]),characters,faceParts,windowTreatments:litWindows,shadowReceivingMeshes:shadowReceivers,activeLights:scene.children.filter(o=>o instanceof T.Light).length,shadowLights:scene.children.filter(o=>o instanceof T.Light&&o.castShadow).length}});
 room.dispose();
}
const baseline=[{room:10,defects:3,evidence:'Owner-reported Family Room view obscured by three opaque yellow panels; source family-room camera lacked a clear authored composition.',rootCause:'Large flat furniture/decorative meshes placed on the primary sightline; no semantic coverage audit.'},{room:11,defects:1,evidence:'Owner-reported bedroom view dominated by wardrobe.',rootCause:'Tall armoire placed within the camera composition; no near-surface camera clearance audit.'},{room:12,defects:0,evidence:'No specific room-12 screenshot defect count was supplied; source shared lounge had no authored focal camera/material coverage report.',rootCause:'Not measurable from supplied evidence; only source-data baseline.'}];
const report={status:results.every(r=>r.defectCount===0)?'HEADLESS_PASS':'HEADLESS_FAIL',visualQa:'PENDING_VISUAL_QA',commit,seed:41012,qualityTiers:['high','low'],baselineEvidence:'Owner-reported observations and source review, not a recreated legacy render; no screenshots or baseline framebuffer were available.',baseline,rooms:results,knownLimitations:['Standalone Lane-04 scene module is not wired into the legacy room factories because lane ownership prohibits modifying them.','Projected mesh bounds conservatively overestimate visibility; this report is not browser visual QA.','Actual renderer draw calls, hardware frame rates and screenshot visual scores remain unverified.','Headless character facial-part inventory does not prove legibility at gameplay distance.']};
writeFileSync('reports/remaster/lane-04.json',JSON.stringify(report,null,2)+'\n');
console.log('Lane 04 BEFORE reported/source-review defect table');console.table(baseline.map(r=>({room:r.room,defects:r.defects,evidence:r.evidence})));console.log('Lane 04 AFTER headless defect table');console.table(results.map(r=>({tier:r.tier,room:r.room,name:r.name,defects:r.defectCount,issues:r.defects.join('; ')||'—',meshes:r.metrics.activeMeshes,estimatedDrawCalls:r.metrics.estimatedDrawCalls,triangles:r.metrics.triangles,propsM2:r.metrics.propsPerSquareMetre.toFixed(2)})));
if(results.some(r=>r.defectCount))process.exitCode=1;
