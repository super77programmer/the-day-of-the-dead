import * as T from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {mergeGroups} from 'three/addons/utils/BufferGeometryUtils.js';
import typeface from './remembrance-font.json';
import {letteringFrame} from './lettering-frame.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {HOME_LAYOUT} from './home-layout.mjs';

const font=new FontLoader().parse(typeface);
type LetterSpec={id:string;english:string;spanish:string;position:number[];rotation:number;width:number;marker?:boolean};
const specs:LetterSpec[]=[
  {id:'street',english:'Welcome to the\nDay of the Dead.',spanish:'Bienvenidos al\nDía de Muertos.',position:[0,3.12,-16],rotation:0,width:5.2},
  {id:'home',english:'A place at the table.',spanish:'Un lugar en la mesa.',position:[-12.1,2.95,-21],rotation:Math.PI/2,width:4.1},
  {id:'family',english:'There is room for everyone.',spanish:'Aquí cabemos todos.',position:[-10.5,2.35,-11.2],rotation:Math.PI,width:2.2},
  {id:'playroom',english:'Small joys, shared.',spanish:'Pequeñas alegrías.',position:[-22.55,5.98,-12.35],rotation:Math.PI/2,width:2.5},
  {id:'celebration',english:'Share the evening.',spanish:'Compartamos la noche.',position:[-21.35,3.2,-28.4],rotation:Math.PI/2,width:5},
  {id:'plazuela',english:'The life of the square.',spanish:'La vida de la plazuela.',position:[-45.6,3.9,-28],rotation:Math.PI/2,width:6.4},
  {id:'everyday-street',english:'A place called home.',spanish:'Un lugar llamado hogar.',position:[-38.9,2.9,-43.7],rotation:Math.PI/2,width:2.9},
  {id:'plaza',english:'Life, remembered.',spanish:'Que siga la vida.',position:[0,3.08,-47.15],rotation:0,width:3.5},
  {id:'garden',english:'One last light.',spanish:'Una última luz.',position:[56.6,2.45,-3.76],rotation:MEMORIAL.facing,width:2.7},
  {id:'crossing',english:'Follow the flowers.',spanish:'Sigue las flores.',position:[27.2,4.1,-51.5],rotation:-Math.PI/2,width:5},
  {id:'market',english:'An evening of color.',spanish:'Una noche de color.',position:[35,4.8,-39.4],rotation:Math.PI,width:5.3},
  {id:'avenue',english:'A neighborhood, alive.',spanish:'Un barrio lleno de vida.',position:[35.7,3.6,-15.4],rotation:Math.PI,width:4.6},
  {id:'cemetery',english:'Light among the flowers.',spanish:'Luz entre las flores.',position:[55,3.2,-21],rotation:-Math.PI/2,width:4.5},
  {id:'graves',english:'Love stays with us.',spanish:'El amor permanece.',position:[61,2.4,-10],rotation:-Math.PI/2,width:2.4},
  {id:'workshop',english:'Made with care.',spanish:'Hecho con cariño.',position:[HOME_LAYOUT.textX,2.6,-28.1],rotation:Math.PI/2,width:3.6},
  {id:'kitchen',english:'A taste of home.',spanish:'El sabor de casa.',position:[HOME_LAYOUT.textX,2.6,-21.4],rotation:Math.PI/2,width:3.6},
  {id:'preparation',english:'Room for memories.',spanish:'Un lugar para recordar.',position:[HOME_LAYOUT.textX,2.6,-13.9],rotation:Math.PI/2,width:3.6},
  {id:'farewell',english:'Thank you for\nsharing this journey.',spanish:'Gracias por\nacompañarnos.',position:MEMORIAL.farewell,rotation:MEMORIAL.facing,width:8},
  {id:'welcome-home',english:'Make yourself at home.',spanish:'Mi casa es tu casa.',position:[-3.4,3.85,-21],rotation:Math.PI/2,width:3.1,marker:true},
  {id:'family-door',english:'With family.',spanish:'En familia.',position:[-10.35,3.15,-17.01],rotation:Math.PI,width:2.3,marker:true},
  {id:'party-door',english:'Celebration courtyard.',spanish:'Patio de la fiesta.',position:[-8.6,3.7,-32.7],rotation:Math.PI,width:2.6,marker:true},
  {id:'parade-way',english:'To the parade.',spanish:'Al desfile.',position:[0,3.6,-35],rotation:0,width:2.8,marker:true},
  {id:'market-way',english:'To the market.',spanish:'Al mercado.',position:[14.1,3.8,-51.5],rotation:-Math.PI/2,width:3,marker:true},
  {id:'gatherings',english:'Gatherings.',spanish:'Encuentros.',position:[-5.6,3.1,-44.4],rotation:.35,width:2,marker:true},
];
export function createLettering(scene:T.Scene){
  type Letters={mesh:T.Mesh;materials:T.MeshStandardMaterial[]};
  // Glyph advances give a stable bilingual scale without tessellating both titles.
  const width=(text:string)=>Math.max(...text.split('\n').map(line=>[...line].reduce((sum,char)=>sum+((typeface.glyphs as Record<string,{ha:number}>)[char]?.ha??typeface.glyphs['?'].ha),0)))*.45/typeface.resolution;
  const entries=specs.map(spec=>{
    const group=new T.Group();group.name=`SpatialLettering-${spec.id}`;group.position.fromArray(spec.position);group.rotation.y=spec.rotation;group.visible=false;scene.add(group);
    return {spec,group,scale:spec.width/Math.max(width(spec.english),width(spec.spanish)),start:0,english:undefined as Letters|undefined,spanish:undefined as Letters|undefined};
  });
  function make(group:T.Group,text:string){
    const geometry=new TextGeometry(text,{font,size:.45,depth:.065,curveSegments:2,bevelEnabled:true,bevelSegments:1,bevelThickness:.008,bevelSize:.006});mergeGroups(geometry);geometry.center();
    const materials=[new T.MeshStandardMaterial({color:'#fff0c8',emissive:'#b46a30',emissiveIntensity:.22,roughness:.48,transparent:true,opacity:0,depthWrite:false}),new T.MeshStandardMaterial({color:'#a6602d',roughness:.4,metalness:.25,transparent:true,opacity:0,depthWrite:false})];
    const mesh=new T.Mesh(geometry,materials);group.add(mesh);return {mesh,materials};
  }
  function release(letters:Letters|undefined){if(!letters)return;letters.mesh.removeFromParent();letters.mesh.geometry.dispose();letters.materials.forEach(m=>m.dispose());}
  let active='',age=0,lastCamera=new T.Vector3(Infinity,Infinity,Infinity);
  return {
    get age(){return age;},
    update(time:number,chapter:string,motion:boolean,aspect:number,camera:T.Vector3){
      if(active!==chapter||camera.distanceToSquared(lastCamera)>.000004){active=chapter;const entry=entries.find(e=>e.spec.id===chapter);if(entry)entry.start=time;}
      lastCamera.copy(camera);age=time-(entries.find(e=>e.spec.id===active)?.start??time);
      for(const e of entries){
        const distance=Math.hypot(camera.x-e.group.position.x,camera.z-e.group.position.z);
        const frame=e.spec.marker?{english:T.MathUtils.smoothstep(distance,3.5,6),spanish:0,offset:0}:letteringFrame(time-e.start,!motion);
        const visible=e.spec.marker?distance<18&&frame.english>.001:e.spec.id===chapter;
        e.group.visible=visible;e.group.scale.setScalar(e.scale*(aspect<.8&&!e.spec.marker?(e.spec.id==='family'?.5:.6):1));
        for(const language of ['english','spanish'] as const){
          const opacity=visible?frame[language]:0;
          if(opacity>.001){
            e[language]??=make(e.group,e.spec[language]);const letters=e[language]!;
            letters.materials.forEach(m=>m.opacity=opacity);letters.mesh.position.z=language==='english'?frame.offset:-frame.offset;letters.mesh.rotation.y=letters.mesh.position.z*.7;
          }else if(e[language]){release(e[language]);e[language]=undefined;}
        }
      }
    },
    dispose(){for(const e of entries){release(e.english);release(e.spanish);e.group.removeFromParent();}},
  };
}
