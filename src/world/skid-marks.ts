import * as T from 'three';

/**
 * Skid-mark ribbons for rally cars: one merged, ring-buffered strip of quads.
 *
 * Each wheel track appends ribbon segments to a single BufferGeometry, so a
 * full slide costs one draw call no matter how long it lasts. The segment pool
 * is a strict ring buffer — the oldest mark is the one overwritten — and marks
 * fade out through per-vertex alpha (a 4-component colour attribute, which
 * three.js multiplies into the material alpha without any custom shader).
 */
const MIN_SEGMENT=.17,MAX_GAP=3.4;

/** Pure mark fade: dark rubber that lightens away over the mark's life. */
export function skidAlpha(age:number,life:number,opacity:number):number{
  const l=Math.max(.001,life),a=Math.min(Math.max(0,age),l);
  return a>=l?0:opacity*Math.pow(1-a/l,1.35);
}

/** Quad corners for one ribbon segment, laid across `width` perpendicular to the run. */
export function ribbonQuad(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number},width:number,lift=0){
  const half=width*.5;
  let dx=to.x-from.x,dz=to.z-from.z;
  const length=Math.hypot(dx,dz)||1;
  dx/=length;dz/=length;
  const px=-dz*half,pz=dx*half;
  return [
    [from.x+px,from.y+lift,from.z+pz],
    [from.x-px,from.y+lift,from.z-pz],
    [to.x-px,to.y+lift,to.z-pz],
    [to.x+px,to.y+lift,to.z+pz],
  ];
}

export type SkidMarkOptions={capacity?:number;color?:string;opacity?:number;life?:number;width?:number;lift?:number;name?:string};
export type SkidMarks={
  mark(track:number,point:{x:number;y:number;z:number}):boolean;
  update(dt:number):void;
  readonly segments:number;
  readonly head:number;
  readonly capacity:number;
  reset():void;
  dispose():void;
};

export function createSkidMarks(parent:T.Object3D,options:SkidMarkOptions={}):SkidMarks{
  const capacity=Math.max(4,Math.floor(options.capacity??210));
  const color=new T.Color(options.color??'#160f14');
  const opacity=options.opacity??.5,life=options.life??14,width=options.width??.34,lift=options.lift??.022;
  const geometry=new T.BufferGeometry();
  const positions=new Float32Array(capacity*4*3);
  const colors=new Float32Array(capacity*4*4);
  const IndexArray=capacity*4>65535?Uint32Array:Uint16Array;
  const indices=new IndexArray(capacity*6);
  for(let s=0;s<capacity;s++){
    const v=s*4,i=s*6;
    indices[i]=v;indices[i+1]=v+1;indices[i+2]=v+2;
    indices[i+3]=v;indices[i+4]=v+2;indices[i+5]=v+3;
  }
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,4));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  geometry.setDrawRange(0,0);
  const material=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:1,depthWrite:false,side:T.DoubleSide,toneMapped:true});
  material.name=options.name??'Rally skid-mark material';
  material.polygonOffset=true;material.polygonOffsetFactor=-2;material.polygonOffsetUnits=-2;
  const mesh=new T.Mesh(geometry,material);
  mesh.name=options.name??'Rally skid-mark ribbons';
  mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.frustumCulled=false;mesh.renderOrder=1;
  parent.add(mesh);

  const birth=new Float32Array(capacity);
  type TrackPoint={x:number;y:number;z:number};
  const prev:(TrackPoint|null)[]=[null,null];
  let head=0,segments=0,clock=0,aliveCount=0;

  const paint=(s:number,alpha:number)=>{
    for(let k=0;k<4;k++){
      const i=(s*4+k)*4;
      colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;colors[i+3]=alpha;
    }
  };

  return {
    mark(track,point){
      const slot=track===1?1:0;
      const from=prev[slot];
      if(from){
        const distance=Math.hypot(point.x-from.x,point.z-from.z);
        if(distance>MAX_GAP){prev[slot]={...point};return false;}
        if(distance<MIN_SEGMENT)return false;
      }
      prev[slot]={...point};
      if(!from)return false;
      const s=head;head=(head+1)%capacity;
      const quad=ribbonQuad(from,point,width,lift);
      for(let k=0;k<4;k++){
        const i=(s*4+k)*3;
        positions[i]=quad[k][0];positions[i+1]=quad[k][1];positions[i+2]=quad[k][2];
      }
      paint(s,opacity);
      birth[s]=clock;
      segments=Math.min(capacity,segments+1);
      geometry.setDrawRange(0,segments*6);
      geometry.getAttribute('position').needsUpdate=true;
      geometry.getAttribute('color').needsUpdate=true;
      aliveCount++;
      return true;
    },
    update(dt){
      const step=Math.min(.05,Math.max(0,dt));
      clock+=step;
      if(aliveCount===0)return;
      let alive=0;
      for(let s=0;s<segments;s++){
        const alpha=skidAlpha(clock-birth[s],life,opacity);
        if(alpha>0)alive++;
        paint(s,alpha);
      }
      aliveCount=alive;
      geometry.getAttribute('color').needsUpdate=true;
    },
    get segments(){return segments;},
    get head(){return head;},
    get capacity(){return capacity;},
    reset(){
      head=0;segments=0;aliveCount=0;
      prev[0]=prev[1]=null;
      birth.fill(0);colors.fill(0);
      geometry.setDrawRange(0,0);
      geometry.getAttribute('position').needsUpdate=true;
      geometry.getAttribute('color').needsUpdate=true;
    },
    dispose(){
      parent.remove(mesh);
      geometry.dispose();material.dispose();
    },
  };
}
