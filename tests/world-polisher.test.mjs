import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context})};
T.TextureLoader.prototype.load=function(_url,onLoad){const texture=new T.Texture();onLoad?.(texture);return texture;};

const load=async file=>import(await sourceURL(new URL(`../src/world/${file}`,import.meta.url).pathname));
const [{createNightSky},{createPalette},{createTownMaterials},{InstancedProps},{addSideStreetCarts},{buildLanternQuarter}]=await Promise.all([
  load('night-sky.ts'),load('materials.ts'),load('town-materials.ts'),load('prop-instancing.ts'),load('side-street-carts.ts'),load('lantern-quarter.ts'),
]);

const close=(actual,expected,tolerance=.001)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} is not within ${tolerance} of ${expected}`);

test('night grade changes the existing dome without adding sky draws or lights',()=>{
  const scene=new T.Scene(),sky=createNightSky(scene),root=scene.getObjectByName('Moon stars and celebration fireworks');
  assert.ok(root);
  assert.equal(root.children.length,26);
  assert.equal(root.children.filter(object=>object.isPoints).length,20);
  let lights=0;root.traverse(object=>{if(object.isLight)lights++;});
  assert.equal(lights,0);
  sky.update(12,true,1,undefined,false,720,1);
  const dome=root.children.find(object=>object.geometry?.type==='SphereGeometry');
  assert.equal(dome.material.uniforms.nightMix.value,1);
  assert.match(dome.material.fragmentShader,/mix\(color,nightColor,nightMix\)/);
  assert.match(dome.material.fragmentShader,/1\.0-smoothstep\(\.08,\.62,nightMix\)/);
  sky.dispose();
});

test('town glass and paving use subdued existing finishes and shared maps',()=>{
  const town=createTownMaterials(createPalette());
  assert.ok(town.window.roughness>=.6&&town.window.metalness<=.05);
  assert.ok(town.window.emissiveIntensity>.4&&town.window.emissiveIntensity<=.6);
  assert.ok(town.paving.roughness>=.95);
  assert.ok(town.paving.map&&town.paving.normalMap&&town.paving.roughnessMap);
  close(town.paving.normalScale.x,.5);
  close(town.paving.normalScale.y,.5);
});

test('market carts meet the street and keep props in the existing instanced batches',()=>{
  const root=new T.Group(),props=new InstancedProps(root);
  addSideStreetCarts(props,0);
  assert.equal(props.instanceCount,23);
  assert.equal(props.templateCount,5);
  const batches=props.flush();
  assert.equal(batches.length,5);
  const cart=batches.find(mesh=>mesh.name==='Detail lane side-street food cart');
  const tray=batches.find(mesh=>mesh.name==='Detail lane pan de muerto tray');
  const steam=batches.find(mesh=>mesh.name==='Detail lane warm cart steam puff');
  assert.ok(cart&&tray&&steam);
  const matrix=new T.Matrix4();
  cart.geometry.computeBoundingBox();
  cart.getMatrixAt(0,matrix);close(cart.geometry.boundingBox.min.y+matrix.elements[13],0);close(matrix.elements[13],-.13);
  tray.getMatrixAt(0,matrix);close(matrix.elements[13],1.28);
  steam.getMatrixAt(0,matrix);close(matrix.elements[13],1.39);
  assert.equal(cart.count,2);
  assert.equal(tray.count,2);
  assert.equal(steam.count,6);
});

test('both installed carts and their crates meet the actual court paving',()=>{
  const root=new T.Group(),palette=createPalette();
  buildLanternQuarter(root,new T.Group(),palette);
  root.updateMatrixWorld(true);
  const paving=[];
  root.traverse(object=>{if(object.isMesh&&object.material===palette.floor)paving.push(object);});
  const cart=root.getObjectByName('Detail lane side-street food cart');
  const tray=root.getObjectByName('Detail lane pan de muerto tray');
  const crate=root.getObjectByName('Detail lane fruit crate pyramid');
  assert.ok(cart&&tray&&crate);
  assert.equal(cart.count,2);

  const {position,color}=cart.geometry.attributes;
  const iron=new T.Color('#342d29'),point=new T.Vector3();
  const wheelBounds=[-1,1].map(side=>{
    const bounds=new T.Box3();
    for(let i=0;i<position.count;i++){
      if(Math.abs(position.getX(i)-side*.39)>.023||Math.abs(color.getX(i)-iron.r)>.0001)continue;
      bounds.expandByPoint(point.fromBufferAttribute(position,i));
    }
    const size=bounds.getSize(new T.Vector3());
    close(size.x,.045);close(size.y,.16);close(size.z,.16);
    return bounds;
  });
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),instance=new T.Matrix4();
  function worldMatrix(mesh,index){
    mesh.getMatrixAt(index,instance);
    return new T.Matrix4().multiplyMatrices(mesh.matrixWorld,instance);
  }
  function floorAt(x,z){
    ray.set(new T.Vector3(x,1,z),down);
    const hit=ray.intersectObjects(paving,false)[0];
    assert.ok(hit,`court paving missing at ${x}, ${z}`);
    return hit.point.y;
  }
  function nearbyProp(mesh,x,z){
    for(let i=0;i<mesh.count;i++){
      const matrix=worldMatrix(mesh,i),e=matrix.elements;
      if(Math.abs(e[12]-x)<.001&&Math.abs(e[14]-z)<.001){
        mesh.geometry.computeBoundingBox();
        return mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
      }
    }
    assert.fail(`${mesh.name} missing at ${x}, ${z}`);
  }
  cart.geometry.computeBoundingBox();
  for(let i=0;i<cart.count;i++){
    const matrix=worldMatrix(cart,i),x=matrix.elements[12],z=matrix.elements[14];
    for(const bounds of wheelBounds){
      const wheel=bounds.clone().applyMatrix4(matrix),center=wheel.getCenter(new T.Vector3());
      close(wheel.min.y,floorAt(center.x,center.z));
    }
    close(nearbyProp(crate,x+.58,z).min.y,floorAt(x+.58,z));
    close(nearbyProp(tray,x,z+.02).min.y,cart.geometry.boundingBox.clone().applyMatrix4(matrix).max.y);
  }
});
