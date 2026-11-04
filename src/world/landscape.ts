import * as T from 'three';
import {terrainHeight} from './terrain.mjs';

/** Continuous land and rolling hills, rather than a paved plane against empty sky. */
export function buildLandscape(parent:T.Group){
 const geometry=new T.PlaneGeometry(1400,1400,160,160);geometry.rotateX(-Math.PI/2);geometry.translate(12,0,-34);
 const positions=geometry.getAttribute('position'),colors=new Float32Array(positions.count*3),color=new T.Color();
 // The precisely cut central parcels own the basin and its canal banks. The
 // broad terrain only surrounds them, so no opaque sheet covers the water.
 const original=geometry.getIndex()!,indices:number[]=[];
 for(let i=0;i<original.count;i+=3){const a=original.getX(i),b=original.getX(i+1),c=original.getX(i+2),x=(positions.getX(a)+positions.getX(b)+positions.getX(c))/3,z=(positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3;if(Math.hypot(x-12,z+34)>105)indices.push(a,b,c);}
 geometry.setIndex(indices);
 const near=new T.Color('#5e6856'),far=new T.Color('#77788b'),crest=new T.Color('#70798d');
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i),y=terrainHeight(x,z),r=Math.hypot(x-12,z+34);positions.setY(i,y);
  color.copy(near).lerp(far,T.MathUtils.smoothstep(r,150,580)).lerp(crest,T.MathUtils.smoothstep(y,28,92)*.55);
  // Restrained vegetation bands and cooler distant slopes keep the relief legible.
  color.multiplyScalar(.92+Math.sin(x*.035+z*.017)*Math.cos(z*.027)*.055);color.toArray(colors,i*3);
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.computeVertexNormals();
 const ground=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,fog:false}));
 ground.name='Continuous land and surrounding Michoacán-inspired hills';ground.userData.cityZone='city-landscape';parent.add(ground);
}
