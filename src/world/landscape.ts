import * as T from 'three';
import {terrainHeight} from './terrain.mjs';

const span=1400,segments=96,centerX=12,centerZ=-34,step=span/segments;

export function landscapeSurfaceHeight(x:number,z:number){
 const gx=(x-centerX+span/2)/step,gz=(z-centerZ+span/2)/step;
 const ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
 const x0=centerX-span/2+ix*step,z0=centerZ-span/2+iz*step;
 const h10=terrainHeight(x0+step,z0),h01=terrainHeight(x0,z0+step);
 return u+v<=1
  ? terrainHeight(x0,z0)*(1-u-v)+h10*u+h01*v
  : terrainHeight(x0+step,z0+step)*(u+v-1)+h10*(1-v)+h01*(1-u);
}

/** Continuous land and rolling hills, rather than a paved plane against empty sky. */
export function buildLandscape(parent:T.Group){
 const geometry=new T.PlaneGeometry(span,span,segments,segments);geometry.rotateX(-Math.PI/2);geometry.translate(centerX,0,centerZ);
 const positions=geometry.getAttribute('position'),colors=new Float32Array(positions.count*3),color=new T.Color();
 // The precisely cut central parcels own the basin and its canal banks. The
 // broad terrain only surrounds them, so no opaque sheet covers the water.
 const original=geometry.getIndex()!,indices:number[]=[];
 for(let i=0;i<original.count;i+=3){const a=original.getX(i),b=original.getX(i+1),c=original.getX(i+2),x=(positions.getX(a)+positions.getX(b)+positions.getX(c))/3,z=(positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3;if(Math.hypot(x-12,z+34)>105)indices.push(a,b,c);}
 geometry.setIndex(indices);
 const near=new T.Color('#282d38'),far=new T.Color('#2e2b45'),crest=new T.Color('#423d68');
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i),y=terrainHeight(x,z),r=Math.hypot(x-12,z+34);positions.setY(i,y);
  color.copy(near).lerp(far,T.MathUtils.smoothstep(r,150,580)).lerp(crest,T.MathUtils.smoothstep(y,28,92)*.55);
  // Restrained vegetation bands and cooler distant slopes keep the relief legible.
  color.multiplyScalar(.92+Math.sin(x*.035+z*.017)*Math.cos(z*.027)*.055);color.toArray(colors,i*3);
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.computeVertexNormals();
 const ground=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,fog:true}));
 ground.name='Continuous land and surrounding Michoacán-inspired hills';ground.userData.cityZone='city-landscape';parent.add(ground);
}
