import * as T from 'three';
import {worldEdition} from './world-editions.mjs';

type District=NonNullable<ReturnType<typeof worldEdition>['living']>;
type Block={x:number;y:number;z:number;w:number;h:number;d:number;color:string;tilt:number;roll:number};
type Solid={minX:number;maxX:number;minY:number;maxY:number;minZ:number;maxZ:number;name:string};

export function buildEditionDistrict(parent:T.Object3D,district:District|null,baseY:number) {
 if(!district)return null;
 const name=district.name;
 const group=new T.Group();group.name=name;parent.add(group);
 const solid:Solid[]=[],stone:Block[]=[],detail:Block[]=[],glass:Block[]=[];
 const block=(list:Block[],x:number,y:number,z:number,w:number,h:number,d:number,color:string,tilt=0,roll=0)=>
  list.push({x,y:baseY+y,z,w,h,d,color,tilt,roll});
 const [cx,cz]=district.origin;
 const afterlife=baseY>1,canal=district.theme==='canals';
 const wall=canal?(afterlife?'#244a70':'#bb794e'):(afterlife?'#4b395f':'#a96846');
 const paving=canal?(afterlife?'#356287':'#b58a5b'):(afterlife?'#615679':'#c28e62');
 const trim=canal?'#67a7af':afterlife?'#d99361':'#e8b77c';
 const masonry='#574259';

 function obstacle(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
  block(stone,x,y,z,w,h,d,color);
  solid.push({minX:x-w/2-.002,maxX:x+w/2+.002,minY:baseY+y-h/2,maxY:baseY+y+h/2,minZ:z-d/2-.002,maxZ:z+d/2+.002,name});
 }
 function lamp(x:number,z:number,y=0){
  obstacle(x,y+1.19,z,.20,2.38,.20,'#41354a');
  block(stone,x,y+2.25,z,.43,.17,.43,trim);
  block(glass,x,y+2.47,z,.27,.29,.27,'#ffc17e');
  block(stone,x,y+2.66,z,.44,.12,.44,'#514153');
 }
 function gardenBed(x:number,z:number,y:number,w:number,d:number){
  obstacle(x,y+.30,z,w,.60,d,wall);
  block(stone,x,y+.61,z,w+.12,.11,d+.12,trim);
  block(stone,x,y+.67,z,w*.85,.08,d*.76,'#345345');
  for(let i=0;i<6;i++){
   const px=x+(i%3-1)*w*.25,pz=z+(i<3?-1:1)*d*.22;
   block(detail,px,y+.89,pz,.16,.43,.17,'#356749');
   block(detail,px,y+1.08,pz,.30,.20,.26,i%3===0?'#df614a':'#ffab37');
  }
 }
 function building(x:number,z:number,y:number,w:number,d:number,h:number,face=1){
  obstacle(x,y+h/2,z,w,h,d,wall);
  block(stone,x,y+.35,z,w+.16,.70,d+.16,masonry);
  block(stone,x,y+h-.08,z,w+.40,.24,d+.40,trim);
  block(stone,x,y+h+.12,z,w+.60,.22,d+.55,'#603d52');
  const facade=z+face*(d/2+.023);
  for(let floor=0;floor<Math.max(1,Math.floor(h/2.35));floor++){
   const level=y+1.45+floor*2.24;
   for(const dx of [-w*.28,0,w*.28]){
    block(stone,x+dx,level,facade,.77,1.27,.18,trim);
    block(glass,x+dx,level,facade+face*.105,.53,1.00,.035,floor%2?'#ffd58d':'#f6ac68');
    block(detail,x+dx,level-.62,facade+face*.13,.94,.11,.32,masonry);
    block(detail,x+dx,level,facade+face*.13,.035,1,.05,'#634452');
   }
  }
  if(canal){
   for(const edge of [-1,1])block(stone,x,y+h+.55,z+edge*d*.25,w+.66,.17,d*.61,'#95513d',edge*.31);
  }
 }

 for(const surface of district.surfaces){
  const w=surface.x1-surface.x0,d=surface.z1-surface.z0,x=(surface.x0+surface.x1)/2,z=(surface.z0+surface.z1)/2;
  if(surface.rise){
   const tilt=Math.atan2(surface.rise,d),length=Math.hypot(d,surface.rise);
   block(stone,x,surface.y+surface.rise/2-.10,z,w,.20,length,paving,tilt);
   for(const edge of [surface.x0+.17,surface.x1-.17]){
    block(stone,edge,surface.y+surface.rise/2+.42,z,.21,.09,length,trim,tilt);
    for(let i=0;i<6;i++){
     const t=(i+.3)/6;
     obstacle(edge,surface.y+t*surface.rise+.19,surface.z1-t*d,.19,.47,.19,masonry);
    }
   }
  }else{
   const foundation=afterlife?4.8+surface.y:surface.y+.24;
   block(stone,x,surface.y-foundation/2,z,w,foundation,d,masonry);
   block(stone,x,surface.y-.052,z,w,.105,d,paving);
   for(const edge of [surface.x0+.35,surface.x1-.35])
    block(detail,edge,surface.y+.009,z,.14,.018,Math.max(.4,d-.12),trim);
  }
 }

 if(canal){
  const zBridge=!afterlife;
  const water='#176a83';
  block(stone,cx,-.18,cz,8,.11,8,water);
  for(const x of [-3.94,3.94]){
   for(const z of [-3.94,3.94]){
    block(stone,cx+x,-2.43,cz+z,.36,4.55,.36,masonry);
    block(stone,cx+x,.05,cz+z,.44,.14,.44,trim);
   }
  }
  for(let i=0;i<21;i++){
   const x=(((i*37)%101)/101-.5)*7.4,z=(((i*53)%107)/107-.5)*7.3;
   const tint=i%4===0?'#75898a':'#2986a2';
   block(detail,cx+x,-.115,cz+z,.16+(i%4)*.17,.012,.06,tint);
  }
  // A ring of brass-and-tile paving marks the waterline without filling the pool.
  for(let i=0;i<12;i++){
   const along=(i-5.5)*.65;
   for(const side of [-1,1]){
    const tint=i%4===0?'#e6ac64':i%2?'#47899b':'#d7bb8d';
    block(detail,cx+side*4.19,.013,cz+along,.23,.024,.57,tint);
    block(detail,cx+along,.013,cz+side*4.19,.57,.024,.23,tint);
   }
  }
  for(const side of [-1,1]){
   // Guard the bridge edges while keeping the two circulating waterside paths clear.
   if(zBridge)obstacle(cx+side*1.89,.43,cz,.15,.78,7.8,trim);
   else obstacle(cx,.43,cz+side*1.89,7.8,.78,.15,trim);
   for(const lane of [-1,1]){
    const px=cx+side*6.4,pz=cz+lane*5.9;
    lamp(px,pz);
    gardenBed(cx+side*11,cz+lane*10,0,2.2,1.1);
   }
   building(cx+side*10,cz-14,0,5.4,4.1,afterlife?8.5:5.4);
   building(cx+side*10,cz+9.3,0,5.2,4.1,afterlife?7.8:4.1,-1);
  }
  // A pair of market canopies under timber posts, open along the central aisle.
  for(const side of [-1,1]){
   const x=cx+side*5.1,z=cz-7.3;
   for(const dx of [-1.2,1.2])for(const dz of [-.82,.82])obstacle(x+dx,1.08,z+dz,.15,2.16,.15,'#5e3c49');
   block(stone,x,2.21,z,2.85,.19,2.06,side<0?'#3d828f':'#a7545d');
   obstacle(x,.48,z-.41,2.2,.96,.62,'#754b49');
   for(let i=0;i<5;i++)block(detail,x+(i-2)*.38,1.06,z-.38,.26,.20,.28,i%2?trim:'#e5a04d');
  }
 }else{
  if(afterlife){
   const bridge=district.surfaces[1];
   const z=(bridge.z0+bridge.z1)/2,d=bridge.z1-bridge.z0-4.0;
   for(const x of [bridge.x0+.14,bridge.x1-.14]){
    obstacle(x,.42,z,.26,.84,d,wall);
    block(stone,x,.86,z,.34,.11,d,trim);
    for(let i=0;i<5;i++)lamp(x,z+(i-2)*5.2,.88);
   }
  }
  const upper=district.surfaces.at(-1)!;
  const ramp=district.surfaces.at(-2)!;
  const centre=(ramp.x0+ramp.x1)/2,crest=upper.y;
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const x=centre+side*(8.1+i*1.6),z=ramp.z1-1.4-i*2.45,h=.72+i*.62;
    gardenBed(x,z,0,2.7,1.6);
    block(stone,x,h/2-.08,z,3.0,h,1.8,wall);
   }
   lamp(centre+side*4.8,ramp.z1+1.6);
   const tower=centre+side*(afterlife?13:11.25);
   building(tower,upper.z0+2.05,crest,5.3,4.1,afterlife?13.8:8.5);
   block(stone,tower,crest+(afterlife?14.25:8.95),upper.z0+2.05,3.1,.9,3.1,trim);
   for(let course=0;course<4;course++){
    const width=2.92-course*.59;
    block(stone,tower,crest+(afterlife?15.02:9.72)+course*.30,upper.z0+2.05,width,.32,width,course===3?trim:'#804963');
   }
  }
  const back=(upper.x0+upper.x1)/2;
  obstacle(back,crest+.49,upper.z0+.17,upper.x1-upper.x0-.4,.98,.28,wall);
  block(stone,back,crest+1.01,upper.z0+.17,upper.x1-upper.x0-.48,.12,.38,trim);
  // An open observatory frames the skyline and leaves a through route on either side.
  const gazeboZ=upper.z0+(afterlife?6.5:3.2);
  for(const dx of [-2.25,2.25])for(const dz of [-.85,.85])obstacle(centre+dx,crest+1.56,gazeboZ+dz,.27,3.12,.27,trim);
  for(const dz of [-.9,.9])for(let segment=0;segment<=10;segment++){
   const angle=segment*Math.PI/10;
   block(stone,centre+Math.cos(angle)*2.25,crest+2.42+Math.sin(angle)*.64,gazeboZ+dz,.71,.13,.20,trim,0,Math.atan2(-.64*Math.cos(angle),2.25*Math.sin(angle)));
  }
  block(stone,centre,crest+3.16,gazeboZ,5.25,.19,2.47,wall);
  block(stone,centre,crest+3.33,gazeboZ,5.65,.16,2.68,trim);
  for(const dx of [-1.58,0,1.58]){
   block(stone,centre+dx,crest+3.06,gazeboZ,.045,.15,.045,'#41354a');
   block(glass,centre+dx,crest+2.94,gazeboZ,.13,.24,.13,'#ffd09a');
  }
 }

 const geometry=new T.BoxGeometry(1,1,1);
 const opaque=new T.MeshStandardMaterial({roughness:.91});
 const emissive=new T.MeshBasicMaterial({toneMapped:false});
 const pose=new T.Object3D(),color=new T.Color();
 function batch(label:string,items:Block[],material:T.Material){
  const mesh=new T.InstancedMesh(geometry,material,items.length);mesh.name=name+' · '+label;
  items.forEach(({x,y,z,w,h,d,color:tint,tilt,roll},i)=>{
   pose.position.set(x,y,z);pose.rotation.set(tilt,0,roll);pose.scale.set(w,h,d);pose.updateMatrix();
   mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,color.set(tint));
  });
  mesh.computeBoundingSphere();group.add(mesh);return mesh;
 }
 const shell=batch('structure',stone,opaque),accents=batch('stone and ceramic details',detail,opaque),lights=batch('lanterns and windows',glass,emissive);
 const distance=new T.Vector3(cx,baseY,cz);
 return {solid,group,update(camera:T.Vector3,quality:number){
  const d=camera.distanceToSquared(distance);
  group.visible=d<155**2;accents.visible=d<(64+quality*22)**2;
 },dispose(){group.removeFromParent();shell.dispose();accents.dispose();lights.dispose();geometry.dispose();opaque.dispose();emissive.dispose();}};
}
