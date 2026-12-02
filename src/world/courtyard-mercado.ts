import * as T from 'three';
import {GOOD} from './market-goods';
import {InstancedProps,propPiece,propTemplate} from './prop-instancing';

const BOX=new T.BoxGeometry(1,1,1);
const FRAME='catrina mercado stall frame';
const PAPEL='catrina mercado papel picado flag';
const WIDTH=3.08;
const AWNING_DEPTH=1.48;
const HINGE_Y=2.63;
const HINGE_Z=-.42;
const MAX_DISTANCE=52;

const stallSpecs=[
  {name:'Pan de Muerto',x:6.05,z:-3.55,phase:0},
  {name:'Calaveritas',x:6.05,z:0,phase:1.1},
  {name:'Ofrendas',x:6.05,z:3.55,phase:2.2},
] as const;

function frameParts(){
  const parts:T.BufferGeometry[]=[];
  const add=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
    parts.push(propPiece(BOX,color,x,y,z,sx,sy,sz));
  };

  // A sturdy timber counter with a warm inset top and a thin brass-coloured edge.
  add('#62402e',0,.895,.10,2.88,.12,1.24);
  add('#a87543',0,.969,.10,2.82,.028,1.18);
  add('#d8aa5d',0,.895,.733,2.72,.035,.026);
  add('#75482f',0,.685,.646,2.56,.30,.08);
  for(const x of [-1.27,1.27])for(const z of [-.39,.58]){
    add('#75482f',x,.435,z,.105,.85,.105);
    add('#ad7946',x,.075,z,.16,.12,.16);
  }

  // Two open-backed display shelves leave the low-poly merchandise clearly visible.
  for(const [y,front] of [[1.245,-.19],[1.605,-.19]] as const){
    add('#805033',0,y,-.365,2.55,.075,.34);
    add('#c18a50',0,y+.043,front,2.54,.018,.022);
  }
  add('#b07b45',0,1.91,-.48,2.56,.035,.055);

  // Uprights and crossbeams make a light, open stall frame rather than a solid wall.
  for(const x of [-1.34,1.34]){
    add('#70452f',x,1.80,-.42,.115,1.65,.115);
    add('#a87948',x,2.36,1.06,.085,.19,.10);
  }
  add('#8a5936',0,HINGE_Y,HINGE_Z,3.10,.13,.15);
  add('#d9ab5b',0,2.55,HINGE_Z,3.04,.035,.16);
  add('#7b4b30',0,2.34,1.06,3.02,.13,.16);
  add('#d9ab5b',0,2.265,1.06,2.98,.035,.17);
  return parts;
}

function definePapelTemplate(){
  propTemplate(PAPEL,()=>{
    const flag=new T.Shape();
    flag.moveTo(-.22,0);flag.lineTo(.22,0);flag.lineTo(.22,-.29);
    flag.lineTo(.16,-.37);flag.lineTo(.10,-.29);flag.lineTo(.04,-.37);
    flag.lineTo(-.02,-.29);flag.lineTo(-.08,-.37);flag.lineTo(-.14,-.29);
    flag.lineTo(-.22,-.29);flag.closePath();

    // Traditional cutwork reads as open negative space instead of painted-on dots.
    for(const x of [-.085,.085]){
      const eye=new T.Path();eye.absellipse(x,-.12,.027,.035,0,Math.PI*2,false);flag.holes.push(eye);
    }
    const flower=new T.Path();
    for(let i=0;i<10;i++){
      const angle=-Math.PI/2+i*Math.PI/5,radius=i%2?.025:.052;
      const x=Math.cos(angle)*radius,y=-.235+Math.sin(angle)*radius;
      if(i===0)flower.moveTo(x,y);else flower.lineTo(x,y);
    }
    flower.closePath();flag.holes.push(flower);

    const source=new T.ShapeGeometry(flag,3);
    const geometry=propPiece(source,'#ffffff',0,0,0);
    source.dispose();
    return [geometry];
  });
}

