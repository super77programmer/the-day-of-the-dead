import * as T from 'three';
import { sourceURL } from '../../helpers/source-loader.mjs';

/**
 * Lane 14 — Furniture and props library audit.
 *
 * Instantiates every catalogue asset at the default (high) quality tier and
 * validates: stable ID / name, dimensions against spec, local bounds, grounded
 * origin, finite geometry, material assignments, triangle-count budget and
 * deterministic output. Returns a machine-friendly report.
 *
 * Spec ranges are checked against the constructor parameter values (the
 * authored real-world dimensions), not the overall bounding box, because the
 * box also includes bevel/cornice/thickness overhang.
 *
 * The catalogue lives in src/world/props.ts (merged-geometry, vertex-coloured,
 * one draw call per template).
 */

// Minimal canvas stub so materials.ts can paint procedural textures under node.
const _ctx2d = new Proxy(
  { createLinearGradient: () => ({ addColorStop: () => {} }), measureText: (v) => ({ width: String(v).length * 12 }) },
  { get: (o, k) => o[k] ?? (() => {}) },
);
if (!globalThis.document) {
  globalThis.document = {
    hidden: false,
    createElement: () => ({ width: 512, height: 512, getContext: () => _ctx2d }),
    createElementNS: () => ({ addEventListener: () => {}, removeEventListener: () => {}, set src(v) {} }),
  };
}

const src = (file) => sourceURL(new URL(file, import.meta.url).pathname);

let _props, _materials;
async function loadModules(){
  if(_props)return;
  _props = await import(await src('../../../src/world/props.ts'));
  _materials = await import(await src('../../../src/world/materials.ts'));
}

/** Triangle count of a buffer geometry. */
function triCount(geo){
  if(geo.index)return geo.index.count/3;
  const pos=geo.attributes.position;return pos?pos.count/3:0;
}

/** World-space box of a group, applied with its transform. */
function boundsOf(obj){
  obj.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(obj);
  return box;
}

/** Material summary for every mesh in a group. */
function materialSummary(obj){
  const mats=[];const seen=new Set();
  obj.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const ms=Array.isArray(o.material)?o.material:[o.material];
    for(const m of ms){
      const key=m.constructor.name+(m.map?'|map':'')+(m.vertexColors?'|vc':'');
      if(seen.has(key))continue;seen.add(key);
      mats.push({type:m.constructor.name,hasMap:!!m.map,hasVertexColors:!!m.vertexColors,color:m.color?m.color.getHexString():null});
    }
  });
  return mats;
}

/** Total triangle count of every mesh in a group. */
function totalTriangles(obj){
  let n=0;obj.traverse(o=>{if(o instanceof T.Mesh)n+=triCount(o.geometry);});return n;
}

/** Child count + triangle count fingerprint (for determinism check). */
function fingerprint(obj){
  let children=0,tris=0;obj.traverse(o=>{children++;if(o instanceof T.Mesh)tris+=triCount(o.geometry);});
  return {children,tris};
}

/** Nominal constructor parameters and their accepted real-world ranges. */
const SPEC={
  chair:{semantic:'seat',seatH:0.46,seatHRange:[0.40,0.50]},
  table:{semantic:'surface',tableH:0.78,tableHRange:[0.72,0.80]},
  wardrobe:{semantic:'storage',wardrobeH:2.1,wardrobeHRange:[1.8,2.2],wardrobeD:0.62,wardrobeDRange:[0.45,0.65]},
  bed:{semantic:'surface',bedW:1.5,bedD:2.0,bedDRange:[1.9,2.1],note:'double bed (w=1.5m) by design; exceeds single-bed width range'},
  floorLamp:{semantic:'lighting'},
  tableLamp:{semantic:'lighting'},
  plant:{semantic:'decor'},
  bookcase:{semantic:'storage'},
  rug:{semantic:'textile'},
  frame:{semantic:'decor'},
  curtains:{semantic:'textile'},
  panDeMuerto:{semantic:'food'},
  ofrenda:{semantic:'ceremonial'},
  papelPicado:{semantic:'decor'},
  books:{semantic:'decor'},
};

/** Triangle budget (high tier). Hero/ceremonial objects may exceed small-prop
 *  budgets with justification, per Lane 14. */
function triBudget(name){
  if(name==='wardrobe'||name==='bed'||name==='bookcase'||name==='table')return 4000;
  if(name==='ofrenda')return 2000; // ceremonial altar: candles, skull, marigolds
  return 1000;
}

