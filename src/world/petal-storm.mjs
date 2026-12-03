/**
 * The marigold petal storm that masks the Living → Afterlife scene swap.
 *
 * It is deliberately independent of the entry-flow cross-fade: nothing here
 * changes `main.ts`'s timing, and the hook only runs when the existing
 * world-swap path actually swaps scenes.
 *
 * Everything is one instanced mesh with a single unlit material, so the storm
 * costs one draw call and no lights. Geometry is built once; the particle
 * field is reused every crossing.
 */

import * as T from 'three';

export const STORM={
  /** A little over one second, then a short settle: 1.35 s total. */
  inSeconds:.62,
  holdSeconds:.22,
  outSeconds:.48,
  get totalSeconds(){return this.inSeconds+this.holdSeconds+this.outSeconds;},
  petals:520,
  /** Reduced-motion crossings get a shorter, still-present whisper. */
  reducedSeconds:.55,
  /** A jump that lands already swapped opens on a closed veil and blows away over this long. */
  coveredSeconds:1.15,
  /** Seconds of storm before the veil is fully closed; a crossing starts this much earlier. */
  get leadSeconds(){return this.inSeconds+this.holdSeconds*.5;},
};


const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>{const p=clamp(t,0,1);return p*p*(3-2*p);};


/** Pure timing: when the scene may be swapped, and how opaque the veil is. */
export function stormFrame(seconds,total=STORM.totalSeconds){
  const s=Number.isFinite(seconds)?Math.max(0,seconds):0;
  const inEnd=total*(STORM.inSeconds/STORM.totalSeconds);
  const holdEnd=total*((STORM.inSeconds+STORM.holdSeconds)/STORM.totalSeconds);
  // The swap lands in the middle of the hold, where the veil is fully closed.
  const swapped=s>=inEnd+Math.min(.06,STORM.holdSeconds*total/STORM.totalSeconds*.5)||s>=holdEnd;
  const opacity=s<inEnd?smooth(s/inEnd):s<holdEnd?1:1-smooth((s-holdEnd)/Math.max(.001,total-holdEnd));
  return {seconds:s,progress:clamp(s/total,0,1),swapped,opacity:clamp(opacity,0,1),active:s<total&&s>=0,done:s>=total};
}

