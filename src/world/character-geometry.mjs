import * as T from 'three';

/** Shared tailored silhouette with a waist, sloping shoulders and a neck opening. */
export function residentTorsoGeometry(){
  const profile=[[.145,.875],[.168,.90],[.158,1.01],[.163,1.14],[.19,1.255],[.203,1.28],[.18,1.315],[.078,1.355]];
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16);
  geometry.scale(1,1,.76);geometry.computeVertexNormals();return geometry;
}

/** A unit-height rounded segment, compatible with the existing anatomical rigs. */
export function residentLimbGeometry(){return new T.CapsuleGeometry(1,2,4,10).scale(1,.25,1);}

/** Exact exponential look smoothing without camera bob or movement after key release. */
export function smoothLook(current,target,seconds){
  return current+(target-current)*(1-Math.exp(-22*Math.max(0,Math.min(.05,seconds))));
}
