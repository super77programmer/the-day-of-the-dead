import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSet,roomSpecs} from '../../../src/remaster/rooms/10-12/rooms.mjs';
import {readFile} from 'node:fs/promises';

const resolutions=[[1366,768],[1920,1080]];
function nearestSurface(mesh,point){return new T.Box3().setFromObject(mesh).clampPoint(point,new T.Vector3()).distanceTo(point);}
test('Lane 04: all three authored interiors meet geometry, composition, material, face and lighting checks at both desktop ratios',()=>{
 const rooms=buildSet('high');assert.deepEqual(rooms.map(r=>r.spec.id),[10,11,12]);
 for(const room of rooms){const {scene,camera,spec}=room;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);assert.ok(camera.position.y>=1.55&&camera.position.y<=1.75,spec.name+' camera height');assert.ok(camera.fov>=55&&camera.fov<=65,spec.name+' FOV');
  for(const [width,height] of resolutions){camera.aspect=width/height;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);let near=0,windows=0,shadowed=0,props=0;const chars=[];scene.traverse(o=>{if(!o.isMesh)return;if(o.userData.solid&&nearestSurface(o,camera.position)<.75)near++;if(o.userData.semantic==='window-glazing')windows++;if(o.userData.solid&&o.receiveShadow)shadowed++;if(String(o.userData.semantic).startsWith('prop:'))props++;if(o.userData.character)chars.push(o);});assert.equal(near,0,`${spec.name} has near camera furniture at ${width}x${height}`);assert.ok(windows>=1,spec.name+' window');assert.ok(shadowed>=props,spec.name+' contact shadow coverage');assert.ok(props>=10,spec.name+' furnished');
   for(const c of chars)for(const part of ['eyes','brows','nose','mouth','hair','clothing'])assert.ok(c.userData.face[part]>=1,`${spec.name}/${c.name} missing ${part}`);
  }
  const major=spec.props.length;assert.ok(major>=10);assert.ok(major/(spec.size[0]*spec.size[2])>=.2);const lights=scene.children.filter(o=>o.isLight);assert.ok(lights.length>=3);assert.ok(lights.some(o=>o.castShadow));
 }
 rooms.forEach(r=>r.dispose());
});
test('Lane 04: machine-readable report records baseline and zero after defects',async()=>{
 const report=JSON.parse(await readFile(new URL('../../../reports/remaster/lane-04.json',import.meta.url),'utf8'));
 assert.equal(report.status,'HEADLESS_PASS');assert.deepEqual(report.baseline.map(r=>r.defects),[3,1,0]);assert.equal(report.rooms.length,6);assert.ok(report.rooms.every(r=>r.defectCount===0));assert.ok(report.rooms.every(r=>Object.keys(r.coverageByResolution).length===2));
});
test('Lane 04: quality tiers expose resource controls and authored view anchors',()=>{
 for(const spec of roomSpecs){assert.equal(spec.camera.length,3);assert.equal(spec.target.length,3);const high=buildSet('high').find(r=>r.spec.id===spec.id),low=buildSet('low').find(r=>r.spec.id===spec.id);assert.ok(high&&low);assert.equal(low.quality,'low');let lowVisible=0;low.scene.traverse(o=>{if(!o.isMesh)return;let visible=o.visible;for(let p=o.parent;p&&visible;p=p.parent)visible=p.visible;if(visible)lowVisible++;});assert.ok(lowVisible<=75,`${spec.name} low-tier active meshes ${lowVisible}`);assert.equal(low.scene.userData.renderPolicy.fps,30);assert.equal(low.scene.userData.renderPolicy.maxDpr,1);high.dispose();low.dispose();}
});
