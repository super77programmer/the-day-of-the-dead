import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import * as T from 'three';
import {sourceURL} from '../tests/helpers/source-loader.mjs';

const load=async path=>import(await sourceURL(fileURLToPath(new URL(`../src/${path}`,import.meta.url))));
const point=new T.Vector3(),matrix=new T.Matrix4();
const inside=(p,box,margin)=>p.x>box.min.x+margin&&p.x<box.max.x-margin&&p.y>box.min.y+margin&&p.y<box.max.y-margin&&p.z>box.min.z+margin&&p.z<box.max.z-margin;
const box=(x,y,z,w,h,d)=>new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d));
function vertices(mesh,transform,visit){
  const vertices=mesh.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++)visit(point.fromBufferAttribute(vertices,i).applyMatrix4(transform));
}
function inventory(mesh){
  if(!mesh?.isMesh)throw new Error('Expected audited mesh');
  const geometry=mesh.geometry,colors=geometry.getAttribute('color'),swatches=new Set();
  for(let i=0;i<(colors?.count??0);i++)swatches.add(`${colors.getX(i)},${colors.getY(i)},${colors.getZ(i)}`);
  return {triangles:(geometry.index?.count??geometry.getAttribute('position').count)/3,swatches:swatches.size};
}

export async function auditCharacterAssets(){
  const priorDocument=globalThis.document,priorLoad=T.TextureLoader.prototype.load;
  const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
  T.TextureLoader.prototype.load=function(){return new T.Texture();};
  try{
    const {createPalette}=await load('world/materials.ts');
    const {createStreetLife}=await load('world/street-life.ts');
    const {buildEntranceHome}=await load('world/entrance-home.ts');
    const {buildMarketInterior}=await load('interiors/market/build.ts');
    const {MARKET_INTERIOR_SITES}=await load('interiors/market/catalog.ts');
    const palette=createPalette(),street=createStreetLife(new T.Group(),palette);
    const find=name=>street.root.getObjectByName(`Street life · ${name}`);
    const adult=find('adult heads'),child=find('child heads'),guitar=find('guitars');
    const assets={adultFace:inventory(adult),childFace:inventory(child),tunic:inventory(find('adult bodies')),guitar:inventory(guitar),hands:inventory(find('hands')),footwear:inventory(find('adult shoes'))};
    const streetReport={batches:street.root.children.length,validProps:true,trackedPoseCounts:{},floorClearance:1,stanceLift:0};
    const tracked={guitar:['guitar-celebration','adult',0],dance:['dance-celebration','adult',1],shopping:['basket-street-south','adult',1],walk:['play-plaza','child',1],idle:['guitar-celebration','adult',0]};
    const poses=Object.fromEntries(Object.keys(tracked).map(key=>[key,new Set()]));
    const propByRole={sweep:'brooms',cook:'market dough',hang:'papel picado poles',guitar:'guitars',basket:'market baskets',play:'children pennants'};
    for(let frame=0;frame<=60;frame++){
      street.update(frame/30,true,new T.Vector3(-6,1.65,-32),undefined,.7);
      for(const [role,batch] of Object.entries(propByRole)){
        const mesh=find(batch),active=street.actors.filter(a=>a.active&&a.role===role);
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          streetReport.validProps&&=(Math.abs(matrix.determinant())>1e-6)===active.some(a=>a.propSlot===i);
        }
      }
      for(const [clip,[station,age,hand]] of Object.entries(tracked)){
        const actor=street.actors.find(a=>a.station.id===station&&a.active);
        if(!actor)continue;
        const mesh=clip==='idle'?find('adult heads'):clip==='guitar'||clip==='shopping'?find('hands'):find(`${age} shoes`);
        const slot=clip==='idle'?actor.slot:clip==='guitar'||clip==='shopping'?(actor.slot+(actor.child?adult.count:0))*2+hand:actor.slot*2+hand;
        mesh.getMatrixAt(slot,matrix);poses[clip].add(matrix.elements.map(x=>x.toFixed(4)).join(','));
        if(clip==='walk'||clip==='dance'){
          const soles=[0,1].map(side=>{
            mesh.getMatrixAt(actor.slot*2+side,matrix);let min=Infinity;
            vertices(mesh,matrix,p=>{min=Math.min(min,p.y);});return min;
          });
          streetReport.floorClearance=Math.min(streetReport.floorClearance,...soles);
          streetReport.stanceLift=Math.max(streetReport.stanceLift,Math.min(...soles));
        }
      }
    }
    for(const [clip,samples] of Object.entries(poses))streetReport.trackedPoseCounts[clip]=samples.size;
    street.dispose();

    const fixed=new T.Group(),actors=new T.Group(),home=buildEntranceHome(fixed,palette,actors);
    fixed.updateMatrixWorld(true);
    const pianist=actors.getObjectByName('Girl playing piano in music salon');
    const instrument=fixed.getObjectByName('Family upright wooden piano');
    const cabinet=new T.Box3().setFromObject(instrument.children.find(o=>o.userData.solid==='salon upright piano'));
    const bench=new T.Box3().setFromObject(instrument.children.find(o=>o.userData.solid==='piano bench'));
    const keys=new T.Box3().setFromObject(instrument.children[1]);
    const blackKeys=instrument.children.slice(2,14).map(key=>new T.Box3().setFromObject(key));
    const wrists=['Left wrist','Right wrist'].map(name=>pianist.getObjectByName(name));
    const ranges=wrists.map(()=>({min:Infinity,max:-Infinity}));
    const piano={cabinetHits:0,benchHits:0,blackKeyHits:0,floor:Infinity,keyClearances:ranges};
    for(let frame=0;frame<=60;frame++){
      home.update(frame/30,true);actors.updateMatrixWorld(true);
      pianist.traverse(o=>{if(o.isMesh)vertices(o,o.matrixWorld,p=>{
        piano.floor=Math.min(piano.floor,p.y);
        if(inside(p,cabinet,.005))piano.cabinetHits++;
        if(inside(p,bench,.01))piano.benchHits++;
      });});
      wrists.forEach((w,i)=>{
        let low=Infinity;
        w.traverse(o=>{if(o.isMesh)vertices(o,o.matrixWorld,p=>{
          if(blackKeys.some(key=>inside(p,key,.003)))piano.blackKeyHits++;
          if(p.x>keys.min.x&&p.x<keys.max.x&&p.z>keys.min.z&&p.z<keys.max.z)low=Math.min(low,p.y-keys.max.y);
        });});
        ranges[i].min=Math.min(ranges[i].min,low);ranges[i].max=Math.max(ranges[i].max,low);
      });
    }

    const market=MARKET_INTERIOR_SITES.map(site=>{
      const built=buildMarketInterior(new T.Group(),palette,site);
      const {width:w,depth:d}=site;
      const cabinet=box(w/2-.52,.49,-d/2,.82,.96,d-1.36),counter=box(w/2-.52,.99,-d/2,.94,.08,d-1.24);
      const table=box(0,.43,-.88,Math.min(1.45,w*.34),.82,.58),tableTop=box(0,.86,-.88,Math.min(1.55,w*.36),.07,.66);
      const rigs=built.group.children.filter(o=>o.isInstancedMesh&&/vendors|vendor |customers|hands|forearms/.test(o.name));
      const heads=rigs.find(o=>o.name.endsWith(' · faces')),hands=rigs.find(o=>o.name.endsWith(' · left hands')),frames=new Set();
      let fixtureHits=0;
      for(let frame=0;frame<=30;frame++){
        built.update(frame/20,true);
        heads.getMatrixAt(1,matrix);const gaze=matrix.elements.join(',');
        hands.getMatrixAt(1,matrix);frames.add(gaze+matrix.elements.join(','));
        for(const mesh of rigs)for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          vertices(mesh,matrix,p=>{if([cabinet,counter,table,tableTop].some(b=>inside(p,b,.01)))fixtureHits++;});
        }
      }
      return {id:site.id,batches:rigs.length,fixtureHits,shoppingPoses:frames.size};
    });
    return {method:'CPU geometry and sampled animation; vertices tested against piano/bench and market fixture bounds',assets,street:streetReport,piano,market};
  }finally{
    if(priorDocument===undefined)delete globalThis.document;else globalThis.document=priorDocument;
    T.TextureLoader.prototype.load=priorLoad;
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await auditCharacterAssets(),null,2));