/** A radial marigold-tinted sprite, painted once on a small canvas. */
function petalTexture(){
  const size=64,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(ctx&&typeof ctx.createRadialGradient==='function'){
    const gradient=ctx.createRadialGradient(32,26,2,32,32,30);
    if(gradient){
      // Opaque marigold core with a soft, fully transparent rim: normal blending
      // needs a solid alpha edge to read as a petal rather than a haze.
      gradient.addColorStop(0,'rgba(255,226,150,1)');
      gradient.addColorStop(.35,'rgba(252,176,62,1)');
      gradient.addColorStop(.72,'rgba(232,110,28,.95)');
      gradient.addColorStop(.92,'rgba(186,64,20,.45)');
      gradient.addColorStop(1,'rgba(150,44,12,0)');
      ctx.fillStyle=gradient;
      // A petal silhouette rather than a disc: a soft teardrop.
      ctx.beginPath();ctx.ellipse(32,32,17,28,.35,0,Math.PI*2);ctx.fill();
      // A second, softer lobe: petal edges overlap instead of reading as one blob.
      ctx.globalAlpha=.35;ctx.fillStyle='rgba(255,196,104,1)';ctx.beginPath();ctx.ellipse(37,30,11,19,.5,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

export function createPetalStorm(){
  const root=new T.Group();root.name='Marigold petal storm';root.visible=false;root.renderOrder=40;
  const map=petalTexture();
  // Unlit, depth-test-free marigold petals. Normal blending keeps them readable as
  // petals: hundreds of additive sprites this close to the lens would wash the frame
  // to white, and the swap still needs to read as "petals", not as a flash.
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false,toneMapped:false});
  const geometry=new T.PlaneGeometry(.11,.16);
  const mesh=new T.InstancedMesh(geometry,material,STORM.petals);
  mesh.name='Marigold petals';
  mesh.frustumCulled=false;mesh.renderOrder=41;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(mesh);
  const seeds=Array.from({length:STORM.petals},()=>Math.random());
  const spin=Array.from({length:STORM.petals},()=>Math.random()*Math.PI*2);
  const matrix=new T.Matrix4(),position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,0,1);
  const near=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),forward=new T.Vector3();
  let curve=0,rate=1,active=false,reduced=false;

  /** Places every petal around the camera; called only while the storm is live. */
  function update(field){
    const {camera,seconds}=field;
    // WebGLRenderer refreshes the camera matrix at the start of every pass; do it
    // here too so a storm started outside a render still seats its first petals.
    camera.updateMatrixWorld(true);
    camera.getWorldDirection(forward);
    right.crossVectors(forward,camera.up).normalize();
    up.crossVectors(right,forward).normalize();
    const aspect=Number.isFinite(camera.aspect)&&camera.aspect>0?camera.aspect:1.6;
    const nearDistance=.55,farDistance=3.4;
    for(let i=0;i<STORM.petals;i++){
      const seed=seeds[i];
      // A drifting helix flowing past the lens, deeper petals wider and slower.
      const depth=nearDistance+(farDistance-nearDistance)*((seed*7.13)%1);
      const flow=(seconds*.9+seed*6.1)%1;
      const z=-depth;
      const swirl=(seed*Math.PI*2)+seconds*(1.3+seed*.8);
      const radius=(.18+depth*.42)/aspect;
      const x=Math.cos(swirl)*radius*(1+Math.sin(seconds*.7+seed*5)*.18);
      const y=Math.sin(swirl*.7+seed*3.3)*radius*(.55+((seed*3.7)%1)*.5)+(flow-.5)*.5;
      position.set(x,y,z).applyMatrix4(camera.matrixWorld);
      // Near petals stay small enough not to cover the lens; far ones grow into the
      // current so the swirl has depth without ever becoming a white-out.
      const s=(.30+depth*.30)*(1+Math.sin(seconds*3.1+seed*9)*.12)*(field.density*.7+.3);
      scale.setScalar(Math.max(.001,s));
      quaternion.setFromAxisAngle(axis,spin[i]+seconds*(2.2+seed*3.4));
      matrix.compose(position,quaternion,scale);
      mesh.setMatrixAt(i,matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }

  return {
    root,
    get active(){return active;},
    /**
     * Begins a storm and returns how long it will run in real seconds.
     * `covered` opens on a closed veil: use it when the scene has just been
     * swapped and the reveal itself is the effect. `camera` primes the first
     * frame so even a paused render shows petals in the right place.
     */
    start(reducedMotion=false,covered=false,camera){
      reduced=reducedMotion;
      const lead=covered?STORM.leadSeconds:0;
      const target=reduced?STORM.reducedSeconds:covered?STORM.coveredSeconds:STORM.totalSeconds;
      curve=lead;rate=(STORM.totalSeconds-lead)/Math.max(.05,target);
      active=true;root.visible=true;material.opacity=covered?1:0;
      update({camera:camera??new T.PerspectiveCamera(),seconds:curve,density:reduced?.45:1});
      return (STORM.totalSeconds-lead)/rate;
    },
    /** Advance once per rendered frame; returns the pure frame the caller masks with. */
    step(dt,camera,density=1){
      if(!active)return {...stormFrame(STORM.totalSeconds*1.5),opacity:0,active:false,done:true};
      curve=clamp(curve+(Number.isFinite(dt)?Math.max(0,dt):0)*rate,0,STORM.totalSeconds);
      const frame=stormFrame(curve);
      if(frame.done){
        active=false;root.visible=false;material.opacity=0;
        return {...frame,opacity:0,active:false,done:true};
      }
      update({camera,seconds:curve,density:reduced?.45:clamp(density,.3,1)});
      material.opacity=frame.opacity*.95;
      return frame;
    },
    /** Hard stop for a cancelled or interrupted crossing. */
    stop(){
      active=false;curve=0;material.opacity=0;root.visible=false;
    },
    dispose(){
      active=false;root.removeFromParent();
      geometry.dispose();material.dispose();map.dispose();
      mesh.dispose();
    },
  };
}
