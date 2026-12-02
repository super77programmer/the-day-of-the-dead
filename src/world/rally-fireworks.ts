import * as T from 'three';

/** Explicitly-triggered, bounded cathedral finale. No idle/ambient fireworks are scheduled. */
export function createRallyFireworks(scene:T.Scene){
  const count=144,bursts=6,total=count*bursts,root=new T.Group();root.name='Maths rally cathedral fireworks finale';root.visible=false;scene.add(root);
  const geometry=new T.SphereGeometry(.055,5,4),material=new T.MeshBasicMaterial({color:'#ffd36c',transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  const sparks=new T.InstancedMesh(geometry,material,total);sparks.name='Instanced firework sparks';sparks.frustumCulled=false;root.add(sparks);
  const trailGeo=new T.BoxGeometry(.025,.25,.025),trailMat=new T.MeshBasicMaterial({color:'#ff9a52',transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  const trails=new T.InstancedMesh(trailGeo,trailMat,total);trails.name='Instanced firework trails';trails.frustumCulled=false;root.add(trails);
  const flashGeo=new T.SphereGeometry(.22,6,4),flashMat=new T.MeshBasicMaterial({color:'#fff2bd',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const flashes=new T.InstancedMesh(flashGeo,flashMat,bursts);flashes.name='Firework crackle flashes';flashes.frustumCulled=false;root.add(flashes);
  const rng=(n:number)=>{const x=Math.sin(n*127.1+41.7)*43758.5453;return x-Math.floor(x);};
  const dir=new T.Vector3(),up=new T.Vector3(0,1,0),point=new T.Object3D(),dummy=new T.Object3D();
  const launch=[-46,15,13] as const;
  let startedAt=-Infinity,active=false;
  const hide=()=>{root.visible=false;active=false;material.opacity=trailMat.opacity=flashMat.opacity=0;};
  return {trigger(now:number){startedAt=now;active=true;root.visible=true;},update(now:number,motion:boolean){
    if(!active||!motion)return;
    const elapsed=now-startedAt;
    if(elapsed>=20){hide();return;}
    const dt=elapsed;
    for(let b=0;b<bursts;b++){
      const age=dt-b*3.1-0.45,originX=launch[0]+(b%3-1)*2.8,originY=launch[1]+(b%2)*2.0,originZ=launch[2]-(b%2)*2.0;
      const enabled=age>=0&&age<3.2,fade=enabled?Math.min(1,age*4,Math.max(0,(3.2-age)*.85)):0;
      for(let i=0;i<count;i++){
        const k=b*count+i,az=rng(k+1)*Math.PI*2,y=rng(k+7)*2-1,s=Math.sqrt(1-y*y),speed=3.2+rng(k+19)*4.4;
        dir.set(Math.cos(az)*s,y,Math.sin(az)*s);
        const d=enabled?age:0,gravity=age>0?-.55*d*d:0;
        point.position.set(originX+dir.x*speed*d,originY+dir.y*speed*d+gravity,originZ+dir.z*speed*d);
        const alive=enabled&&point.position.y>2;
        point.scale.setScalar(alive?(.65+rng(k+33)*.7)*fade:.00001);point.updateMatrix();sparks.setMatrixAt(k,point.matrix);
        dummy.position.copy(point.position);dummy.quaternion.setFromUnitVectors(up,dir);dummy.scale.set(.7,alive?Math.max(.08,.18+speed*.018):.00001,.7);dummy.updateMatrix();trails.setMatrixAt(k,dummy.matrix);
      }
      const f=bursts+b;dummy.position.set(originX,originY,originZ);dummy.scale.setScalar(age>=0&&age<.16?Math.max(.001,(1-age/.16)*1.7):.001);dummy.updateMatrix();flashes.setMatrixAt(b,dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;trails.instanceMatrix.needsUpdate=true;flashes.instanceMatrix.needsUpdate=true;
    material.opacity=.9;trailMat.opacity=.38;flashMat.opacity=.9;
    // Warm palette shifts by burst using per-instance colors (no extra draw calls).
    const palette=['#ffbd55','#ff5f91','#62e8da','#c89aff','#ffe28b','#ff885e'];
    for(let b=0;b<bursts;b++){const c=new T.Color(palette[b]);for(let i=0;i<count;i++)sparks.setColorAt(b*count+i,c);}
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  },dispose(){hide();scene.remove(root);geometry.dispose();material.dispose();trailGeo.dispose();trailMat.dispose();flashGeo.dispose();flashMat.dispose();}};
}
