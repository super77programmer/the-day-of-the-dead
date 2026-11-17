import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,flower,mesh,batchRigid} from './objects';
import {addHead,torsoGeo,neckGeo,sleeveGeo,cuffSleeveGeo,handGeo,skirtGeo,skirtBandGeo,shawlGeo} from './anatomy';
/** An original stylized elder recalling the family's bundled portrait, with a warm human expression. */
export function createRememberedElder(p:Palette){
 const group=new T.Group(),torso=new T.Group();group.name='Remembered loved one receiving the lantern';group.userData.character='Abuela · silver braids, embroidered blouse and ochre shawl';group.add(torso);
 // Seated, her hips drop toward the cushion. Two measured defects are fixed here together, because
 // fixing either one alone reintroduces the other:
 //
 //   BELOW THE FLOOR. The drop used to be -0.27 with the whole group left at y 0.06, which put her
 //   soles at y 0.055 - under the opera floor, whose top is 0.065.
 //   IN THE CHAIR. Measured against the reserved chair's own batch (`Opera velvet seat cushions`, top
 //   y 0.585), her hip block's underside sat at 0.42: 0.165 m down through the seat, with the hip block
 //   running back to z 0.51 into the backrest. She was not sitting on the chair, she was inside it.
 //
 // So the pose is re-proportioned, not shifted: the hips rest just on the cushion, the shin and shoe run
 // is lengthened until her soles stand on the floor rather than through it, and the hip block is made
 // shallower so it clears the backrest. The standing skirt is hidden while she is seated but is still in
 // the graph, and a hidden mesh is still measured by Box3.setFromObject and drawn by anything that
 // forces visibility; it hangs 0.19 m below the root, so it is lifted by the same amount while seated
 // and can never show through the floor.
 const SEATED_DROP=-.20;
 // Both in the torso's own frame, so they move with SEATED_DROP. `SEATED_KNEE` is the underside of the
 // hip block, which lands on the cushion top; `SEATED_SOLE` is the bottom of the soles, which stand on
 // the opera floor. Their difference is the shin run, so the two contact points can be read off
 // directly: world y = 0.06 + SEATED_DROP + local (the group sits at 0.06, cushion top 0.585, floor 0.065).
 const SEATED_HIP=.835,SEATED_KNEE=.725,SEATED_SOLE=.215;
 // Seated arm pose: hands come up onto her lap (y 0.80) instead of hanging through the seat cushion.
 const SEATED_ARM=-.55,SEATED_ELBOW=-1.15;
 const skin=new T.MeshStandardMaterial({color:'#c88c68',roughness:.78}),hair=new T.MeshStandardMaterial({color:'#d8d3cc',roughness:.6});
 // Long cream skirt with an embroidered hem, blouse, and the ochre rebozo from her portrait.
 const standing=new T.Group(),seated=new T.Group();standing.name='Companion standing skirt';seated.name='Companion seated skirt and feet';seated.visible=false;torso.add(standing,seated);
 mesh(standing,skirtGeo(.86,.36,.16,9),p.cream,0,.88,0);mesh(standing,skirtBandGeo(.86,.36,.90,.985,.16,9),p.ochre,0,.88,0);mesh(standing,skirtBandGeo(.86,.36,.80,.84,.16,9),p.teal,0,.88,0);
 // Hips on the cushion, shins down to soles standing on the floor, and the whole block shallow enough
 // that it stops in front of the backrest instead of passing through it.
 box(seated,p.cream,0,SEATED_HIP,.06,.62,.22,.46).name='Companion seated hips';
 box(seated,p.cream,0,(SEATED_KNEE+SEATED_SOLE+.04)/2,.415,.54,SEATED_KNEE-SEATED_SOLE-.04,.14).name='Companion seated shins';
 box(seated,p.ochre,0,SEATED_SOLE+.05,.435,.56,.07,.15);
 for(const x of [-.14,.14])box(seated,p.dark,x,SEATED_SOLE+.04,.50,.18,.08,.28).name='Companion seated shoes';
 mesh(torso,torsoGeo(1.26,true),p.cream,0,0,0,1.08,1,1.12);mesh(torso,neckGeo,skin,0,1.315,0);mesh(torso,skirtBandGeo(.86,.36,0,.05,.16,9),p.teal,0,.885,0);mesh(torso,shawlGeo(1.26),p.ochre,0,0,0,1.1,1,1.16);
 for(const side of [-1,1]){const fall=ball(torso,p.ochre,side*.115,1.05,.105,.07,.22,.035);fall.rotation.z=side*.14;for(let k=0;k<3;k++)flower(torso,p,side*(.07+k*.03),.90+k*.12,.145,.032,k%2?p.teal:p.rose);}
 const head=new T.Group();head.position.y=1.52;torso.add(head);
 const face=addHead(head,{skin,hair},{feminine:true,style:'braids',variant:1,elder:true,smile:1});
 for(const side of [-1,1]){ball(face,side<0?p.teal:p.rose,side*.098,-.385,.07,.03,.018,.024);}
 const arms:T.Group[]=[],elbows:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group(),elbow=new T.Group();arm.name=side<0?'recipient-left-arm':'recipient-right-arm';arm.position.set(side*.24,1.26,0);torso.add(arm);mesh(arm,sleeveGeo,p.cream,0,0,0,1.05,1.1,1.05);elbow.position.y=-.29;arm.add(elbow);mesh(elbow,cuffSleeveGeo,p.cream,0,0,0);mesh(elbow,side<0?handGeo.left:handGeo.right,skin,0,-.228,0);arms.push(arm);elbows.push(elbow);}
 batchRigid(standing);batchRigid(seated);batchRigid(head);for(let i=0;i<arms.length;i++){batchRigid(elbows[i]);batchRigid(arms[i],new Set([elbows[i]]));}batchRigid(torso,new Set([standing,seated,head,...arms]));
 return {group,torso,head,arms,elbows,setSeated(value:boolean){
  standing.visible=!value;seated.visible=value;
  torso.position.y=value?SEATED_DROP:0;standing.position.y=value?-SEATED_DROP:0;
  // Seated, her hands were hanging at y 0.474 - inside the cushion, which is the "chair intersection"
  // that was reported. Her lap is at y 0.80 once she is seated, so the forearms lift to put her hands
  // there: hands resting on her lap holding the lantern, which is also what she is doing in the seat.
  for(const [index,elbow] of elbows.entries()){
    elbow.rotation.x=value?SEATED_ELBOW:0;
    arms[index].rotation.x=value?SEATED_ARM:0;
  }
  group.userData.seated=value;
},dispose(){skin.dispose();hair.dispose();}};
}
