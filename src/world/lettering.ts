import * as T from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {mergeGroups} from 'three/addons/utils/BufferGeometryUtils.js';
import typeface from './remembrance-font.json';
import {letteringEntry,letteringFrame} from './lettering-frame.mjs';
import {LETTERING_COPY} from './lettering-copy.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {HOME_LAYOUT} from './home-layout.mjs';

const font=new FontLoader().parse(typeface);
/**
 * Three's glyph parser decides which contours are holes by winding and a single containment pass, which
 * mis-nests letters with two counters: the double-storey “g” lost its body and rendered as a dot.
 * Rebuild the nesting from actual containment so every counter is cut from the right outline.
 */
export function letterShapes(text:string,size:number){
  const contours=font.generateShapes(text,size).flatMap(shape=>[shape as T.Path,...shape.holes]).map(path=>({path,points:path.getPoints(4),depth:0,shape:undefined as T.Shape|undefined}));
  const inside=(point:T.Vector2,polygon:T.Vector2[])=>{let hit=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
  const containers=contours.map(c=>contours.filter(o=>o!==c&&o.points.length>2&&inside(c.points[0],o.points)));
  contours.forEach((c,i)=>{c.depth=containers[i].length;});
  const shapes:T.Shape[]=[];
  contours.forEach(c=>{if(c.depth%2===0){c.shape=new T.Shape();c.shape.curves=c.path.curves;c.shape.currentPoint.copy(c.path.currentPoint);shapes.push(c.shape);}});
  contours.forEach((c,i)=>{if(c.depth%2===1){const owner=containers[i].find(o=>o.depth===c.depth-1);const hole=new T.Path();hole.curves=c.path.curves;hole.currentPoint.copy(c.path.currentPoint);owner?.shape?.holes.push(hole);}});
  return shapes;
}
type LetterSpec={id:string;english:string;spanish:string;position:number[];rotation:number;width:number;marker?:boolean;portraitScale?:number;portraitX?:number;maxHeight?:number;plaque?:boolean};
const specs:LetterSpec[]=[
  {id:'street',...LETTERING_COPY['street'],position:[0,3.12,-16],rotation:0,width:5.2,portraitScale:.34,portraitX:-1.0},
  {id:'home',...LETTERING_COPY['home'],position:[-12.1,2.95,-21],rotation:Math.PI/2,width:4.1},
  {id:'family',...LETTERING_COPY['family'],position:[-10.5,2.35,-11.2],rotation:Math.PI,width:2.2},
  {id:'playroom',...LETTERING_COPY['playroom'],position:[-22.55,5.98,-12.35],rotation:Math.PI/2,width:2.5},
  {id:'celebration',...LETTERING_COPY['celebration'],position:[-21.35,3.2,-28.4],rotation:Math.PI/2,width:5},
  {id:'plazuela',...LETTERING_COPY['plazuela'],position:[-45.6,4.48,-26.65],rotation:Math.PI/2,width:5.8,portraitScale:.58,plaque:true},
  {id:'everyday-street',...LETTERING_COPY['everyday-street'],position:[-39.45,2.75,-44.65],rotation:1.48,width:2.5},
  {id:'plaza',...LETTERING_COPY['plaza'],position:[0,3.08,-47.15],rotation:0,width:3.5},
  {id:'garden',...LETTERING_COPY['garden'],position:[56.6,2.45,-3.76],rotation:MEMORIAL.facing,width:2.7},
  {id:'crossing',...LETTERING_COPY['crossing'],position:[27.2,4.1,-51.5],rotation:-Math.PI/2,width:5},
  {id:'market',...LETTERING_COPY['market'],position:[35,4.8,-39.4],rotation:Math.PI,width:5.3},
  {id:'avenue',...LETTERING_COPY['avenue'],position:[35.7,3.6,-15.4],rotation:Math.PI,width:4.6},
  {id:'cemetery',...LETTERING_COPY['cemetery'],position:[55,4.15,-21],rotation:-Math.PI/2,width:4.5},
  {id:'graves',...LETTERING_COPY['graves'],position:[61,2.4,-10],rotation:-Math.PI/2,width:2.4},
  {id:'workshop',...LETTERING_COPY['workshop'],position:[HOME_LAYOUT.textX,2.6,-28.1],rotation:Math.PI/2,width:3.6},
  {id:'kitchen',...LETTERING_COPY['kitchen'],position:[HOME_LAYOUT.textX,2.6,-21.4],rotation:Math.PI/2,width:3.6},
  {id:'preparation',...LETTERING_COPY['preparation'],position:[HOME_LAYOUT.textX,2.93,-13.9],rotation:Math.PI/2,width:3.6,maxHeight:.22,portraitScale:.78,plaque:true},
  {id:'farewell',...LETTERING_COPY['farewell'],position:[57.8,58,-56],rotation:0,width:7.4},
  {id:'underworld',...LETTERING_COPY['underworld'],position:[58,90.2,-112.0],rotation:0,width:7.2},
  {id:'welcome-home',...LETTERING_COPY['welcome-home'],position:[-3.4,3.85,-21],rotation:Math.PI/2,width:3.1,marker:true},
  {id:'family-door',...LETTERING_COPY['family-door'],position:[-10.35,2.68,-17.05],rotation:Math.PI,width:2.1,marker:true},
  {id:'party-door',...LETTERING_COPY['party-door'],position:[-8.6,3.7,-32.7],rotation:Math.PI,width:2.6,marker:true},
  {id:'parade-way',...LETTERING_COPY['parade-way'],position:[0,3.6,-35],rotation:0,width:2.8,marker:true},
  {id:'market-way',...LETTERING_COPY['market-way'],position:[14.1,3.8,-51.5],rotation:-Math.PI/2,width:3,marker:true},
  {id:'gatherings',...LETTERING_COPY['gatherings'],position:[-5.6,3.1,-44.4],rotation:.35,width:2,marker:true},
];
const bounds=new T.Box3(),letterPoint=new T.Vector3();
/** Margin to the screen edge, in NDC, for the complete bilingual sign. */
export function letteringSafeMargin(group:T.Object3D,view:T.PerspectiveCamera){
  view.updateMatrixWorld();
  bounds.setFromObject(group);
  let margin=1;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    letterPoint.set(x,y,z).applyMatrix4(view.matrixWorldInverse);
    if(letterPoint.z>=-view.near)return -1;
    letterPoint.applyMatrix4(view.projectionMatrix);
    margin=Math.min(margin,1-Math.abs(letterPoint.x),1-Math.abs(letterPoint.y));
  }
  return margin;
}
export function createLettering(scene:T.Scene,{prepareNearby=false}={}){
  function build(spec:LetterSpec){
    const group=new T.Group();group.name=`SpatialLettering-${spec.id}`;group.position.fromArray(spec.position);group.rotation.y=spec.rotation;scene.add(group);
    const make=(text:string)=>{
      const geometry=new T.ExtrudeGeometry(letterShapes(text,.45),{depth:.078,curveSegments:2,bevelEnabled:true,bevelSegments:1,bevelThickness:.008,bevelSize:.006});mergeGroups(geometry);geometry.computeBoundingBox();const size=new T.Vector3();geometry.boundingBox!.getSize(size);geometry.center();
      const front=spec.plaque?new T.MeshBasicMaterial({color:'#fff0c8',transparent:true,opacity:0,depthWrite:false,toneMapped:false}):new T.MeshStandardMaterial({color:'#fff0c8',emissive:'#b46a30',emissiveIntensity:.22,roughness:.48,transparent:true,opacity:0,depthWrite:false});
      const edge=new T.MeshStandardMaterial({color:'#a6602d',roughness:.4,metalness:.25,transparent:true,opacity:0,depthWrite:false});
      const mesh=new T.Mesh(geometry,[front,edge]);group.add(mesh);return {mesh,materials:[front,edge],width:size.x,height:size.y};
    };
    const english=make(spec.english),spanish=make(spec.spanish);
    const w=Math.max(english.width,spanish.width),h=Math.max(english.height,spanish.height);
    const scale=Math.min(spec.width/w,(spec.maxHeight??Infinity)/h);
    group.scale.setScalar(scale);
    // A local matte ground behind just these two titles, never a screen overlay.
    // Keep the plate behind the whole glyph sweep during the bilingual crossfade.
    const plaque=spec.plaque?new T.Mesh(
      new T.PlaneGeometry(w+.20/scale,h+.055/scale),
      new T.MeshBasicMaterial({color:'#211923',transparent:true,opacity:0,depthWrite:false,toneMapped:false}),
    ):undefined;
    if(plaque){plaque.name=`Lettering contrast plate · ${spec.id}`;plaque.position.z=-(w*.025+.13);group.add(plaque);group.visible=false;}
    if(prepareNearby)group.visible=false;
    return {spec,group,english,spanish,scale,plaque};
  }
  const entries=new Map<string,ReturnType<typeof build>>();
  const prepare=(spec:LetterSpec)=>{if(!entries.has(spec.id))entries.set(spec.id,build(spec));};
  const byDistance=(spec:LetterSpec,camera:T.Vector3)=>(spec.position[0]-camera.x)**2+(spec.position[2]-camera.z)**2;
  const early=new Set(['street','home','welcome-home','family-door']);
  for(const spec of specs)if(!prepareNearby||early.has(spec.id))prepare(spec);
  let active='',age=0,entryAge=0,lastCamera=new T.Vector3(Infinity,Infinity,Infinity);
  // The chapter clock (when the sign changes language) and the entry clock (when
  // it fades up) are separate: the camera moving must never restart the language
  // handover, or the sign could only ever show its English line.
  let chapterStart=0,entryStart=0;
  return {
    get age(){return age;},
    /** Seconds since the current chapter began — the language clock. */
    get entryAge(){return entryAge;},
    /** Spend at most one idle task on an upcoming, still-hidden sign. */
    prewarmNext(camera:T.Vector3,nextId?:string){
      if(!prepareNearby)return false;
      const missing=specs.filter(spec=>!entries.has(spec.id));
      const target=missing.find(spec=>spec.id===nextId)??missing.sort((a,b)=>byDistance(a,camera)-byDistance(b,camera))[0];
      if(!target)return false;
      prepare(target);return true;
    },
    update(time:number,chapter:string,motion:boolean,aspect:number,camera:T.Vector3,view?:T.PerspectiveCamera,preparationFade=1){
      const changed=active!==chapter;
      if(changed){active=chapter;chapterStart=time;entryStart=time;}
      lastCamera.copy(camera);
      age=time-chapterStart;
      entryAge=time-entryStart;
      const entry=letteringEntry(entryAge,!motion);
      if(prepareNearby)for(const spec of specs){
        // Prepare before the frame that could reveal it, even for direct entry.
        if(spec.id===chapter||(spec.marker&&byDistance(spec,camera)<324))prepare(spec);
      }
      for(const e of entries.values()){
        if(e.spec.portraitX!==undefined)e.group.position.x=aspect<.8?e.spec.portraitX:e.spec.position[0];
        const dx=camera.x-e.group.position.x,dz=camera.z-e.group.position.z;
        if(e.spec.marker){
          const distSq=dx*dx+dz*dz;
          if(distSq>=324){e.group.visible=false;continue;}
          const opacity=T.MathUtils.smoothstep(Math.sqrt(distSq),3.5,6);
          e.group.visible=opacity>.001;
          if(!e.group.visible)continue;
          const dot=Math.sin(e.spec.rotation)*dx+Math.cos(e.spec.rotation)*dz;
          e.group.rotation.y=dot<0?e.spec.rotation+Math.PI:e.spec.rotation;
          e.english.materials.forEach(m=>m.opacity=opacity);e.english.mesh.visible=true;continue;
        }
        const visible=e.spec.id===chapter;
        if(!visible){e.group.visible=false;continue;}
        // Orient text front-side toward the camera hemisphere so 3D words NEVER appear mirrored/backwards from any approach angle
        const dot=Math.sin(e.spec.rotation)*dx+Math.cos(e.spec.rotation)*dz;
        e.group.rotation.y=dot<0?e.spec.rotation+Math.PI:e.spec.rotation;
        const frame=letteringFrame(age,!motion);
        e.group.visible=true;
        // A responsive, fixed world anchor; only its physical size adapts to a narrow view.
        e.group.scale.setScalar(e.scale*(aspect<.8?(e.spec.portraitScale??(e.spec.id==='family'?.5:.6)):1));
        e.english.mesh.position.z=frame.offset;e.spanish.mesh.position.z=-frame.offset;
        e.english.mesh.rotation.y=frame.offset*.7;e.spanish.mesh.rotation.y=-frame.offset*.7;
        // On a phone the departure swing can sweep the first letter outside
        // the frame before the next stop is selected. Fade the whole sign
        // before that happens instead of clipping a word. The art stays put.
        const safety=e.spec.id==='preparation'&&aspect<.8&&view?
          preparationFade*T.MathUtils.smoothstep(letteringSafeMargin(e.group,view),.06,.15):1;
        const opacity=entry*safety;
        e.group.visible=safety>.001;
        if(e.plaque)e.plaque.material.opacity=opacity;
        e.english.materials.forEach(m=>m.opacity=frame.english*opacity);
        e.spanish.materials.forEach(m=>m.opacity=frame.spanish*opacity);
        e.english.mesh.visible=frame.english*opacity>.001;
        e.spanish.mesh.visible=frame.spanish*opacity>.001;
      }
    },
  };
}
