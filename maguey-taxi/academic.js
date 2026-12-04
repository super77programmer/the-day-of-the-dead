import * as T from 'three';
import { buildTaxi, buildSky } from './world.js';
import { segments, segmentAt, heightAt, pieceLabel, domainLabel, recordingX } from './academic-model.mjs';

const colors=[0xffc271,0x92d9d0,0xffa68d,0xb5a2fa,0xe4d174,0xf193b1];
const point=x=>new T.Vector3(x*3,2+heightAt(x)*3,0);
const $=id=>document.getElementById(id);

export function buildAcademic() {
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(0x4c3b63,.006);
  const sky=buildSky();scene.add(sky);
  scene.add(new T.HemisphereLight(0xd7ccff,0xc1848a,2.1));
  const moon=new T.DirectionalLight(0xffd5ac,1.5);moon.position.set(12,25,6);scene.add(moon);
  const cube=new T.BoxGeometry();
  const materials=new Map();
  function block(x,y,z,w,h,d,color) {
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const mesh=new T.Mesh(cube,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);
    return mesh;
  }
  block(36,-2.8,0,290,3,220,0x344f6a);
  block(-13,-.5,0,26,5,29,0x9c7375);
  block(84,2,0,24,12,29,0x8e7897);
  for(let i=0;i<24;i++)block(i*4-12,-1.23,5+(i%7)*3.4,1.4+i%4,.08,.10,0x728198);
  for(let i=0;i<6;i++) {
    const vertices=[];
    const supports=[];
    for(let sample=0;sample<=24;sample++) {
      const p=point(i*4+sample/6);
      vertices.push(p.x,p.y,-1.8,p.x,p.y,1.8);
      if(sample%6===0)supports.push(p);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const faces=[];
    for(let k=0;k<48;k+=2)faces.push(k,k+1,k+2,k+1,k+3,k+2);
    geo.setIndex(faces);geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:colors[i],side:T.DoubleSide})));
    for(const z of [-1.82,1.82]) {
      const rails=[];
      for(let k=0;k<=48;k+=2)rails.push(vertices[k*3],vertices[k*3+1]+.76,z);
      const rail=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(rails,3));
      scene.add(new T.Line(rail,new T.LineBasicMaterial({color:colors[i]})));
      for(const p of supports.slice(0,-1))block(p.x,p.y+.37,z,.14,.75,.14,0x342c44);
    }
    const pier=point(i*4);
    block(pier.x,(pier.y-1)/2,0,1.2,pier.y+1,2.2,0x695779);
  }
  // The altar shares the small box geometry used by the bridge supports.
  block(75,8.32,0,3,.64,3.3,0x58415d);
  block(75.6,8.88,0,1.8,.55,2.5,0xb56e75);
  block(76,9.27,0,.53,.23,2.3,0xe2ae62);
  for(const z of [-.8,0,.8]) {
    block(75.98,9.54,z,.14,.34,.14,0xe9c997);
    block(75.98,9.76,z,.10,.15,.10,0xffa851);
  }
  const cars=new Map();
  let car, x=0, moving=false, recording=false, recordingElapsed=0;
  const canvas=$('academic-graph'), ctx=canvas.getContext('2d');
  const format=n=>n.toFixed(2);
  let fullGrid=true;
  function redraw() {
    const w=canvas.width,h=canvas.height;
    const maxX=fullGrid?28:24,maxY=fullGrid?35:4;
    const px=v=>25+v*(w-43)/maxX, py=v=>h-19-v*(h-29)/maxY;
    ctx.clearRect(0,0,w,h);
    ctx.font='10px monospace';
    if(fullGrid) {
      ctx.strokeStyle='#403853';ctx.lineWidth=1;
      for(let v=0;v<=35;v+=5){
        ctx.beginPath();ctx.moveTo(px(0),py(v));ctx.lineTo(px(28),py(v));ctx.stroke();
        ctx.fillStyle='#ddd0de';ctx.fillText(v,4,py(v)+3);
      }
      for(let v=0;v<=28;v+=4){
        ctx.beginPath();ctx.moveTo(px(v),py(0));ctx.lineTo(px(v),py(35));ctx.stroke();
      }
    }
    ctx.strokeStyle='#9787a4';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(px(0),py(maxY));ctx.lineTo(px(0),py(0));ctx.lineTo(px(maxX),py(0));ctx.stroke();
    segments.forEach((seg,i)=>{
      ctx.strokeStyle='#'+colors[i].toString(16);ctx.lineWidth=2;ctx.beginPath();
      for(let k=0;k<=32;k++){
        const v=i*4+k/8;
        if(k===0)ctx.moveTo(px(v),py(seg.f(v)));else ctx.lineTo(px(v),py(seg.f(v)));
      }
      ctx.stroke();
      ctx.fillStyle='#ddd0de';ctx.font='10px monospace';ctx.fillText(i*4,px(i*4)-5,h-4);
    });
    ctx.fillText('24',px(24)-5,h-4);
    if(fullGrid)ctx.fillText('28',px(28)-5,h-4);
    else ctx.fillText('4',8,py(4)+4);
    ctx.fillStyle='#fff5d8';ctx.beginPath();ctx.arc(px(x),py(heightAt(x)),4,0,Math.PI*2);ctx.fill();
  }
  function sync() {
    const i=segmentAt(x),seg=segments[i],y=heightAt(x);
    $('academic-step').textContent=pieceLabel(i);
    $('academic-formula').textContent=seg.text;
    $('academic-type').textContent=seg.type;
    $('academic-domain').textContent='Domain: '+domainLabel(seg);
    $('academic-detail').textContent=seg.detail;
    $('academic-position').textContent=`(${format(x)}, ${format(y)})`;
    $('academic-play').textContent=moving?'Pause':x===24?'Replay crossing':'Drive';
    $('academic-finish').hidden=x!==24||recording;
    $('academic').classList.toggle('recording',recording);
    $('academic-record').textContent=recording&&x<24?'Stop recording':recording?'Replay recording':'Recording mode';
    $('academic-record-finish').hidden=!recording||x!==24;
    redraw();
  }
  return {
    start(vehicle, record=false) {
      car?.setVisible(false);
      if(!cars.has(vehicle.id)) {
        const model=buildTaxi(scene,vehicle);
        model.root.scale.multiplyScalar(.68);
        cars.set(vehicle.id,model);
      }
      car=cars.get(vehicle.id);
      x=0;moving=false;recording=record;recordingElapsed=0;sync();
    },
    toggle() { if(x===24)x=0;moving=!moving;sync(); },
    reset() { x=0;moving=false;recording=false;recordingElapsed=0;sync(); },
    toggleRecording() {
      if(recording&&x<24)recording=false;
      else {recording=true;x=0;recordingElapsed=0;}
      moving=false;sync();
    },
    toggleGrid() {
      fullGrid=!fullGrid;
      canvas.height=fullGrid?160:98;
      canvas.setAttribute('aria-label',fullGrid?'Assignment grid, x from 0 to 28, y from 0 to 35':'Route detail, x from 0 to 24, y from 0 to 4');
      $('academic-grid').setAttribute('aria-pressed',String(fullGrid));
      $('academic-grid').textContent=fullGrid?'Route detail':'Full grid';
      $('academic-bounds').textContent=fullGrid?'Grid: 0 ≤ x ≤ 28, 0 ≤ y ≤ 35':'Path: 0 ≤ x ≤ 24, 0 ≤ y ≤ 4';
      redraw();
    },
    render(dt,elapsed,held,camera,renderer) {
      if(recording&&x<24) {
        recordingElapsed+=elapsed;
        x=recordingX(recordingElapsed);
        sync();
      } else if(!recording&&(moving||held)) {
        const next=Math.min(24,x+dt*1.65);
        if(next!==x){x=next;if(x===24)moving=false;sync();}
      }
      const p=point(x),portrait=camera.aspect<1;
      car.update({x:p.x,z:p.z,yaw:Math.PI/2,wheel:x*13.1,steer:0,speed:0},'academic',0,false);
      car.root.position.y=p.y+.06;
      const before=Math.max(0,x-.1), after=Math.min(24,x+.1);
      car.root.rotation.x=Math.atan2(heightAt(after)-heightAt(before),after-before);
      camera.position.set(p.x-8,p.y+(portrait?10:8),portrait?18:16);
      camera.lookAt(p.x+(recording&&x===24?2:4),p.y+(portrait?1:1.6),0);
      camera.fov=portrait?67:53;camera.updateProjectionMatrix();
      sky.position.copy(camera.position);
      renderer.render(scene,camera);
    },
  };
}
