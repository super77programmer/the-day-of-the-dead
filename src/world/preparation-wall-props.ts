import * as T from 'three';
import {HOME_LAYOUT} from './home-layout.mjs';
import type {Palette} from './materials';

type Piece={x:number;y:number;z:number;w:number;h:number;d:number;color:T.Color;angle:number};
type AddPiece=(source:T.MeshStandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,angle?:number)=>void;

export function buildPreparationWallProps(architecture:T.Group,p:Palette){
  const boxGeometry=new T.BoxGeometry(1,1,1);
  const roundGeometry=new T.CylinderGeometry(.5,.5,1,8).rotateX(Math.PI/2);
  const material=new T.MeshStandardMaterial({roughness:.83});
  function display(index:number,side:number,zone:string,name:string,draw:(block:AddPiece,round:AddPiece)=>void){
    const blocks:Piece[]=[],rounds:Piece[]=[];
    const collect=(pieces:Piece[]):AddPiece=>(source,x,y,z,w,h,d,angle=0)=>pieces.push({x,y,z,w,h,d,color:source.color,angle});
    const block=collect(blocks);
    block(p.wood,0,0,.024,1.96,.78,.056);
    block(p.woodLight,0,0,.054,1.83,.65,.018);
    draw(block,collect(rounds));
    const wall=new T.Matrix4().makeRotationY(side>0?Math.PI:0);
    wall.setPosition(24.65,1.82,HOME_LAYOUT.centers[index]+side*2.345);
    const stamp=new T.Object3D();
    for(const [label,geometry,pieces] of [['woodwork',boxGeometry,blocks],['relief',roundGeometry,rounds]] as const){
      const batch=new T.InstancedMesh(geometry,material,pieces.length);
      batch.name=`${name} ${label}`;
      batch.userData.cityZone=zone;
      pieces.forEach(({x,y,z,w,h,d,angle,color},i)=>{
        stamp.position.set(x,y,z);stamp.rotation.z=angle;stamp.scale.set(w,h,d);stamp.updateMatrix();
        batch.setMatrixAt(i,stamp.matrix.premultiply(wall));
        batch.setColorAt(i,color);
      });
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
      batch.computeBoundingBox();batch.computeBoundingSphere();
      architecture.add(batch);
    }
  }

  display(0,-1,'living-home-paper','Paper-folding sample board',(block,round)=>{
    block(p.wood,-.29,.21,.071,1.03,.047,.025);
    [p.pink,p.paperTeal,p.purple].forEach((paper,i)=>{
      const x=-.68+i*.37;
      block(paper,x,-.014,.08,.25,.35,.024,(i-1)*.11);
      block(p.cream,x,-.14,.097,.21,.022,.013,(i-1)*.11);
      block(p.gold,x,.19,.091,.065,.085,.04);
    });
    round(p.terra,.61,0,.081,.51,.51,.037);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      round(i%2?p.orange:p.yellow,.61+Math.cos(a)*.13,Math.sin(a)*.13,.11,.21,.14,.034,a);
    }
    round(p.ochre,.61,0,.13,.17,.17,.034);
  });

  display(1,1,'living-home-kitchen','Bread tools rack',(block,round)=>{
    block(p.wood,0,.22,.071,1.7,.047,.025);
    for(const [y,width] of [[.07,.66],[-.18,.5]]){
      block(p.bread,.37,y,.089,width,.119,.052);
      for(const side of [-1,1])block(p.dark,.37+side*(width/2+.06),y,.087,.14,.047,.038);
    }
    round(p.iron,-.52,-.01,.083,.51,.51,.041);
    round(p.terra,-.52,-.01,.105,.43,.43,.022);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      round(p.dark,-.52+Math.cos(a)*.13,-.01+Math.sin(a)*.13,.12,.078,.078,.021);
    }
    round(p.gold,-.52,-.01,.12,.09,.09,.021);
  });

  display(2,1,'living-home-portrait','Garland winding rack',(block,round)=>{
    block(p.wood,-.53,0,.077,.48,.55,.036);
    [p.paperTeal,p.rose,p.cream].forEach((ribbon,i)=>{
      const x=-.69+i*.16;
      block(ribbon,x,-.045,.103,.092,.38-i*.052,.028,(i-1)*.17);
      round(p.gold,x,.178,.107,.075,.075,.04);
    });
    round(p.wood,.33,.22,.094,.13,.13,.055);
    for(let i=0;i<9;i++){
      const a=.55+i*(Math.PI*2-1.1)/8;
      round(i%3?p.orange:p.yellow,.33+Math.sin(a)*.27,-.028+Math.cos(a)*.19,.112,.155,.128,.047,a);
    }
  });
}
