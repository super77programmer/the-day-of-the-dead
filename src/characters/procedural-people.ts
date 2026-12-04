import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function coloredParts(parts:[T.BufferGeometry,T.ColorRepresentation][]){
  const indexed=parts.every(([source])=>source.index!==null);
  const inputs=parts.map(([source,tint])=>{
    const geometry=!indexed&&source.index?source.toNonIndexed():source.clone();
    const color=new T.Color(tint),count=geometry.attributes.position.count,values=new Float32Array(count*3);
    const existing=geometry.getAttribute('color');
    for(let i=0;i<count;i++){
      if(existing){values[i*3]=existing.getX(i)*color.r;values[i*3+1]=existing.getY(i)*color.g;values[i*3+2]=existing.getZ(i)*color.b;}
      else color.toArray(values,i*3);
    }
    geometry.setAttribute('color',new T.BufferAttribute(values,3));
    return geometry;
  });
  const result=mergeGeometries(inputs,false)!;
  inputs.forEach(g=>g.dispose());
  return result;
}

export function acousticGuitarGeometry(){
  const outline=new T.Shape();
  outline.moveTo(0,-.17);
  outline.bezierCurveTo(.17,-.17,.20,-.05,.16,.02);
  outline.bezierCurveTo(.135,.06,.14,.10,.175,.13);
  outline.bezierCurveTo(.225,.18,.20,.31,0,.32);
  outline.bezierCurveTo(-.20,.31,-.225,.18,-.175,.13);
  outline.bezierCurveTo(-.14,.10,-.135,.06,-.16,.02);
  outline.bezierCurveTo(-.20,-.05,-.17,-.17,0,-.17);
  const parts:[T.BufferGeometry,T.ColorRepresentation][]=[
    [new T.ExtrudeGeometry(outline,{depth:.075,bevelEnabled:true,bevelSize:.014,bevelThickness:.012,bevelSegments:1,curveSegments:4}).rotateZ(Math.PI).translate(0,.09,-.075),'#a95b33'],
    [new T.ShapeGeometry(outline,4).rotateZ(Math.PI).translate(0,.09,.013),'#d99a55'],
    [new T.CircleGeometry(.042,12).translate(0,.035,.015),'#321d24'],
    [new T.RingGeometry(.046,.053,12).translate(0,.035,.015),'#f4ca81'],
    [new T.BoxGeometry(.063,.49,.044).translate(0,.375,-.008),'#59311f'],
    [new T.BoxGeometry(.086,.104,.05).translate(0,.655,-.013),'#714022'],
    [new T.BoxGeometry(.104,.027,.014).translate(0,-.080,.019),'#59311f'],
  ];
  for(let i=0;i<9;i++)parts.push([new T.BoxGeometry(.061,.003,.002).translate(0,.173+i*.045,.015),'#d0a575']);
  for(let i=0;i<6;i++)parts.push([new T.BoxGeometry(.0018,.68,.002).translate((i-2.5)*.008,.26,.028),'#f4dfb2']);
  for(const side of [-1,1])for(let i=0;i<3;i++)parts.push([new T.BoxGeometry(.025,.013,.022).translate(side*.047,.625+i*.027,-.012),'#d0a575']);
  const result=coloredParts(parts);
  parts.forEach(([g])=>g.dispose());
  return result;
}

let guitarGeometry:T.BufferGeometry|undefined;
const guitarMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.61});
export function createAcousticGuitar(){
  const mesh=new T.Mesh(guitarGeometry??=acousticGuitarGeometry(),guitarMaterial);
  mesh.name='Frets and strings · acoustic guitar';
  return mesh;
}

/** Low-poly authored shapes shared by instanced street people (one geometry per body layer). */
export function createProceduralPeopleGeometry(){
  const torso=new T.LatheGeometry([
    new T.Vector2(0,0),new T.Vector2(.16,0),new T.Vector2(.24,.40),
    new T.Vector2(.18,.66),new T.Vector2(.25,.91),new T.Vector2(.28,1.01),
    new T.Vector2(.25,1.07),new T.Vector2(.075,1.14),new T.Vector2(.065,1.19),new T.Vector2(0,1.19),
  ],12);
  torso.computeVertexNormals();
  // A human skull narrows through the jaw instead of reading as a round bead.
  const head=new T.SphereGeometry(1,12,10),position=head.attributes.position;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),jaw=T.MathUtils.smoothstep(y,-.62,-.05);
    position.setX(i,position.getX(i)*(.72+.28*jaw));
    position.setZ(i,position.getZ(i)*(.82+.18*jaw));
  }
  head.computeVertexNormals();
  const handParts:T.BufferGeometry[]=[new T.SphereGeometry(1,8,6).scale(.065,.085,.045).translate(0,0,0)];
  for(let i=0;i<4;i++)handParts.push(new T.CapsuleGeometry(.014,.072,2,5).rotateZ(-.08+i*.05).translate(-.045+i*.03,-.075,0));
  handParts.push(new T.CapsuleGeometry(.016,.055,2,5).rotateZ(-.72).translate(.07,-.005,0));
  const hands=mergeGeometries(handParts,false)!;hands.computeVertexNormals();handParts.forEach(g=>g.dispose());
  const hatParts:T.BufferGeometry[]=[new T.CylinderGeometry(.25,.25,.035,12),new T.CylinderGeometry(.12,.16,.19,10).translate(0,.105,0)];
  const hat=mergeGeometries(hatParts,false)!;hat.computeVertexNormals();hatParts.forEach(g=>g.dispose());
  const instrument=acousticGuitarGeometry();
  // Front apron panel with a broad lower hem; deliberately one low-poly, rigid layer.
  const apron=new T.BufferGeometry();
  apron.setAttribute('position',new T.Float32BufferAttribute([-.115,.34,.012,.115,.34,.012,.17,-.34,.012,-.17,-.34,.012,-.075,.40,.012,.075,.40,.012],3));
  apron.setIndex([0,1,2,0,2,3,4,5,0,5,1,0]);apron.computeVertexNormals();
  // A triangular shoulder-to-hip rebozo, worn over one shoulder and across the back.
  const paintParts:T.BufferGeometry[]=[new T.ConeGeometry(.035,.085,5).rotateX(Math.PI/2).translate(0,-.045,.285),new T.BoxGeometry(.085,.018,.012).translate(0,-.205,.286)];
  for(const side of [-1,1])paintParts.push(new T.SphereGeometry(1,6,4).scale(.018,.018,.012).translate(side*.14,-.13,.27));
  const facePaint=mergeGeometries(paintParts,false)!;facePaint.computeVertexNormals();paintParts.forEach(g=>g.dispose());
  const rebozo=new T.BufferGeometry();
  rebozo.setAttribute('position',new T.Float32BufferAttribute([-.20,.54,.015,.10,.54,.015,.22,-.48,.015,.10,.54,.015,.23,.44,-.015,.22,-.48,.015],3));
  rebozo.setIndex([0,1,2,3,4,5]);rebozo.computeVertexNormals();
  return {torso,head,hands,hat,apron,rebozo,instrument,facePaint};
}
