import type {World} from './world/runtime';

export function saveRecording(blob:Blob,name:string){const url=URL.createObjectURL(blob),link=document.createElement('a');link.style.display='none';link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);}
export function beginRecording(stream:MediaStream,name:string,onStop:(saved:boolean)=>void,onReady?: (blob:Blob,name:string)=>void){
 const mime=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
 let recorder:MediaRecorder;try{recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}catch(error){stream.getTracks().forEach(track=>track.stop());throw error;}const chunks:BlobPart[]=[];let failed=false;
 recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
 recorder.onerror=()=>{failed=true;};
 recorder.onstop=()=>{const type=recorder.mimeType||'video/webm',saved=!failed&&chunks.length>0;try{if(saved){const blob=new Blob(chunks,{type}),fileName=name+(type.includes('mp4')?'.mp4':'.webm');if(onReady)onReady(blob,fileName);else saveRecording(blob,fileName);}}finally{stream.getTracks().forEach(track=>track.stop());onStop(saved);}};
 try{recorder.start(250);}catch(error){stream.getTracks().forEach(track=>track.stop());throw error;}return {stop(){if(recorder.state!=='inactive')recorder.stop();},get active(){return recorder.state!=='inactive';}};
}
/** Records the real rendered course; never substitutes a prepared demonstration. */
export function createCourseRecorder(world:()=>World|undefined,announce:(text:string)=>void,onReady?:(blob:Blob,name:string)=>void){
 let recording:ReturnType<typeof beginRecording>|undefined,timer:number|undefined,start=0;
 const button=()=>document.getElementById('study-record')!;
 function stop(){recording?.stop();}
 return {stop,toggle(){
  if(recording?.active){stop();return;}
  const canvas=document.querySelector<HTMLCanvasElement>('#world canvas'),w=world();
  if(!canvas?.captureStream||typeof MediaRecorder==='undefined'||w?.studyState()?.id!=='math'){announce('Recording is unavailable here. Use your device screen recorder while walking the six-function course.');return;}
  try{
   const stream=canvas.captureStream(30);start=performance.now();
   recording=beginRecording(stream,'my-six-function-course',saved=>{if(timer!==undefined)clearInterval(timer);timer=undefined;recording=undefined;button().textContent='Record course';announce(saved?(onReady?'Your recording is ready to review and download.':'Your actual course recording has downloaded. Review it before sharing its link.'):'No usable video was captured. Use your device screen recorder.');},onReady);
   button().textContent='Stop & save';w.studyRestart();w.studyWalk();announce('Recording the actual course and its displayed equations. Stop & save at any time.');
   timer=window.setInterval(()=>{if(!w.studying||(w.studyState()?.complete&&performance.now()-start>1500))stop();},500);
  }catch{announce('This browser could not record the canvas. Use its screen recorder instead.');}
 }};
}

export async function recordInterviewVoice(video:HTMLVideoElement,name:string,onState:(active:boolean,saved?:boolean)=>void,onReady?:(blob:Blob,name:string)=>void){
 const player=video as HTMLVideoElement&{captureStream?:()=>MediaStream};
 if(!player.captureStream||typeof MediaRecorder==='undefined'||!navigator.mediaDevices?.getUserMedia)throw Error('Use your device screen recorder with microphone audio; this browser cannot combine video and microphone recording.');
 // Permission is requested only after the visitor chooses Record my dialogue.
 const microphone=await navigator.mediaDevices.getUserMedia({audio:true});
 try{
  if(!video.isConnected||(video.closest('dialog')&&!video.closest('dialog')!.open))throw Error('The recording view was closed. Open the interview to record.');
  video.currentTime=0;await video.play();if(!video.isConnected||(video.closest('dialog')&&!video.closest('dialog')!.open))throw Error('The recording view was closed.');const picture=player.captureStream();
  const stream=new MediaStream([...picture.getVideoTracks(),...microphone.getAudioTracks()]);
  const recording=beginRecording(stream,name,saved=>{microphone.getTracks().forEach(track=>track.stop());video.removeEventListener('ended',ended);onState(false,saved);},onReady);
  function ended(){recording.stop();}video.addEventListener('ended',ended);onState(true);return recording;
 }catch(error){microphone.getTracks().forEach(track=>track.stop());throw error;}
}
