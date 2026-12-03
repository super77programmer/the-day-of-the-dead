import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,calavera,cylinder,flower,mesh,sugarSkullGeometry} from './objects';
import {
 boneForearmGeo,boneHandGeo,hatBandGeo,shawlGeo,skirtBandGeo,skirtGeo,sleeveGeo,sombreroGeo,torsoGeo,
} from './anatomy';
import {buildCourtyardMercado} from './courtyard-mercado';

type Own=<D extends {dispose():void}>(value:D)=>D;

export type CatrinaCourtyardRuntime={
 waterTexture:T.DataTexture;
 mercado:ReturnType<typeof buildCourtyardMercado>;
 update:(time:number,motion:number,cameraPos?:T.Vector3,frustum?:T.Frustum)=>void;
};

const ringGeometry=new T.TorusGeometry(1,.035,6,32);
const TAU=Math.PI*2;

/** A small, seamless caustic tile: moving its repeat-wrapped UV offset is the fountain's only animation. */
function makeWaterTexture(){
 const width=128,height=128,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width,v=y/height;
  const bend=Math.sin(TAU*(u*2+Math.sin(TAU*v*2)*.12));
  const wave=Math.sin(TAU*(v*5+bend*.18))+Math.sin(TAU*(v*9-u*2))*.42;
  const caustic=Math.max(0,Math.sin(TAU*(u*3+v*2)+Math.sin(TAU*v*2)*.8));
  const light=T.MathUtils.clamp(.50+wave*.17+caustic*.12,0,1);
  const i=(y*width+x)*4;
  data[i]=Math.round(18+light*42);
  data[i+1]=Math.round(103+light*108);
  data[i+2]=Math.round(148+light*104);
  data[i+3]=255;
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat,T.UnsignedByteType);
 texture.name='Catrina courtyard seamless turquoise caustics';
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.repeat.set(2.2,2.2);
 texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;
 texture.anisotropy=4;
 texture.needsUpdate=true;
 return texture;
}

