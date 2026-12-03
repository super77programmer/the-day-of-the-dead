import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Low-poly authored shapes shared by instanced street people (one geometry per body layer). */
export function createProceduralPeopleGeometry(){
  const torso=new T.LatheGeometry([
    new T.Vector2(.16,0),new T.Vector2(.21,.08),new T.Vector2(.24,.42),
    new T.Vector2(.19,.78),new T.Vector2(.25,1.02),new T.Vector2(.31,1.12),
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
  const guitarParts=[new T.SphereGeometry(1,10,8).scale(.135,.20,.055),new T.BoxGeometry(.052,.48,.035).translate(0,.34,0),new T.CylinderGeometry(.018,.018,.07,6).rotateX(Math.PI/2).translate(0,.57,.01)];
  const instrument=mergeGeometries(guitarParts,false)!;instrument.computeVertexNormals();guitarParts.forEach(g=>g.dispose());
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
