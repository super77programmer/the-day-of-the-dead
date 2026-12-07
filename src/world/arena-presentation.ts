import * as T from 'three';

export const arenaCars=[
 {name:'Marigold GT',color:'#ed9b43',profile:'gt',description:'Gold fastback'},
 {name:'Turquesa Rally',color:'#39b5a8',profile:'rally',description:'Teal rally hatch'},
 {name:'Obsidian Sprint',color:'#9f86d4',profile:'sprint',description:'Violet low coupe'},
] as const;
export const arenaSponsors=['Marigold Motors','Luna Gear','Cielo Spark'] as const;
type TrackSample={x:number;z:number};
export function arenaMap(samples:TrackSample[],checkpoints:TrackSample[]){
 const lowX=Math.min(...samples.map(p=>p.x)),unitX=Math.max(...samples.map(p=>p.x))-lowX;
 const lowZ=Math.min(...samples.map(p=>p.z)),unitZ=Math.max(...samples.map(p=>p.z))-lowZ;
 const scale=70/Math.max(unitX,unitZ),midX=lowX+unitX/2,midZ=lowZ+unitZ/2;
 const xy=({x,z}:TrackSample)=>[52+(x-midX)*scale,43+(z-midZ)*scale];
 const route=samples.map((p,i)=>{const [x,y]=xy(p);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}).join(' ')+' Z';
 return {xy,markup:`<svg viewBox="0 0 104 86" role="img" aria-label="Circuit map with six maths checkpoints and your car"><path class="arena-map-road" d="${route}"/><path class="arena-map-trace" d="${route}"/>${checkpoints.map((p,i)=>{const [x,y]=xy(p);return `<circle class="arena-map-check" data-map-check="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2"/>`;}).join('')}<circle data-map-car cx="${xy(samples[0])[0]}" cy="${xy(samples[0])[1]}" r="3.25"/></svg>`};
}

/** Race-only set dressing. Nothing registers a collider, a light, or an input. */
export function buildArenaGrandstands(root:T.Group,box:T.BoxGeometry,track:TrackSample[]){
 const arena=new T.Group();arena.name='Marigold Arena presentation';root.add(arena);
 const profiles=[{x:34.60,z:-44.90,side:1},{x:34.65,z:-49.80,side:-1}];
 const boxes:{m:T.Matrix4;color:T.Color}[]=[],dummy=new T.Object3D();
 const canPlace=(x:number,z:number,w:number,d:number)=>
  track.every(p=>Math.hypot(Math.max(0,Math.abs(p.x-x)-w/2),Math.max(0,Math.abs(p.z-z)-d/2))>1.04);
 const put=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  boxes.push({m:dummy.matrix.clone(),color:new T.Color(color)});
 };
 const signPositions:{x:number;y:number;z:number;dir:number;index:number}[]=[];
 const indigo='#2a233e',gold='#eb9c4c',plum='#9a476f',paper='#ffe3b4',wood='#7b4739';
 for(const {x,z,side} of profiles){
  if(!canPlace(x,z,1.04,2.34))continue;
  put(x,.065,z,1.04,.13,2.34,wood);
  for(let r=0;r<3;r++){
   const xx=x-side*(r-1)*.30,height=.17+r*.155;
   put(xx,height/2,z,.32,height,2.16,indigo);
   put(xx,height+.025,z,.30,.06,2.08,r%2?gold:plum);
   for(let s=0;s<5;s++){
    const zz=z+(s-2)*.403, c=[plum,'#4b9e93',gold,'#6e6ca6'][(r+s*2)%4];
    put(xx,height+.155,zz,.135,.24,.13,c);
    put(xx+side*.04,height+.326,zz,.102,.117,.105,['#aa6549','#e3ab79','#966255'][(r+s)%3]);
   }
  }
  for(const s of [-1,1]){
   put(x-side*.45,.79,z+s*1.1,.068,1.58,.075,indigo);
   put(x+side*.42,.76,z+s*1.1,.068,1.52,.075,indigo);
   put(x,.645,z+s*1.09,.98,.044,.065,paper);
  }
  put(x,1.58,z,1.04,.09,2.34,plum);
  for(let i=0;i<9;i++)put(x+side*.50,1.53,z+(i-4)*.245,.048,.072,.244,i%2?plum:gold);
  signPositions.push({x:x+side*.53,z,y:1.37,dir:side,index:side===1?0:1});
 }
 // Third sponsor sits on the freestanding board only if it clears the full route.
 for(const [x,z] of [[34.8,-47.62],[34.75,-44.63],[34.65,-50.52]]){
  if(!canPlace(x,z,.23,.82))continue;
  put(x,.435,z,.18,.86,.82,indigo);
  signPositions.push({x:x+.102,y:.64,z,dir:1,index:2},{x:x-.102,y:.64,z,dir:-1,index:2});
  break;
 }
 const fixtureMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.87});
 const batch=new T.InstancedMesh(box,fixtureMaterial,boxes.length);
 batch.name='Arena grandstands and spectator rails';
 boxes.forEach(({m,color},i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,color);});
 arena.add(batch);
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=264;
 let ctx:CanvasRenderingContext2D|null=null;
 // DOM-only tests have no CanvasRenderingContext2D; arena still has its 3D stands.
 if(typeof window.CanvasRenderingContext2D!=='undefined')ctx=canvas.getContext('2d');
 const resources:{dispose():void}[]=[batch,fixtureMaterial];
 if(ctx){
  for(const [i,name] of arenaSponsors.entries()){
   const y=i*88;
   ctx.fillStyle=['#2c202e','#234749','#392748'][i];ctx.fillRect(0,y,384,88);
   ctx.strokeStyle='#efb66a';ctx.lineWidth=2;ctx.strokeRect(5,y+5,374,78);
   ctx.fillStyle='#ffe0ad';ctx.font='700 31px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(name.toUpperCase(),192,y+35);
   ctx.font='600 13px sans-serif';ctx.fillText('FICTIONAL • MARIGOLD ARENA',192,y+65);
  }
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:atlas,toneMapped:false});
  const geometry=new T.BufferGeometry(),vertices:number[]=[],uvs:number[]=[],indices:number[]=[];
  for(const {x,y,z,dir,index} of signPositions){
   const n=vertices.length/3,w=index===2?.72:1.78,h=index===2?.20:.335;
   vertices.push(x,y-h/2,z+w/2*dir,x,y-h/2,z-w/2*dir,x,y+h/2,z+w/2*dir,x,y+h/2,z-w/2*dir);
   const v=1-(index+1)/3;uvs.push(.006,v+.004,.994,v+.004,.006,v+1/3-.004,.994,v+1/3-.004);
   indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
  const signs=new T.Mesh(geometry,material);signs.name='Fictional arena sponsor boards';arena.add(signs);
  resources.push(atlas,material,geometry);
 }
 return {arena,dispose(){arena.removeFromParent();resources.forEach(r=>r.dispose());}};
}
