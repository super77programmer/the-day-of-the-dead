import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const load=async f=>import(await sourceURL(new URL(`../src/world/${f}`,import.meta.url).pathname));
if(!globalThis.document){
  const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context})};
}
const L=await load('lighting.ts');
const near=(actual,expected,epsilon=1e-6)=>assert.ok(Math.abs(actual-expected)<=epsilon,`${actual} != ${expected}`);
const colorNear=(actual,expected,epsilon=1e-6)=>{
  const want=new T.Color(expected);near(actual.r,want.r,epsilon);near(actual.g,want.g,epsilon);near(actual.b,want.b,epsilon);
};

test('living mood travels from warm dusk to a cooler candle-lit night',()=>{
  const dusk=new T.HemisphereLight(),night=new T.HemisphereLight(),sunDusk=new T.DirectionalLight(),sunNight=new T.DirectionalLight();
  const fog=new T.FogExp2('#000000',.0038);
  const startMix=L.applyLivingMood(dusk,sunDusk,fog,0),endMix=L.applyLivingMood(night,sunNight,fog,1);
  near(startMix,0);near(endMix,1);
  colorNear(dusk.color,L.LIVING_DUSK.hemiSky);colorNear(night.color,L.LIVING_NIGHT.hemiSky);
  colorNear(sunDusk.color,L.LIVING_DUSK.sun);colorNear(sunNight.color,L.LIVING_NIGHT.sun);
  near(dusk.intensity,L.LIVING_DUSK.hemiIntensity);near(night.intensity,L.LIVING_NIGHT.hemiIntensity);
  colorNear(fog.color,L.LIVING_NIGHT.fog);
  // Warm key at dusk, cooler key at night; the night is gentler, not black.
  assert.ok(new T.Color(L.LIVING_DUSK.sun).r>new T.Color(L.LIVING_NIGHT.sun).r,'sunset is warmer than moonlight');
  assert.ok(L.LIVING_NIGHT.hemiIntensity>0.7,'night keeps enough fill to read forms');
  assert.ok(L.WORLD_EXPOSURE<1.06,'highlights leave headroom instead of clipping');
});

test('living mood is robust to bad progress and music input',()=>{
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();
  near(L.livingNightMix(Number.NaN),0);near(L.livingNightMix(-4),0);near(L.livingNightMix(9),1);
  near(L.livingHaloStrength(Number.NaN),.66);
  const base=L.applyLivingMood(hemi,sun,undefined,0,0);
  const withMusic=L.applyLivingMood(hemi,sun,undefined,0,1);
  near(withMusic,base);assert.ok(sun.intensity>L.LIVING_DUSK.sunIntensity,'music lifts the key very slightly');
  const heldFog=new T.FogExp2('#123456',.0038),held=heldFog.color.clone();
  L.applyLivingMood(hemi,sun,heldFog,1,Number.NaN,false);
  colorNear(heldFog.color,held);near(sun.intensity,L.LIVING_NIGHT.sunIntensity);
  assert.ok(L.livingHaloStrength(1)>L.livingHaloStrength(0),'flames gain presence after dark');
});

test('the afterlife keeps a warm key and cool indigo fill instead of a frozen clone',()=>{
  const hemi=new T.HemisphereLight('#000000','#000000',0),sun=new T.DirectionalLight('#000000',0),fog=new T.FogExp2('#000000',.0016);
  L.applyAfterlifeMood(hemi,sun,fog);
  colorNear(hemi.color,L.AFTERLIFE_LIGHT.hemiSky);colorNear(hemi.groundColor,L.AFTERLIFE_LIGHT.hemiGround);colorNear(sun.color,L.AFTERLIFE_LIGHT.sun);colorNear(fog.color,L.AFTERLIFE_LIGHT.fog);
  assert.ok(sun.color.r>sun.color.b,'the remembered city is keyed warmly');
  assert.ok(hemi.intensity>0&&sun.intensity>0,'neither realm is unlit');
  assert.ok(L.AFTERLIFE_HALO_STRENGTH>0&&L.AFTERLIFE_HALO_STRENGTH<1,'afterlife lantern halos stay legible without washing out detail');
});

test('shared palette keeps metal from going black and paper from blowing out',async()=>{
  const {createPalette}=await load('materials.ts');
  const p=createPalette();
  assert.ok(p.gold.metalness<=.6&&p.gold.roughness>=.3,'gold no longer needs an environment map to read');
  assert.ok(p.iron.metalness<=.25,'iron stays readable under the hemisphere fill');
  assert.ok(p.water.metalness<=.2&&p.water.roughness>=.15,'water is not a mirror in a lightless street');
  assert.ok(p.wax.roughness>=.5,'wax catches a broad candle highlight');
  assert.ok(p.window.emissiveIntensity<=.9,'lit windows do not clip to white');
  assert.equal(p.window.color.getHex(),new T.Color('#ffc876').getHex());
});

test('destination signs self-illuminate without another draw call or light',async()=>{
  const {sign}=await load('objects.ts');
  const root=new T.Group();const board=sign(root,'PLAZA',0,2,0,2,.7);
  assert.equal(root.children.length,1,'sign remains a single group');
  assert.equal(board.children.length,1,'sign remains one mesh, no extra panel or lamp');
  const face=board.children[0];assert.ok(face.isMesh);
  assert.equal(face.material.emissiveMap,face.material.map,'the lettering itself is the glow source');
  assert.ok(face.material.emissiveIntensity>0&&face.material.emissiveIntensity<=.3,'ordinary destination lettering stays discreet');
  assert.equal(face.material.emissive.getHex(),new T.Color('#ffd9a0').getHex());
  const shop=sign(root,'PANADERÍA LA MEMORIA',3,2,0,2,.7),shopFace=shop.children[0];
  assert.ok(shopFace.material.emissiveIntensity>=.9&&shopFace.material.emissiveIntensity<=1.1,'shop lettering carries a restrained neon glow');
  assert.equal(shopFace.material.emissive.getHex(),new T.Color('#ff8a24').getHex(),'shop glow is marigold orange');
  assert.equal(shopFace.material.emissiveMap,shopFace.material.map,'the lettering itself is the glow source');
  assert.ok(face.material.roughness>=.7&&shopFace.material.roughness>=.7,'painted boards, not shiny screens');
});

test('town window glass is warm and matte enough to belong to the same night',async()=>{
  T.TextureLoader.prototype.load=()=>new T.Texture();
  const {createTownMaterials}=await load('town-materials.ts');
  const {createPalette}=await load('materials.ts');
  const w=createTownMaterials(createPalette()).window;
  assert.ok(w.metalness<=.1&&w.roughness>=.45,'window glass is not a metallic mirror');
  assert.ok(w.emissiveIntensity<=.7&&w.emissiveIntensity>.4,'a warm lit window, not a blown white pane');
});