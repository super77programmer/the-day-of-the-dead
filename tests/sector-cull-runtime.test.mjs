import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {collectSectors,createSectorCuller,isFrozenSector} from '../src/world/sector-cull.mjs';

const material=new T.MeshStandardMaterial();
function mesh(parent,name,x,y,z){
 const o=new T.Mesh(new T.BoxGeometry(1,1,1),material);
 o.name=name;o.position.set(x,y,z);parent.add(o);
 return o;
}
function camera(){
 const camera=new T.PerspectiveCamera(78,1.8,.1,200);
 camera.position.set(10,0,20);camera.lookAt(10,0,-130);
 return camera;
}

test('a real PerspectiveCamera uses projected fog depth, not undefined or radial coordinates',()=>{
 const scene=new T.Scene(),view=camera();
 const near=mesh(scene,'near',10,0,14);
 const side=mesh(scene,'edge of the broad view',51,0,-27);
 const past=mesh(scene,'beyond fog',10,0,-45);
 const culler=createSectorCuller(collectSectors(scene),{despawn:52});
 culler.configure({despawn:52,fogNear:26,fogMatchesBackground:true});
 assert.equal(culler.apply(view).hidden,1);
 assert.equal(near.visible,true);
 assert.equal(side.visible,true,'radially distant, but not immersed in fog by view depth');
 assert.equal(past.visible,false);
 culler.restore();
 assert.equal(past.visible,true);
 assert.equal(culler.apply(view).hidden,1,'hidden counts are per frame');
});

test('renderer masking never resurrects chapter-hidden geometry or leaves visibility behind',()=>{
 const scene=new T.Scene(),view=camera(),parent=new T.Group();scene.add(parent);
 const visible=mesh(scene,'current route geometry',10,0,-48);
 const authored=mesh(scene,'not at this chapter',10,0,9);
 const hiddenParent=mesh(parent,'behind closed chapter group',10,0,-49);
 const culler=createSectorCuller(collectSectors(scene),{despawn:52});
 culler.configure({despawn:52,fogNear:26,fogMatchesBackground:true});
 // Represents the authored world update immediately before draw.
 authored.visible=false;parent.visible=false;
 assert.equal(culler.apply(view).hidden,1);
 assert.equal(visible.visible,false);
 assert.equal(authored.visible,false);
 assert.equal(hiddenParent.visible,true,'ancestor is already off; do not take over original child visibility');
 culler.restore();
 assert.equal(visible.visible,true);
 assert.equal(authored.visible,false);
 assert.equal(parent.visible,false);
});

test('constrained cap drops only distant optional backdrop and reports a protected overage',()=>{
 const scene=new T.Scene(),view=camera();
 const street=mesh(scene,'street-north',10,0,5);
 const facade=mesh(scene,'artisan-quarter',10,0,-30);
 const ward=mesh(scene,'city-distant-blocks:-1:2',10,0,-35);ward.castShadow=true;
 const layer=mesh(scene,'city-far-skyline:3:2',10,0,-38);
 const beacon=mesh(scene,'city-far-skyline:beacon',11,0,-40);beacon.material=material.clone();beacon.material.emissive.set('#ff9419');
 const culler=createSectorCuller(collectSectors(scene),{despawn:52,ceiling:1});
 culler.configure({despawn:52,ceiling:1,fogNear:26,fogMatchesBackground:false,protectShadows:true});
 const r=culler.apply(view);
 assert.equal(r.capped,1);
 assert.equal(r.drawn,4);
 assert.equal(r.overBudget,3);
 assert.equal(layer.visible,false);
 for(const object of [street,facade,ward,beacon])assert.equal(object.visible,true,object.name);
 culler.restore();
 assert.equal(layer.visible,true);
});

test('different fog and sky colors do not erase ordinary silhouettes',()=>{
 const scene=new T.Scene(),view=camera();
 const facade=mesh(scene,'authored distant facade',10,0,-65);
 const culler=createSectorCuller(collectSectors(scene),{despawn:52});
 culler.configure({despawn:52,fogMatchesBackground:false});
 assert.equal(culler.apply(view).hidden,0);
 assert.equal(facade.visible,true);
});

test('instance bounds include all positions and frozen eligibility excludes moving proxies',()=>{
 const scene=new T.Scene();
 const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,2);
 o.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,0));
 o.setMatrixAt(1,new T.Matrix4().makeTranslation(70,0,0));
 o.matrixAutoUpdate=false;scene.add(o);
 assert.equal(isFrozenSector(o),false,'matrixAutoUpdate alone is used by moving crowd proxies');
 o.matrixWorldAutoUpdate=false;
 assert.equal(isFrozenSector(o),true);
 const [info]=collectSectors(scene);
 assert.ok(info.r>35);
 assert.ok(Math.abs(info.x-35)<.01);
 const baked=mesh(scene,'foo baked 1',0,0,0);
 baked.matrixAutoUpdate=false;baked.material=material.clone();baked.material.name='Sector bake';
 assert.equal(isFrozenSector(baked),true);
});

test('runtime applies masks after world update and always restores after the actual render',()=>{
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(runtime,/profile\.maxDraws===undefined\?undefined:createSectorCuller\(collectSectors\(livingRoot\)\.filter/);
 const frame=runtime.slice(runtime.indexOf('const renderFrame='),runtime.indexOf('const previousOnLoad='));
 assert.match(frame,/sectorCuller\.apply\(camera\)[\s\S]*renderer\.render\(activeScene,camera\)[\s\S]*finally\{sectorCuller\?\.restore\(\)/);
 const tick=runtime.slice(runtime.indexOf('function tick(now:'),runtime.indexOf('return {\n    ready,'));
 assert.ok(tick.indexOf('world.update(')>=0);
 assert.ok(tick.indexOf('try{renderFrame()')>tick.indexOf('world.update('));
 assert.doesNotMatch(tick,/sectorCuller\.apply/);
});
