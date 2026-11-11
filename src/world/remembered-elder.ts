import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,flower,batchRigid} from './objects';
/** An original stylized elder recalling the family's bundled portrait, with a warm human expression. */
export function createRememberedElder(p:Palette){
 const group=new T.Group(),torso=new T.Group();group.name='Remembered loved one receiving the lantern';group.userData.character='Abuela · silver braids, embroidered blouse and ochre shawl';group.add(torso);
 const skin=new T.MeshStandardMaterial({color:'#c88c68',roughness:.9}),hair=new T.MeshStandardMaterial({color:'#d8d3cc',roughness:.95}),mouth=new T.MeshStandardMaterial({color:'#884942',roughness:.9});
 cylinder(torso,p.cream,0,.51,0,.32,.76);ball(torso,p.cream,0,1.08,0,.245,.33,.17);ball(torso,p.ochre,0,1.3,-.07,.30,.13,.18);
 for(const side of [-1,1]){const shawl=box(torso,p.ochre,side*.22,1.09,.06,.13,.40,.12);shawl.rotation.z=side*.18;for(let k=0;k<3;k++)flower(torso,p,side*(.09+k*.03),.88+k*.13,.17,.035,k%2?p.teal:p.rose);}
 const head=new T.Group();head.position.y=1.52;torso.add(head);ball(head,skin,0,.03,0,.21,.255,.17);ball(head,hair,0,.17,-.04,.225,.16,.16);
 for(const side of [-1,1]){for(let k=0;k<7;k++)ball(head,hair,side*(.20+.013*Math.sin(k)),.03-k*.07,-.015,.06,.06,.052);box(head,side<0?p.teal:p.rose,side*.21,-.40,.015,.10,.035,.04);ball(head,p.dark,side*.082,.055,.158,.023,.018,.013);const brow=box(head,hair,side*.083,.105,.155,.065,.018,.015);brow.rotation.z=side*.12;ball(head,skin,side*.12,-.025,.145,.06,.045,.024);}
 ball(head,skin,0,-.005,.18,.036,.045,.04);
 const smile=new T.Mesh(new T.TorusGeometry(.065,.012,4,14,Math.PI),mouth);smile.position.set(0,-.065,.163);smile.rotation.z=Math.PI;head.add(smile);
 const arms:T.Group[]=[],elbows:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group(),elbow=new T.Group();arm.name=side<0?'recipient-left-arm':'recipient-right-arm';arm.position.set(side*.27,1.26,0);torso.add(arm);box(arm,p.cream,0,-.15,0,.11,.30,.11);elbow.position.y=-.29;arm.add(elbow);box(elbow,p.cream,0,-.11,0,.095,.24,.095);ball(elbow,skin,0,-.25,0,.05,.055,.04);arms.push(arm);elbows.push(elbow);}
 batchRigid(head);for(let i=0;i<arms.length;i++){batchRigid(elbows[i]);batchRigid(arms[i],new Set([elbows[i]]));}batchRigid(torso,new Set([head,...arms]));
 return {group,torso,head,arms,elbows,dispose(){skin.dispose();hair.dispose();mouth.dispose();}};
}
