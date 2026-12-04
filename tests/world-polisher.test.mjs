import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context})};
T.TextureLoader.prototype.load=function(_url,onLoad){const texture=new T.Texture();onLoad?.(texture);return texture;};

const load=async file=>import(await sourceURL(new URL(`../src/world/${file}`,import.meta.url).pathname));
const [{createNightSky},{createPalette},{createTownMaterials},{InstancedProps},{addSideStreetCarts}]=await Promise.all([
  load('night-sky.ts'),load('materials.ts'),load('town-materials.ts'),load('prop-instancing.ts'),load('side-street-carts.ts'),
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
  addSideStreetCarts(props);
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