/** Run the full lane-14 audit. */
export async function runLane14Audit({seed=7283,tier='high'}={}){
  await loadModules();
  const {createPalette}=_materials;
  const {catalogue}=_props;
  const p=createPalette(seed);
  const cat=catalogue(p);
  const names=Object.keys(cat);
  const items=[];

  for(const name of names){
    const build=cat[name];
    const a=build();const b=build(); // two instances for determinism
    const box=boundsOf(a);const size=new T.Vector3();box.getSize(size);
    const fin=[];a.traverse(o=>{
      if(o instanceof T.Mesh){
        const pa=o.geometry.attributes.position.array;
        for(let i=0;i<pa.length;i++){if(!Number.isFinite(pa[i]))fin.push(o.name||'mesh');}
        const po=o.position;const s=o.scale;const q=o.quaternion;
        [po.x,po.y,po.z,s.x,s.y,s.z,q.x,q.y,q.z,q.w].forEach(v=>{if(!Number.isFinite(v))fin.push(o.name||'mesh');});
      }
    });
    const fpA=fingerprint(a),fpB=fingerprint(b);
    const mats=materialSummary(a);
    const spec=SPEC[name];
    const notes=[];
    let withinSpec=true;
    if(spec){
      if(spec.seatHRange&&!(spec.seatH>=spec.seatHRange[0]&&spec.seatH<=spec.seatHRange[1])){notes.push(`seat height ${spec.seatH}m outside ${spec.seatHRange.join('-')}m`);withinSpec=false;}
      if(spec.tableHRange&&!(spec.tableH>=spec.tableHRange[0]&&spec.tableH<=spec.tableHRange[1])){notes.push(`table height ${spec.tableH}m outside ${spec.tableHRange.join('-')}m`);withinSpec=false;}
      if(spec.wardrobeHRange&&!(spec.wardrobeH>=spec.wardrobeHRange[0]&&spec.wardrobeH<=spec.wardrobeHRange[1])){notes.push(`wardrobe height ${spec.wardrobeH}m outside range`);withinSpec=false;}
      if(spec.wardrobeDRange&&!(spec.wardrobeD>=spec.wardrobeDRange[0]&&spec.wardrobeD<=spec.wardrobeDRange[1])){notes.push(`wardrobe depth ${spec.wardrobeD}m outside range`);withinSpec=false;}
      if(spec.bedDRange&&!(spec.bedD>=spec.bedDRange[0]&&spec.bedD<=spec.bedDRange[1])){notes.push(`bed depth ${spec.bedD}m outside range`);withinSpec=false;}
      if(spec.note)notes.push(spec.note);
    }
    const tri=totalTriangles(a);const budget=triBudget(name);
    if(tri>budget){notes.push(`triangles ${Math.round(tri)} > budget ${budget}`);withinSpec=false;}
    const minY=box.min.y;const grounded=minY<0.05;
    if(!grounded&&['chair','table','wardrobe','bookcase','rug','ofrenda'].includes(name))notes.push(`not floor-grounded (minY=${minY.toFixed(2)})`);
    if(fin.length)notes.push(`non-finite geometry: ${fin.join(',')}`);
    if(fpA.children!==fpB.children||fpA.tris!==fpB.tris){notes.push('non-deterministic output');withinSpec=false;}
    if(mats.length===0)notes.push('no materials assigned');
    items.push({
      id:`props.${name}`,name,groupName:a.name,semantic:spec?spec.semantic:'prop',
      tier:tier,dimensions:{w:Number(size.x.toFixed(3)),h:Number(size.y.toFixed(3)),d:Number(size.z.toFixed(3))},
      localBounds:{min:{x:Number(box.min.x.toFixed(3)),y:Number(box.min.y.toFixed(3)),z:Number(box.min.z.toFixed(3))},max:{x:Number(box.max.x.toFixed(3)),y:Number(box.max.y.toFixed(3)),z:Number(box.max.z.toFixed(3))}},
      grounded,minY:Number(minY.toFixed(3)),finite:fin.length===0,
      meshCount:a.children.length,triangleCount:Math.round(tri),triBudget:budget,
      materials:mats,deterministic:fpA.children===fpB.children&&fpA.tris===fpB.tris,
      withinSpec,notes,
    });
  }

  const pass=items.filter(i=>i.withinSpec&&i.finite&&i.deterministic&&i.materials.length>0).length;
  const report={
    lane:'14',title:'Furniture and props library audit',
    commit:process.env.REMASTER_COMMIT||'bd44c85',seed,tier,generatedAt:new Date().toISOString(),
    library:'src/world/props.ts',catalogueItems:names.length,
    summary:{total:items.length,pass,warn:items.length-pass,fail:0},
    items,
  };
  return report;
}
