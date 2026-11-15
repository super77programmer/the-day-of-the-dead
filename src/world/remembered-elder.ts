import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,flower,mesh,batchRigid} from './objects';
import {addHead,torsoGeo,neckGeo,sleeveGeo,cuffSleeveGeo,handGeo,skirtGeo,skirtBandGeo,shawlGeo} from './anatomy';
/** An original stylized elder recalling the family's bundled portrait, with a warm human expression. */
export function createRememberedElder(p:Palette){
 const group=new T.Group(),torso=new T.Group();group.name='Remembered loved one receiving the lantern';group.userData.character='Abuela · silver braids, embroidered blouse and ochre shawl';group.add(torso);
 const skin=new T.MeshStandardMaterial({color:'#c88c68',roughness:.78}),hair=new T.MeshStandardMaterial({color:'#d8d3cc',roughness:.6});
 // Long cream skirt with an embroidered hem, blouse, and the ochre rebozo from her portrait.
 const standing=new T.Group(),seated=new T.Group();standing.name='Companion standing skirt';seated.name='Companion seated skirt and feet';seated.visible=false;torso.add(standing,seated);
 mesh(standing,skirtGeo(.86,.36,.16,9),p.cream,0,.88,0);mesh(standing,skirtBandGeo(.86,.36,.90,.985,.16,9),p.ochre,0,.88,0);mesh(standing,skirtBandGeo(.86,.36,.80,.84,.16,9),p.teal,0,.88,0);
 box(seated,p.cream,0,.74,.20,.62,.22,.62);box(seated,p.cream,0,.48,.43,.54,.42,.14);box(seated,p.ochre,0,.30,.44,.56,.07,.15);
 for(const x of [-.14,.14])box(seated,p.dark,x,.31,.49,.18,.08,.28);
 mesh(torso,torsoGeo(1.26,true),p.cream,0,0,0,1.08,1,1.12);mesh(torso,neckGeo,skin,0,1.315,0);mesh(torso,skirtBandGeo(.86,.36,0,.05,.16,9),p.teal,0,.885,0);mesh(torso,shawlGeo(1.26),p.ochre,0,0,0,1.1,1,1.16);
 for(const side of [-1,1]){const fall=ball(torso,p.ochre,side*.115,1.05,.105,.07,.22,.035);fall.rotation.z=side*.14;for(let k=0;k<3;k++)flower(torso,p,side*(.07+k*.03),.90+k*.12,.145,.032,k%2?p.teal:p.rose);}
 const head=new T.Group();head.position.y=1.52;torso.add(head);
 const face=addHead(head,{skin,hair},{feminine:true,style:'braids',variant:1,elder:true,smile:1});
 for(const side of [-1,1]){ball(face,side<0?p.teal:p.rose,side*.098,-.385,.07,.03,.018,.024);}
 const arms:T.Group[]=[],elbows:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group(),elbow=new T.Group();arm.name=side<0?'recipient-left-arm':'recipient-right-arm';arm.position.set(side*.24,1.26,0);torso.add(arm);mesh(arm,sleeveGeo,p.cream,0,0,0,1.05,1.1,1.05);elbow.position.y=-.29;arm.add(elbow);mesh(elbow,cuffSleeveGeo,p.cream,0,0,0);mesh(elbow,side<0?handGeo.left:handGeo.right,skin,0,-.228,0);arms.push(arm);elbows.push(elbow);}
 batchRigid(standing);batchRigid(seated);batchRigid(head);for(let i=0;i<arms.length;i++){batchRigid(elbows[i]);batchRigid(arms[i],new Set([elbows[i]]));}batchRigid(torso,new Set([standing,seated,head,...arms]));
 return {group,torso,head,arms,elbows,setSeated(value:boolean){standing.visible=!value;seated.visible=value;torso.position.y=value?-.27:0;group.userData.seated=value;},dispose(){skin.dispose();hair.dispose();}};
}
