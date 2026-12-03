import * as T from 'three';
import type {Palette} from './materials';
import {marigolds} from './objects';

const TILE_METRES=2.4;
const ORIGIN_X=44;
const ORIGIN_Z=-21;
const EAST_RUN=10;
const SOUTH_RUN=8.5;
const HALF_WIDTH=1.0;
let sharedCarpetMap:T.CanvasTexture|undefined;

function drawMarigold(ctx:CanvasRenderingContext2D,x:number,y:number,r:number){
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<12;i++){
    ctx.save();ctx.rotate(i*Math.PI/6);
    ctx.fillStyle=i%3===0?'#ffca50':'#e98716';
    ctx.beginPath();ctx.ellipse(0,-r*.58,r*.29,r*.57,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.fillStyle='#7c3b16';ctx.beginPath();ctx.arc(0,0,r*.28,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffd362';ctx.beginPath();ctx.arc(0,0,r*.15,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

/** A small local CanvasTexture: staggered cantera cobbles with a woven cempasúchil rosette. */
function carpetMap(){
  if(sharedCarpetMap)return sharedCarpetMap;
  if(typeof document==='undefined')return undefined;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');if(!ctx)return undefined;
  ctx.fillStyle='#332f37';ctx.fillRect(0,0,512,512);
  const stones=['#8d8175','#a09584','#746c69','#b0a18d','#877a72','#9b8d7a'];
  for(let row=-1;row<11;row++)for(let col=-1;col<10;col++){
    const x=col*64+(row%2)*32,y=row*56;
    ctx.fillStyle=stones[(row*7+col*11+48)%stones.length];
    ctx.fillRect(x+2,y+2,60,52);
    ctx.strokeStyle='rgba(239,219,181,.24)';ctx.lineWidth=1.5;ctx.strokeRect(x+4,y+4,56,48);
    ctx.fillStyle='rgba(43,34,34,.18)';
    ctx.fillRect(x+9,y+11,3,2);ctx.fillRect(x+43,y+34,4,2);ctx.fillRect(x+25,y+43,2,3);
  }
  // One readable rosette per paving repeat, with small petal flecks in its corners.
  drawMarigold(ctx,256,256,44);
  for(const [x,y,a] of [[68,80,.2],[444,92,1.1],[85,425,2.4],[430,415,4.2]] as [number,number,number][]){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='#ef9d21';
    ctx.beginPath();ctx.ellipse(0,0,5,12,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  sharedCarpetMap=new T.CanvasTexture(canvas);sharedCarpetMap.colorSpace=T.SRGBColorSpace;
  sharedCarpetMap.wrapS=sharedCarpetMap.wrapT=T.RepeatWrapping;sharedCarpetMap.repeat.set(1,1);sharedCarpetMap.anisotropy=4;
  sharedCarpetMap.needsUpdate=true;return sharedCarpetMap;
}

function borderLine(spots:[number,number,number,number][],x0:number,z0:number,x1:number,z1:number,spacing=.43){
  const length=Math.hypot(x1-x0,z1-z0),steps=Math.max(1,Math.floor(length/spacing));
  for(let i=0;i<=steps;i++){
    const t=i/steps;spots.push([x0+(x1-x0)*t,.115,z0+(z1-z0)*t,.145]);
  }
}

/**
 * Adds the low, walk-through carpet bridge from the cemetery gate into its main Ofrenda Plaza.
 * The deck is a single textured mesh; both cempasúchil borders are static instanced batches.
 */
export function buildCempasuchilBridge(parent:T.Group,p:Pick<Palette,'stone'|'orange'|'yellow'>){
  const shape=new T.Shape();
  shape.moveTo(0,-HALF_WIDTH);
  shape.lineTo(EAST_RUN+HALF_WIDTH,-HALF_WIDTH);
  shape.lineTo(EAST_RUN+HALF_WIDTH,SOUTH_RUN);
  shape.lineTo(EAST_RUN-HALF_WIDTH,SOUTH_RUN);
  shape.lineTo(EAST_RUN-HALF_WIDTH,HALF_WIDTH);
  shape.lineTo(0,HALF_WIDTH);shape.closePath();
  const geometry=new T.ShapeGeometry(shape,1),position=geometry.getAttribute('position'),uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/TILE_METRES,position.getY(i)/TILE_METRES);
  geometry.setAttribute('uv',uv);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();

  const material=(p.stone as T.MeshStandardMaterial).clone();
  material.name='Cempasúchil carpet bridge · marigold and cobblestone';material.color.set('#fff5df');material.roughness=.95;material.side=T.DoubleSide;
  const map=carpetMap()??(p.stone as T.MeshStandardMaterial).map?.clone();
  if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1,1);map.anisotropy=Math.max(4,map.anisotropy);material.map=map;}
  const deck=new T.Mesh(geometry,material);deck.name='Cempasúchil carpet bridge to the main plaza';
  deck.position.set(ORIGIN_X,.086,ORIGIN_Z);deck.rotation.x=-Math.PI/2;deck.castShadow=false;deck.receiveShadow=false;deck.userData.cityZone='cemetery';parent.add(deck);

  const flowers:[number,number,number,number][]=[];
  // West-to-east gate landing; stop short of the elbow so the corner stays open.
  for(const z of [ORIGIN_Z+HALF_WIDTH+.30,ORIGIN_Z-HALF_WIDTH-.30])borderLine(flowers,ORIGIN_X+.24,z,ORIGIN_X+EAST_RUN-1.30,z);
  // Southbound run through the open central aisle between altars and grave rows.
  for(const x of [ORIGIN_X+EAST_RUN-HALF_WIDTH-.30,ORIGIN_X+EAST_RUN+HALF_WIDTH+.30])borderLine(flowers,x,ORIGIN_Z-HALF_WIDTH-.30,x,ORIGIN_Z-SOUTH_RUN+.30);
  const flowerBatches=marigolds(parent,[p.orange,p.yellow],flowers,'Cempasúchil bridge instanced flower border',604,parent);
  flowerBatches.forEach(batch=>{batch.userData.cityZone='cemetery';batch.castShadow=false;batch.receiveShadow=false;});
  return {deck,flowerBatches,flowerCount:flowers.length};
}