function stripedAwningGeometry(){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const stripeColors=['#e83c78','#f6e8cf','#36a89a','#f3a13c','#7c4389','#f6e8cf','#e83c78','#36a89a'];
  const stripeCount=stripeColors.length,stripeWidth=WIDTH/stripeCount;
  const palette=stripeColors.map(color=>new T.Color(color));
  const vertex=(x:number,y:number,z:number,color:T.Color)=>{
    const index=positions.length/3;
    positions.push(x,y,z);colors.push(color.r,color.g,color.b);
    return index;
  };

  for(let stripe=0;stripe<stripeCount;stripe++){
    const x0=-WIDTH/2+stripe*stripeWidth,x1=x0+stripeWidth,color=palette[stripe];
    const backLeft=vertex(x0,0,0,color),frontLeft=vertex(x0,-.22,AWNING_DEPTH,color);
    const frontRight=vertex(x1,-.22,AWNING_DEPTH,color),backRight=vertex(x1,0,0,color);
    indices.push(backLeft,frontLeft,frontRight,backLeft,frontRight,backRight);

    // A short scalloped valance is part of the same striped, low-poly cloth mesh.
    const topLeft=vertex(x0,-.22,AWNING_DEPTH,color),topRight=vertex(x1,-.22,AWNING_DEPTH,color);
    const bottomRight=vertex(x1,-.34,AWNING_DEPTH,color),bottomPoint=vertex((x0+x1)/2,-.43,AWNING_DEPTH,color);
    const bottomLeft=vertex(x0,-.34,AWNING_DEPTH,color);
    indices.push(topLeft,topRight,bottomRight,topLeft,bottomRight,bottomPoint,topLeft,bottomPoint,bottomLeft);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  geometry.name='Low-poly striped awning cloth with scalloped valance';
  return geometry;
}

export type CourtyardMercadoBudget={drawCalls:number;instances:number;staticDrawCalls:number;staticInstances:number};
export type CourtyardMercadoRuntime={
  root:T.Group;
  awnings:T.InstancedMesh;
  budget:CourtyardMercadoBudget;
  update:(time:number,motion:boolean,camera?:T.Vector3,frustum?:T.Frustum)=>void;
};

/** A compact props-only market row along the east edge of the Catrina courtyard. */
export function buildCourtyardMercado(parent:T.Group,dynamicParent?:T.Group):CourtyardMercadoRuntime{
  const root=new T.Group();root.name='Catrina courtyard Mercado prop row';
  root.userData.propsOnly=true;
  if(dynamicParent){
    parent.updateWorldMatrix(true,false);dynamicParent.updateWorldMatrix(true,false);
    const relative=new T.Matrix4().copy(dynamicParent.matrixWorld).invert().multiply(parent.matrixWorld);
    root.matrix.copy(relative);root.matrixAutoUpdate=false;
    dynamicParent.add(root);
  }else parent.add(root);
  root.updateMatrixWorld(true);
  propTemplate(FRAME,frameParts);
  definePapelTemplate();

  const stalls=stallSpecs.map(spec=>{
    const group=new T.Group();
    group.name=`Catrina Mercado ${spec.name} stall`;
    group.position.set(spec.x,0,spec.z);group.rotation.y=-Math.PI/2;group.updateMatrix();
    group.userData.marketStall=spec.name;
    root.add(group);
    return {...spec,group};
  });

  const props=new InstancedProps(root);
  stalls.forEach((stall,index)=>{
    props.addOn(stall.group,FRAME,{x:0,y:0,z:0});
    for(let flag=0;flag<5;flag++){
      props.addOn(stall.group,PAPEL,{
        x:-1.12+flag*.56,y:2.30,z:1.09,s:.91,
      });
    }
    const counter=.969,lowerShelf=1.283,upperShelf=1.643,shelfZ=-.365;
    if(index===0){
      props.addOn(stall.group,GOOD.breadPyramid,{x:-.66,y:counter,z:.11,s:1.08});
      props.addOn(stall.group,GOOD.breadPyramid,{x:.60,y:counter,z:.11,s:1.00});
      props.addOn(stall.group,GOOD.breadTray,{x:0,y:lowerShelf,z:shelfZ,s:.94});
      props.addOn(stall.group,GOOD.marigoldBunch,{x:1.04,y:counter,z:.16,s:.92});
    }else if(index===1){
      props.addOn(stall.group,GOOD.skullRiser,{x:-.64,y:lowerShelf,z:shelfZ,s:.91});
      props.addOn(stall.group,GOOD.skullRiser,{x:.64,y:lowerShelf,z:shelfZ,s:.91});
      props.addOn(stall.group,GOOD.skullRiser,{x:0,y:upperShelf,z:shelfZ,s:.98});
      props.addOn(stall.group,GOOD.skullCluster,{x:-.68,y:counter,z:.12,s:.96});
      props.addOn(stall.group,GOOD.skullCluster,{x:.68,y:counter,z:.12,s:.96});
      props.addOn(stall.group,GOOD.candleCluster,{x:-1.03,y:counter,z:.16,s:.88});
      props.addOn(stall.group,GOOD.marigoldBunch,{x:1.02,y:counter,z:.16,s:.92});
    }else{
      props.addOn(stall.group,GOOD.breadPyramid,{x:0,y:counter,z:.12,s:1.08});
      props.addOn(stall.group,GOOD.breadTray,{x:-.66,y:upperShelf,z:shelfZ,s:.88});
      props.addOn(stall.group,GOOD.skullRiser,{x:.66,y:lowerShelf,z:shelfZ,s:.91});
      props.addOn(stall.group,GOOD.skullRiser,{x:.66,y:upperShelf,z:shelfZ,s:.91});
      props.addOn(stall.group,GOOD.candleCluster,{x:1.02,y:counter,z:.16,s:.88});
      props.addOn(stall.group,GOOD.marigoldBunch,{x:-1.03,y:counter,z:.16,s:.92});
    }
  });

  const staticInstances=props.instanceCount,staticDrawCalls=props.templateCount;
  props.flush();

  const awningGeometry=stripedAwningGeometry();
  const awningMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:T.DoubleSide});
  awningMaterial.name='Catrina Mercado striped awning cloth';
  const awnings=new T.InstancedMesh(awningGeometry,awningMaterial,stalls.length);
  awnings.name='Catrina Mercado gently swaying striped awnings';
  awnings.instanceMatrix.setUsage(T.DynamicDrawUsage);
  awnings.castShadow=false;awnings.receiveShadow=false;awnings.frustumCulled=true;
  awnings.userData.motion='gentle awning sway';
  root.add(awnings);

  const hinge=new T.Matrix4().makeTranslation(0,HINGE_Y,HINGE_Z);
  const swayMatrix=new T.Matrix4(),instanceMatrix=new T.Matrix4();
  const swayEuler=new T.Euler(0,0,0,'XYZ'),swayQuaternion=new T.Quaternion();
  const poseAwnings=(time:number)=>{
    stalls.forEach((stall,index)=>{
      const breeze=Math.sin(time*.82+stall.phase),ripple=Math.sin(time*1.07+stall.phase*.8);
      swayEuler.set(breeze*.018,0,ripple*.011);
      swayQuaternion.setFromEuler(swayEuler);
      swayMatrix.makeRotationFromQuaternion(swayQuaternion);
      instanceMatrix.copy(stall.group.matrix).multiply(hinge).multiply(swayMatrix);
      awnings.setMatrixAt(index,instanceMatrix);
    });
    awnings.instanceMatrix.needsUpdate=true;
  };
  poseAwnings(0);
  awnings.computeBoundingSphere();
  if(awnings.boundingSphere)awnings.boundingSphere.radius+=.12;

  const localCenter=new T.Vector3(6.05,1.35,0);
  parent.updateWorldMatrix(true,false);
  const center=parent.localToWorld(localCenter.clone());
  const bounds=new T.Sphere(center,8.7);
  const budget={drawCalls:staticDrawCalls+1,instances:staticInstances+awnings.count,staticDrawCalls,staticInstances};
  root.userData.drawBudget=budget;

  return {
    root,awnings,budget,
    update(time:number,motion:boolean,camera?:T.Vector3,frustum?:T.Frustum){
      const visible=(!camera||camera.distanceToSquared(center)<=MAX_DISTANCE*MAX_DISTANCE)&&(!frustum||frustum.intersectsSphere(bounds));
      root.visible=visible;
      if(!visible||!motion||!Number.isFinite(time))return;
      poseAwnings(time);
    },
  };
}
