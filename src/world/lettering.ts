import * as T from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {mergeGroups} from 'three/addons/utils/BufferGeometryUtils.js';
import typeface from './remembrance-font.json';
import {letteringFrame} from './lettering-frame.mjs';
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
type LetterSpec={id:string;english:string;spanish:string;position:number[];rotation:number;width:number;marker?:boolean};
const specs:LetterSpec[]=[
  {id:'street',english:'Welcome to the\nDay of the Dead.',spanish:'Bienvenidos al\nDía de Muertos.',position:[0,3.12,-16],rotation:0,width:5.2},
  {id:'home',english:'A place at the table.',spanish:'Un lugar en la mesa.',position:[-12.1,2.95,-21],rotation:Math.PI/2,width:4.1},
  {id:'family',english:'There is room for everyone.',spanish:'Aquí cabemos todos.',position:[-10.5,2.35,-11.2],rotation:Math.PI,width:2.2},
  {id:'playroom',english:'Small joys, shared.',spanish:'Pequeñas alegrías.',position:[-22.55,5.98,-12.35],rotation:Math.PI/2,width:2.5},
  {id:'celebration',english:'Share the evening.',spanish:'Compartamos la noche.',position:[-21.35,3.2,-28.4],rotation:Math.PI/2,width:5},
  {id:'plazuela',english:'The life of the square.',spanish:'La vida de la plazuela.',position:[-45.6,3.9,-28],rotation:Math.PI/2,width:6.4},
  {id:'everyday-street',english:'A place called home.',spanish:'Un lugar llamado hogar.',position:[-39.45,2.75,-44.65],rotation:1.48,width:2.5},
  {id:'plaza',english:'Life, remembered.',spanish:'Que siga la vida.',position:[0,3.08,-47.15],rotation:0,width:3.5},
  {id:'garden',english:'One last light.',spanish:'Una última luz.',position:[56.6,2.45,-3.76],rotation:MEMORIAL.facing,width:2.7},
  {id:'crossing',english:'Follow the flowers.',spanish:'Sigue las flores.',position:[27.2,4.1,-51.5],rotation:-Math.PI/2,width:5},
  {id:'market',english:'An evening of color.',spanish:'Una noche de color.',position:[35,4.8,-39.4],rotation:Math.PI,width:5.3},
  {id:'avenue',english:'A neighborhood, alive.',spanish:'Un barrio lleno de vida.',position:[35.7,3.6,-15.4],rotation:Math.PI,width:4.6},
  {id:'cemetery',english:'Light among the flowers.',spanish:'Luz entre las flores.',position:[55,4.15,-21],rotation:-Math.PI/2,width:4.5},
  {id:'graves',english:'Love stays with us.',spanish:'El amor permanece.',position:[61,2.4,-10],rotation:-Math.PI/2,width:2.4},
  {id:'workshop',english:'Made with care.',spanish:'Hecho con cariño.',position:[HOME_LAYOUT.textX,2.6,-28.1],rotation:Math.PI/2,width:3.6},
  {id:'kitchen',english:'A taste of home.',spanish:'El sabor de casa.',position:[HOME_LAYOUT.textX,2.6,-21.4],rotation:Math.PI/2,width:3.6},
  {id:'preparation',english:'Room for memories.',spanish:'Un lugar para recordar.',position:[HOME_LAYOUT.textX,2.6,-13.9],rotation:Math.PI/2,width:3.6},
  {id:'farewell',english:'Thank you for\nsharing this journey.',spanish:'Gracias por\nacompañarnos.',position:[57.8,58,-56],rotation:0,width:7.4},
  {id:'underworld',english:'Welcome home.\nAlways remembered.',spanish:'Bienvenido a casa.\nSiempre en la memoria.',position:[58,90.2,-112.0],rotation:0,width:7.2},
  {id:'welcome-home',english:'Make yourself at home.',spanish:'Mi casa es tu casa.',position:[-3.4,3.85,-21],rotation:Math.PI/2,width:3.1,marker:true},
  {id:'family-door',english:'With family.',spanish:'En familia.',position:[-10.35,2.68,-17.05],rotation:Math.PI,width:2.1,marker:true},
  {id:'party-door',english:'Celebration courtyard.',spanish:'Patio de la fiesta.',position:[-8.6,3.7,-32.7],rotation:Math.PI,width:2.6,marker:true},
  {id:'parade-way',english:'To the parade.',spanish:'Al desfile.',position:[0,3.6,-35],rotation:0,width:2.8,marker:true},
  {id:'market-way',english:'To the market.',spanish:'Al mercado.',position:[14.1,3.8,-51.5],rotation:-Math.PI/2,width:3,marker:true},
  {id:'gatherings',english:'Gatherings.',spanish:'Encuentros.',position:[-5.6,3.1,-44.4],rotation:.35,width:2,marker:true},
];
export function createLettering(scene:T.Scene){
  const entries=specs.map(spec=>{
    const group=new T.Group();group.name=`SpatialLettering-${spec.id}`;group.position.fromArray(spec.position);group.rotation.y=spec.rotation;scene.add(group);
    const make=(text:string)=>{
      const geometry=new T.ExtrudeGeometry(letterShapes(text,.45),{depth:.078,curveSegments:2,bevelEnabled:true,bevelSegments:1,bevelThickness:.008,bevelSize:.006});mergeGroups(geometry);geometry.computeBoundingBox();const size=new T.Vector3();geometry.boundingBox!.getSize(size);geometry.center();
      const front=new T.MeshStandardMaterial({color:'#fff0c8',emissive:'#b46a30',emissiveIntensity:.22,roughness:.48,transparent:true,opacity:0,depthWrite:false});
      const edge=new T.MeshStandardMaterial({color:'#a6602d',roughness:.4,metalness:.25,transparent:true,opacity:0,depthWrite:false});
      const mesh=new T.Mesh(geometry,[front,edge]);group.add(mesh);return {mesh,materials:[front,edge],width:size.x};
    };
    const english=make(spec.english),spanish=make(spec.spanish);const scale=spec.width/Math.max(english.width,spanish.width);group.scale.setScalar(scale);
    return {spec,group,english,spanish,scale,start:0};
  });
  let active='',age=0,lastCamera=new T.Vector3(Infinity,Infinity,Infinity);
  return {
    get age(){return age;},
    update(time:number,chapter:string,motion:boolean,aspect:number,camera:T.Vector3){
      const moved=camera.distanceToSquared(lastCamera)>.000004&&chapter!=='farewell'&&chapter!=='underworld';
      if(active!==chapter||moved){active=chapter;const entry=entries.find(e=>e.spec.id===chapter);if(entry)entry.start=time;}
      lastCamera.copy(camera);
      age=time-(entries.find(e=>e.spec.id===active)?.start??time);
      for(const e of entries){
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
        const frame=letteringFrame(time-e.start,!motion);
        e.group.visible=true;
        // A responsive, fixed world anchor; only its physical size adapts to a narrow view.
        e.group.scale.setScalar(e.scale*(aspect<.8?(e.spec.id==='family'?.5:.6):1));
        e.english.materials.forEach(m=>m.opacity=frame.english);e.spanish.materials.forEach(m=>m.opacity=frame.spanish);
        e.english.mesh.visible=frame.english>.001;e.spanish.mesh.visible=frame.spanish>.001;
        e.english.mesh.position.z=frame.offset;e.spanish.mesh.position.z=-frame.offset;
        e.english.mesh.rotation.y=frame.offset*.7;e.spanish.mesh.rotation.y=-frame.offset*.7;
      }
    },
  };
}
