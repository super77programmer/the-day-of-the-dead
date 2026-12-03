import * as T from 'three';

let shafts:T.Mesh[]=[];
let cemeteryMist:T.Mesh|null=null;

// Tiny radial alpha texture shared by the soft, unlit sprite planes. No shader or lights.
let glowTexture:T.Texture|undefined;
function texture(){
  if(glowTexture)return glowTexture;
  const size=32,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x-(size-1)/2)/(size*.5),(y-(size-1)/2)/(size*.5));
    const i=(y*size+x)*4;data[i]=255;data[i+1]=224;data[i+2]=163;data[i+3]=Math.round(115*Math.max(0,1-r)**2);
  }
  glowTexture=new T.DataTexture(data,size,size,T.RGBAFormat);glowTexture.minFilter=T.LinearMipmapLinearFilter;glowTexture.magFilter=T.LinearFilter;glowTexture.generateMipmaps=true;glowTexture.needsUpdate=true;return glowTexture;
}
function sprite(w:number,h:number,opacity:number){
  const material=new T.MeshBasicMaterial({map:texture(),color:'#ffe3ad',transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.rotation.x=-Math.PI/2;return mesh;
}

/** Install two broad, faint dusk shafts and a low cemetery-gate mist sprite. */
export function addLivingMoodEffects(parent:T.Object3D){
  shafts=[];cemeteryMist=null;
  // Plaza gaps at the west/east roofline: broad transparent ribbons catch the dusk.
  for(const [x,z,angle] of [[42,-47,-.28],[55,-49,.24]]){
    const beam=sprite(3.2,12,.035);beam.rotation.z=angle;beam.position.set(x,3.35,z);beam.userData.baseOpacity=.07;parent.add(beam);shafts.push(beam);
  }
  // A softly feathered ground veil at the cemetery entrance; it never obscures footsteps.
  const mist=sprite(9,3.6,.025);mist.position.set(44,.08,-21);mist.userData.baseOpacity=.055;parent.add(mist);cemeteryMist=mist;
  setLivingMoodEffects(0);
}
/** Night keeps the shafts subdued; the gate mist becomes gently visible after dusk. */
export function setLivingMoodEffects(nightMix:number){
  const night=T.MathUtils.clamp(Number.isFinite(nightMix)?nightMix:0,0,1);
  for(const beam of shafts)(beam.material as T.MeshBasicMaterial).opacity=.012+(1-night)*Number(beam.userData.baseOpacity??.07);
  if(cemeteryMist)(cemeteryMist.material as T.MeshBasicMaterial).opacity=.008+night*Number(cemeteryMist.userData.baseOpacity??.055);
}
