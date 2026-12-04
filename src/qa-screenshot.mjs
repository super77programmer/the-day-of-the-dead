/** Capture the frame submitted by the same runtime and checkpoint route as the site. */
import {journeyPose, stops} from './world/journey.mjs';

export const ROOM_STOPS=stops.map(stop=>stop.id);

export function resolveRoom(value){
  if(value===null)return 'street';
  if(/^\d+$/.test(value))return ROOM_STOPS[Number(value)];
  if(value==='opera'||ROOM_STOPS.includes(value))return value;
}

function dominantColor(canvas){
  const sample=document.createElement('canvas');
  sample.width=48;sample.height=27;
  const ctx=sample.getContext('2d');
  ctx.drawImage(canvas,0,0,sample.width,sample.height);
  const data=ctx.getImageData(0,0,sample.width,sample.height).data;
  const counts=new Map();
  for(let i=0;i<data.length;i+=4){
    const key=data[i]>>4|(data[i+1]>>4)<<4|(data[i+2]>>4)<<8|(data[i+3]>>4)<<12;
    counts.set(key,(counts.get(key)??0)+1);
  }
  return Math.max(...counts.values())/(data.length/4);
}

export function inspectProductionFrame(room,state,frame,dominance,authoredPose){
  const afterlife=room==='opera';
  if(afterlife?state.realm!=='afterlife'||state.destination!=='concert':state.realm!=='living'||state.chapter!==room)
    return 'The production checkpoint did not mount';
  const factoryId=afterlife?'world-of-the-dead':'living-neighborhood';
  if(frame.factoryId!==factoryId||!frame.rootActive||!frame.realmMeshCount)
    return 'The production factory root did not submit visible geometry';
  if(!frame.lightingReady)
    return 'The production realm lighting is not ready';
  if(authoredPose&&(['position','target'].some(key=>Math.hypot(...frame[key].map((n,i)=>n-authoredPose[key][i]))>.12)))
    return 'The production camera did not reach the authored checkpoint';
  if(!frame.drawCalls||!frame.triangles||!frame.meshCount||dominance>=.86)
    return 'The rendered frame is empty or dominated by one flat surface';
}

export async function captureProductionStop(params,runtime){
  window.__qaReady=false;
  delete window.__qaError;
  const room=resolveRoom(params.get('room'));
  if(!room)throw new Error('Unknown production checkpoint');
  if(![null,'default'].includes(params.get('cam')))throw new Error('Only the default production camera is supported');
  if(!await runtime.open())throw new Error('The production world could not open');
  await runtime.visit(room);
  const stop=stops.find(entry=>entry.id===room);
  for(let attempt=0;attempt<4;attempt++){
    const {canvas,...frame}=await runtime.frame();
    const authoredPose=stop&&canvas.width/canvas.height>=.8?journeyPose(stop.progress):undefined;
    const dominance=dominantColor(canvas);
    const error=inspectProductionFrame(room,runtime.state(),frame,dominance,authoredPose);
    canvas.id='qa-screenshot-canvas';
    window.__qaInfo={room,...frame,cameraPos:frame.position,dominance,error,dataUrl:canvas.toDataURL('image/png')};
    if(error&&attempt<3)continue;
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;z-index:9999;pointer-events:none;background:#121018';
    document.body.append(canvas);
    if(error)window.__qaError=error;
    else window.__qaReady=true;
    return;
  }
}
