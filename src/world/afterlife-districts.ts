import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,ball,flower,bouquet,sign,calavera,candle,batchRigid} from './objects';
import {afterlifeDistricts,skyWalkNodes} from './afterlife-layout.mjs';
/** Five open-front interiors share the town palette and are batched independently for culling. */
export function createAfterlifeDistricts(root:T.Group,p:Palette){
 const groups:T.Group[]=[],neighbors:T.Group[]=[];
 const street=new T.Group();street.name='Calle de los Espíritus · walkable avenue';root.add(street);groups.push(street);
 box(street,p.stone,86.5,81.89,-119.5,33,.26,49);box(street,p.stone,68.5,81.88,-105.5,3,.26,5);
 for(let z=-108;z>=-141;z-=3){box(street,p.gold,86,82.012,z,.12,.015,1.1);for(const x of [81.3,90.7]){cylinder(street,p.dark,x,83.4,z,.065,2.8);ball(street,p.flame,x,84.9,z,.19,.25,.19);}}
 sign(street,'Calle de los Espíritus',86,86.8,-105,6,.7);
 for(const d of afterlifeDistricts){
  const g=new T.Group();g.name=d.name+' · open interior';g.position.set(d.x,82,d.z);root.add(g);groups.push(g);
  const wall=p[d.color as keyof Palette] as T.Material;
  box(g,wall,-4,2.3,0,.28,4.6,8);box(g,wall,4,2.3,0,.28,4.6,8);box(g,wall,0,2.3,-4,8,4.6,.28);
  box(g,p.terra,0,4.8,0,8.8,.35,8.8);
  for(const x of [-3.75,3.75]){cylinder(g,p.gold,x,2.2,3.7,.14,4.4);flower(g,p,x,3.8,3.85,.24,p.orange);}
  sign(g,d.name,0,4.05,4.04,7,.65);
  box(g,p.wood,0,.8,-1.8,4.8,.16,1.0);for(const x of [-2,2])box(g,p.dark,x,.38,-1.8,.12,.76,.7);
  for(let i=0;i<5;i++){candle(g,p,-1.8+i*.9,.9,-1.8,.28);}
  const resident=new T.Group();resident.name=d.name+' · neighbor';resident.position.set(-2.7,.025,-2.7);g.add(resident);neighbors.push(resident);
  const head=calavera(p,true);head.position.set(0,1.63,0);head.scale.setScalar(.31);resident.add(head);
  box(resident,p.teal,0,1.08,0,.42,.63,.25);cylinder(resident,p.gold,0,.78,0,.22,.07);
  for(const x of [-.13,.13]){box(resident,p.dark,x,.4,0,.17,.72,.19);box(resident,p.dark,x,.07,.06,.2,.13,.32);box(resident,p.teal,x*2.2,1.13,0,.13,.5,.15);ball(resident,p.white,x*2.2,.83,0,.075,.1,.075);}
  if(d.id==='bakery'){for(let i=0;i<9;i++)ball(g,p.ochre,-1.65+(i%5)*.78,1.03,-1.75-Math.floor(i/5)*.25,.23,.12,.18);sign(g,'Pan de muerto · Memorias compartidas',0,2.5,-3.81,6,.5);}
  if(d.id==='flower-shop'){for(let i=0;i<5;i++)bouquet(g,p,-2+i,1,-1.7,.55);}
  if(d.id==='alebrije-gallery'){for(let i=0;i<3;i++){const c=calavera(p,true);c.position.set(-1.4+i*1.4,1.15,-1.8);c.scale.setScalar(.28);g.add(c);ball(g,p.teal,-1.4+i*1.4,1.45,-1.9,.28,.13,.25);}sign(g,'Arte fantástico · No es una costumbre universal',0,2.7,-3.81,6,.5);}
  if(d.id==='cafe'){for(const x of [-1.8,1.8]){cylinder(g,p.wood,x,.8,1.2,.7,.12);cylinder(g,p.dark,x,.38,1.2,.08,.76);for(const z of [.1,2.3])box(g,p.wood,x,.38,z,.65,.75,.65);}sign(g,'Café · Conversaciones · Canciones',0,2.8,-3.81,6,.5);}
  if(d.id==='customs'){sign(g,'Comparte un recuerdo · Sin pasaporte',0,2.8,-3.81,6,.5);const portrait=calavera(p,true);portrait.position.set(.8,1.5,-1.8);portrait.scale.setScalar(.25);g.add(portrait);}
  batchRigid(resident);batchRigid(g,new Set([resident]));
 }
 batchRigid(street);
 for(const g of groups)g.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const visibleBounds=groups.map(g=>({g,b:new T.Sphere(new T.Vector3(g===street?86:g.position.x,84,g===street?-123:g.position.z),g===street?34:8)}));
 const gondolas=new T.Group();gondolas.name='Sky gondolas';root.add(gondolas);
 for(let i=0;i<6;i++){const g=new T.Group();g.position.set(72+i*6,98,-116);box(g,i%2?p.teal:p.rose,0,0,0,1.8,1.4,1.6);box(g,p.gold,0,.85,0,2,.16,1.8);cylinder(g,p.dark,0,1.7,0,.04,1.6);gondolas.add(g);}batchRigid(gondolas);gondolas.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 return {update(time:number,motion:boolean,camera:T.Vector3,frustum?:T.Frustum){for(const {g,b} of visibleBounds)g.visible=camera.distanceToSquared(b.center)<90*90&&(!frustum||frustum.intersectsSphere(b));for(let i=0;i<neighbors.length;i++)if(neighbors[i].parent?.visible)neighbors[i].rotation.y=motion?Math.sin(time*.8+i)*.08:0;gondolas.visible=camera.y>35;if(motion)gondolas.position.z=Math.sin(time*.08)*12;}};
}
export function createSkyWalk(scene:T.Scene,p:Palette){
 const root=new T.Group();root.name='Continuous marigold stair to the Sky Portal';scene.add(root);
 const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({color:'#f8a72c',emissive:'#ff720d',emissiveIntensity:.5,roughness:.7});
 const mesh=new T.InstancedMesh(geo,mat,220),m=new T.Matrix4(),q=new T.Quaternion();
 for(let i=1;i<221;i++){const a=new T.Vector3(...skyWalkNodes[i-1]),b=new T.Vector3(...skyWalkNodes[i]),v=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);mid.y-=1.83;q.setFromUnitVectors(new T.Vector3(0,0,1),v.clone().normalize());m.compose(mid,q,new T.Vector3(2.8,.16,v.length()+.06));mesh.setMatrixAt(i-1,m);}mesh.computeBoundingSphere();root.add(mesh);
 return {root,dispose(){scene.remove(root);geo.dispose();mat.dispose();}};
}
