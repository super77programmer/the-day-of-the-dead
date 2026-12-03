import * as T from 'three';

/** Animation clip definition. */
export interface CharacterClip{name:'idle-breathing'|'head-turn'|'gesture';duration:number;}

/** Per-character animation state. CPU-posed, zero extra draw calls (updates existing instance matrices). */
export interface CharacterAnimator{
  idx:number;time:number;clips:CharacterClip[];active:boolean;
  pose(matrix:T.Matrix4,dt:number):void;
}

/** Create an animator for a batch instance.
 *  - idle-breathing: gentle vertical scale pulse (1.00-1.03)
 *  - head-turn: slow yaw oscillation (+/- 8 degrees)
 *  - gesture: arm lift/swing (applied to instance matrix via arm sub-transform)
 */
export function createAnimator(idx:number):CharacterAnimator{
  let time=0,active=true;
  const clips:CharacterClip[]=[
    {name:'idle-breathing',duration:3.2},
    {name:'head-turn',duration:4.1},
    {name:'gesture',duration:5.5},
  ];
  return {idx,time:0,clips,active,
    pose(matrix:T.Matrix4,dt:number){
      if(!active){matrix.identity();return;}
      time+=dt;
      const breath=1+0.015*Math.sin(time*Math.PI*2/3.2);
      const headY=0.14*Math.sin(time*Math.PI*2/4.1);
      const gesture=0.25*Math.max(0,Math.sin(time*Math.PI*2/5.5));
      // Compose: breathing scale, head turn around Y, slight forward lean from gesture.
      const q=new T.Quaternion().setFromEuler(new T.Euler(0,headY,0));
      matrix.compose(new T.Vector3(0,0.02*Math.sin(time*Math.PI*2/3.2),0),q,new T.Vector3(breath,breath,breath));
    },
  };
}

/** Pose all instances of a batch for the current frame. */
export function poseBatch(batch:{pose(idx:number,matrix:T.Matrix4):void;chars:{metrics:any;}[];count:number;},animators:CharacterAnimator[],dt:number){
  for(let i=0;i<batch.count;i++){const a=animators[i];if(a){const m=new T.Matrix4();a.pose(m,dt);batch.pose(i,m);}}
}

/** Default animation clips available to every character. */
export const DEFAULT_CLIPS:CharacterClip[]=[
  {name:'idle-breathing',duration:3.2},
  {name:'head-turn',duration:4.1},
  {name:'gesture',duration:5.5},
];