/** Three nested circles in one geometry and one mesh: the same water material serves every fountain tier. */
function makeSteppedWaterGeometry():T.BufferGeometry{
 const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 const segments=40;
 const layers:[number,number][]=[[2.08,.82],[1.03,1.51],[.61,2.02]];
 for(const [radius,y] of layers){
  const start=positions.length/3;
  positions.push(0,y,0);uvs.push(.5,.5);
  for(let i=0;i<segments;i++){
   const angle=i/segments*TAU,x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
   positions.push(x,y,z);uvs.push(.5+x/(radius*2),.5+z/(radius*2));
  }
  for(let i=0;i<segments;i++){
   const current=start+1+i,next=start+1+(i+1)%segments;
   // Reversed winding gives every disc an upward normal.
   indices.push(start,next,current);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 return geometry;
}

function fountainShell(parent:T.Object3D,material:T.Material,top:number,bottom:number,height:number,y:number,own:Own,segments=12){
 const geometry=own(new T.CylinderGeometry(top,bottom,height,segments,1,true));
 const object=mesh(parent,geometry,material,0,y,0);
 object.name='Catrina fountain stepped cantera shell';
 return object;
}

function horizontalRing(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,radius:number){
 const object=mesh(parent,ringGeometry,material,x,y,z,radius,radius,1);
 object.rotation.x=Math.PI/2;
 return object;
}

function makeBench(parent:T.Object3D,p:Palette,wood:T.Material,x:number,z:number,rotation:number,name:string){
 const bench=new T.Group();bench.name=name;bench.userData.solid='Catrina courtyard bench';bench.position.set(x,0,z);bench.rotation.y=rotation;parent.add(bench);
 for(const lx of [-.72,.72]){
  box(bench,wood,lx,.22,0,.09,.44,.09);
  box(bench,p.gold,lx,.425,0,.15,.045,.14);
 }
 box(bench,wood,0,.46,0,1.90,.10,.50);
 box(bench,wood,0,.73,-.21,1.90,.10,.08);
 for(const lx of [-.82,.82])box(bench,wood,lx,.65,-.21,.08,.50,.08);
 box(bench,wood,0,.91,-.21,1.90,.08,.10);
 box(bench,p.gold,0,.96,-.21,1.54,.025,.11);
 return bench;
}

/** Build a walkable neighborhood courtyard with static details batched by the world builder. */
export function buildCatrinaCourtyard(parent:T.Group,p:Palette,own:Own,materials:{stone:T.Material;wood:T.Material},dynamicParent?:T.Group):CatrinaCourtyardRuntime{
 const {stone,wood}=materials;
 parent.name='Landmark · Patio de la Catrina';
 parent.userData.courtyard='catrina';

 // Flush flagstones fill the court; a marked threshold meets the new east-side arch into Casa de Alebrijes.
 const courtyardFloor=box(parent,p.floor,0,-.105,0,15.6,.21,12.5);
 courtyardFloor.name='Catrina courtyard walkable flagstone floor';courtyardFloor.userData.floorHeight=0;
 const pathX=-8.2,pathZ=-3.4;
 const pathFloor=box(parent,p.floor,pathX,-.105,pathZ,1.8,.21,2.8);
 pathFloor.name='Catrina courtyard connected walkable path';pathFloor.userData.floorHeight=0;
 box(parent,p.terra,pathX,.014,pathZ,1.8,.018,2.48).name='Catrina courtyard path apron';
 box(parent,p.orange,pathX,.028,pathZ,1.12,.012,1.58).name='Catrina courtyard marigold path inlay';
 for(const dz of [-1.2,1.2])box(parent,p.gold,pathX,.025,pathZ+dz,1.66,.015,.035);
 for(const [x,z] of [[-7.1,-5.5],[7.1,-5.5],[-7.1,5.5],[7.1,5.5]] as const){
  const tile=box(parent,p.orange,x,.022,z,.36,.014,.20);tile.rotation.y=Math.PI/4;
 }

 // The fountain's four visible levels are cantera steps, open bowls and three water shelves.
 const fountain=new T.Group();fountain.name='Catrina courtyard stepped fountain';fountain.userData.solid='Catrina courtyard fountain';fountain.position.set(-1.30,0,.05);parent.add(fountain);
 cylinder(fountain,stone,0,.13,0,2.55,.26).name='Fountain lower octagonal plinth';
 cylinder(fountain,p.terra,0,.285,0,2.49,.07);
 cylinder(fountain,p.gold,0,.335,0,2.39,.035);
 fountainShell(fountain,stone,2.18,2.43,.56,.64,own,14);
 horizontalRing(fountain,p.gold,0,.93,0,2.19);
 cylinder(fountain,stone,0,1.02,0,1.37,.23);
 cylinder(fountain,p.terra,0,1.16,0,1.39,.06);
 fountainShell(fountain,stone,1.10,1.31,.47,1.40,own,12);
 horizontalRing(fountain,p.gold,0,1.64,0,1.11);
 cylinder(fountain,stone,0,1.77,0,.91,.24);
 cylinder(fountain,p.terra,0,1.91,0,.92,.06);
 fountainShell(fountain,stone,.68,.87,.31,2.08,own,10);
 horizontalRing(fountain,p.gold,0,2.245,0,.69);
 cylinder(fountain,p.gold,0,2.29,0,.09,.24);
 ball(fountain,p.flame,0,2.44,0,.045,.075,.045);

 const waterTexture=own(makeWaterTexture());
 const waterMaterial=own(new T.MeshStandardMaterial({
  color:'#eaffff',map:waterTexture,emissive:'#087586',emissiveIntensity:.38,
  roughness:.27,metalness:.08,side:T.DoubleSide,toneMapped:false,
 }));
 waterMaterial.name='Catrina courtyard UV-scrolling water';
 const waterGeometry=own(makeSteppedWaterGeometry());
 const waterSurface=mesh(fountain,waterGeometry,waterMaterial,0,0,0);
 waterSurface.name='Catrina courtyard scrolling water UV';
 waterSurface.castShadow=false;waterSurface.receiveShadow=false;

 // A floral sugar-skull ring sits on the lower rim: six forms merge to one mesh/material.
 const skullMaterial=own(new T.MeshStandardMaterial({
  vertexColors:true,color:'#fff7e7',emissive:'#ff4b9c',emissiveIntensity:.34,
  roughness:.46,metalness:.015,toneMapped:false,
 }));
 skullMaterial.name='Catrina courtyard emissive sugar calaveras';
 const skullGeometry=sugarSkullGeometry(0);
 const eyeGlowSpots:{x:number;y:number;z:number}[]=[];
 for(let i=0;i<6;i++){
  const angle=i/6*TAU+Math.PI/6,radius=2.16,skullScale=.38;
  const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius,yaw=Math.PI/2-angle;
  const skull=mesh(parent,skullGeometry,skullMaterial,-1.30+x,.88,.05+z,skullScale);
  skull.name='Catrina courtyard glowing sugar calavera';skull.rotation.y=yaw;
  skull.castShadow=false;skull.receiveShadow=false;
  // Sugar-skull faces point outward, toward the adjoining walk and benches.
  const c=Math.cos(yaw),s=Math.sin(yaw),positionX=-1.30+x,positionZ=.05+z;
  for(const side of [-1,1]){
   const lx=side*.20*skullScale,ly=.69*skullScale,lz=.515*skullScale;
   eyeGlowSpots.push({x:positionX+c*lx+s*lz,y:.88+ly,z:positionZ-s*lx+c*lz});
  }
 }
 eyeGlowSpots.forEach(eye=>ball(parent,p.flame,eye.x,eye.y,eye.z,.034,.041,.028));

 // A tall, original Catrina in a layered evening dress and broad floral hat.
 const plinthX=2.55,plinthZ=-.20;
 const statuePlinth=new T.Group();statuePlinth.name='Catrina statue stepped plinth';statuePlinth.userData.solid='Catrina statue plinth';
 statuePlinth.position.set(plinthX,0,plinthZ);parent.add(statuePlinth);
 box(statuePlinth,stone,0,.14,0,1.72,.28,1.72).name='Catrina statue first plinth step';
 box(statuePlinth,p.terra,0,.305,0,1.57,.08,1.57);
 box(statuePlinth,p.gold,0,.36,0,1.48,.035,1.48);
 box(statuePlinth,stone,0,.445,0,1.32,.17,1.32).name='Catrina statue upper plinth step';
 box(statuePlinth,p.cream,0,.535,0,1.38,.035,1.38);
 const catrina=new T.Group();catrina.name='Tall stylized Catrina statue';
 catrina.position.set(plinthX,.555,plinthZ);catrina.rotation.y=-Math.PI/2;catrina.scale.setScalar(1.72);parent.add(catrina);
 const skirt=mesh(catrina,skirtGeo(.78,.58,.17,12),p.purple,0,.78,0,1.16,1.16,1.08);
 skirt.name='Catrina flowing purple skirt';
 mesh(catrina,skirtBandGeo(.78,.58,.88,.98,.17,12),p.gold,0,.78,0,1.16,1.16,1.08);
 mesh(catrina,skirtBandGeo(.78,.58,.70,.78,.17,12),p.paperTeal,0,.78,0,1.16,1.16,1.08);
 mesh(catrina,torsoGeo(1.20,true),p.rose,0,0,0,1.18,1.18,1.08).name='Catrina fitted bodice';
 mesh(catrina,shawlGeo(1.20),p.paperTeal,0,0,0,1.20,1.18,1.12).name='Catrina rebozo';
 cylinder(catrina,p.gold,0,.87,0,.18,.06);
 for(let i=0;i<5;i++)ball(catrina,p.gold,0,1.00+i*.075,.125,.018,.018,.012);
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.20,1.16,0);arm.rotation.z=-side*.14;catrina.add(arm);
  mesh(arm,sleeveGeo,p.rose,0,-.12,0,1.12,1.25,1.12);
  mesh(arm,boneForearmGeo,p.cream,0,-.38,.015,1.22,1.26,1.22);
  mesh(arm,side<0?boneHandGeo.left:boneHandGeo.right,p.cream,0,-.60,.035,1.16,1.16,1.16);
  cylinder(arm,p.gold,0,-.26,0,.055,.025);
 }
 cylinder(catrina,p.cream,0,1.34,0,.060,.20);
 const calaveraHead=calavera({...p,white:p.cream},true);calaveraHead.name='Catrina floral calavera face';calaveraHead.scale.setScalar(.22);calaveraHead.position.set(0,1.51,.015);catrina.add(calaveraHead);
 const hat=new T.Group();hat.name='Catrina broad-brimmed floral hat';hat.position.set(0,1.78,0);catrina.add(hat);
 mesh(hat,sombreroGeo,p.dark,0,0,0,1.52,1.10,1.52);
 mesh(hat,hatBandGeo,p.gold,0,.045,.002,1.52,1.10,1.52);
 for(let i=0;i<7;i++){
  const x=(i-3)*.105;
  flower(hat,p,x,.10,.37,.075,i%2?p.pink:p.orange);
 }
 for(const side of [-1,1]){
  ball(catrina,p.flame,side*.46,1.53,.02,.036,.052,.036);
  flower(catrina,p,side*.50,1.48,.015,.075,side<0?p.pink:p.orange);
 }

 // Two timber-and-iron benches face into the fountain court from opposite edges.
 makeBench(parent,p,wood,-1.45,4.22,Math.PI,'Catrina courtyard north bench');
 makeBench(parent,p,wood,1.35,-4.22,0,'Catrina courtyard south bench');
 for(const [x,z] of [[-4.75,-4.65],[4.72,4.65]] as const){
  for(let i=0;i<5;i++)flower(parent,p,x+(i-2)*.17,.035,z,.105,i%2?p.orange:p.yellow);
 }

 const mercado=buildCourtyardMercado(parent,dynamicParent);
 const worldCenter=new T.Vector3(parent.position.x-1.30,parent.position.y+1.3,parent.position.z+.05);
 const animatedBounds=new T.Sphere(worldCenter,7.0);
 return {
  waterTexture,
  mercado,
  update(time:number,motion:number,cameraPos?:T.Vector3,frustum?:T.Frustum){
   mercado.update(time,motion>0,cameraPos,frustum);
   if(motion<=0)return;
   if(cameraPos&&cameraPos.distanceToSquared(worldCenter)>22*22)return;
   if(frustum&&!frustum.intersectsSphere(animatedBounds))return;
   waterTexture.offset.y=-((time*.075)%1);
  },
 };
}
