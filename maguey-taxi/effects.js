import * as T from 'three';
import { terrainY } from './data.js';

export function effects(scene) {
  const size=180;
  const pos=new Float32Array(size*3), color=new Float32Array(size*3), radii=new Float32Array(size), fade=new Float32Array(size);
  const particles=Array.from({length:size},()=>({time:0}));
  const geo=new T.BufferGeometry();
  for(const [key,data,stride] of [['position',pos,3],['tint',color,3],['radius',radii,1],['fade',fade,1]]) {
    geo.setAttribute(key,new T.BufferAttribute(data,stride).setUsage(T.DynamicDrawUsage));
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{height:{value:720}},
    vertexShader:`
      attribute float radius,fade;
      attribute vec3 tint;
      uniform float height;
      varying float a;
      varying vec3 col;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        a=fade;col=tint;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(radius*height/max(1.,-p.z),1.,100.);
      }`,
    fragmentShader:`
      varying float a;
      varying vec3 col;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(col,a*pow(max(0.,1.-r),1.55));
      }`,
  });
  const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=4;scene.add(points);
  const skidGeo=new T.PlaneGeometry(.125,.61);skidGeo.rotateX(-Math.PI/2);
  const skids=new T.InstancedMesh(skidGeo,new T.MeshBasicMaterial({color:0x211a2c,transparent:true,opacity:.73,depthWrite:false}),340);
  skids.count=0;skids.frustumCulled=false;skids.renderOrder=1;skids.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(skids);
  const o=new T.Object3D();let head=0,mark=0;
  const height=(z,mode)=>mode==='city'?terrainY(z):0;
  function birth(x,y,z,dx,dy,dz,lifetime,radius,tint,spark) {
    Object.assign(particles[head++%size],{x,y,z,dx,dy,dz,time:lifetime,lifetime,radius,tint,spark});
  }
  return {
    clear() { for(const p of particles)p.time=0;skids.count=0;mark=0; },
    slide(player,mode) {
      const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
      for(const side of [-1,1]) {
        const x=player.x-1.36*sin+side*.90*cos,z=player.z+1.36*cos+side*.90*sin;
        const y=height(z,mode);
        birth(x,y+.21,z,(Math.random()-.5)*1.75,.54+Math.random()*.45,(Math.random()-.5)*1.75,.45+Math.random()*.27,.57,[.57,.53,.67],false);
        o.position.set(x,y+.036,z);o.rotation.set(0,-player.yaw,0);o.updateMatrix();
        skids.setMatrixAt(mark++%340,o.matrix);skids.count=Math.min(340,mark);skids.instanceMatrix.needsUpdate=true;
      }
    },
    crash(x,z,severity,mode) {
      for(let i=0;i<6+severity*23;i++) {
        const a=Math.random()*Math.PI*2,s=(1+Math.random()*7)*(severity+.4);
        birth(x,height(z,mode)+.57,z,Math.cos(a)*s,1.5+Math.random()*4,Math.sin(a)*s,.17+Math.random()*.33,.07+Math.random()*.07,i%3?[1,.62,.29]:[1,.92,.58],true);
      }
    },
    update(dt,pixelHeight) {
      mat.uniforms.height.value=pixelHeight;
      let active=0;
      for(let i=0;i<size;i++) {
        const p=particles[i];
        if(p.time<=0){fade[i]=0;continue;}
        active++;
        p.time-=dt;
        if(p.spark)p.dy-=dt*11;
        p.x+=p.dx*dt;p.y+=p.dy*dt;p.z+=p.dz*dt;
        pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;
        color.set(p.tint,i*3);
        const t=Math.max(0,p.time/p.lifetime);
        radii[i]=p.radius*(p.spark?1:1+(1-t)*1.4);fade[i]=p.spark?t:t*.58;
      }
      points.visible=active>0;
      if(active>0)for(const a of Object.values(geo.attributes))a.needsUpdate=true;
    },
  };
}

export function buildWind(scene) {
  const count=76, points=new Float32Array(count*6);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
  const material=new T.LineBasicMaterial({color:0xc0dde9,transparent:true,opacity:0,depthWrite:false});
  const lines=new T.LineSegments(geo,material);lines.frustumCulled=false;scene.add(lines);
  const streaks=Array.from({length:count},(_,i)=>({
    along:3+(i*29%count)*.77,
    lateral:(i%2?1:-1)*(2.7+(i*13%37)*.37),
    height:.18+(i*9%29)*.14,
  }));
  return (player,dt,enabled,mode)=>{
    const speed=Math.abs(player.speed);
    lines.visible=enabled&&speed>12;
    if(!lines.visible)return;
    material.opacity=Math.min(.45,(speed-12)*.012);
    const f=Math.sin(player.yaw),c=Math.cos(player.yaw);
    for(let i=0;i<count;i++){
      const s=streaks[i];
      s.along-=dt*(speed+8);
      if(s.along< -6)s.along+=62;
      const x=player.x+f*s.along+c*s.lateral,z=player.z-c*s.along+f*s.lateral;
      const y=(mode==='city'?terrainY(z):0)+s.height;
      const len=.65+speed*.046;
      points.set([x,y,z,x-f*len+c*.15,y-.04,z+c*len+f*.15],i*6);
    }
    geo.attributes.position.needsUpdate=true;
  };
}
