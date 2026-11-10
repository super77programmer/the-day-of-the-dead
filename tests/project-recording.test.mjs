import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';
const {beginRecording,createCourseRecorder,recordInterviewVoice}=await import(await sourceURL(new URL('../src/project-recording.ts',import.meta.url).pathname));
class Recorder{
 static isTypeSupported(){return true;}
 state='inactive';mimeType='video/webm';
 constructor(stream){this.stream=stream;}
 start(){this.state='recording';}
 stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['real-captured-frames'],{type:this.mimeType})});this.onstop?.();}
}
function setup(){
 const dom=new JSDOM('<div id="world"><canvas></canvas></div><button id="study-record">Record course</button><video></video>');
 globalThis.document=dom.window.document;globalThis.window=dom.window;globalThis.MediaRecorder=Recorder;
 let downloads=[];dom.window.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download);};
 const track={kind:'video',stopped:false,stop(){this.stopped=true;}},stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
 document.querySelector('canvas').captureStream=()=>stream;
 return {dom,track,stream,downloads};
}
test('course recording captures the actual canvas and drives the existing six-function walk',()=>{
 const h=setup();let restarted=0,walked=0,message='';
 const world={studying:true,studyState:()=>({id:'math',complete:false}),studyRestart(){restarted++;},studyWalk(){walked++;}};
 const recorder=createCourseRecorder(()=>world,text=>message=text);recorder.toggle();assert.equal(restarted,1);assert.equal(walked,1);assert.equal(document.getElementById('study-record').textContent,'Stop & save');
 recorder.stop();assert.equal(h.track.stopped,true);assert.deepEqual(h.downloads,['my-six-function-course.webm']);assert.match(message,/actual course recording has downloaded/);h.dom.window.close();
});
test('unsupported recording explains a device-recorder alternative without fabricating a download',()=>{
 const h=setup();document.querySelector('canvas').captureStream=undefined;let message='';const recorder=createCourseRecorder(()=>undefined,text=>message=text);recorder.toggle();assert.match(message,/device screen recorder/);assert.equal(h.downloads.length,0);h.dom.window.close();
});
test('recording constructor failure releases tracks',()=>{
 const h=setup();globalThis.MediaRecorder=class extends Recorder{constructor(){throw Error('Unavailable codec');}};
 assert.throws(()=>beginRecording(h.stream,'test',()=>{}),/Unavailable codec/);assert.equal(h.track.stopped,true);h.dom.window.close();
});
test('recordings can be reviewed before a visitor explicitly downloads them',()=>{
 const h=setup();let result,stopped=false;
 const recorder=beginRecording(h.stream,'my-review',()=>stopped=true,(blob,name)=>result={blob,name});recorder.stop();
 assert.equal(h.downloads.length,0);assert.equal(result.name,'my-review.webm');assert.ok(result.blob.size>0);assert.equal(stopped,true);assert.equal(h.track.stopped,true);h.dom.window.close();
});
test('closing the interview before microphone permission resolves releases the microphone',async()=>{
 const h=setup(),descriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');let stopped=false;
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped=true;}}]})}}});
 const video=document.querySelector('video');video.captureStream=()=>h.stream;video.remove();
 await assert.rejects(recordInterviewVoice(video,'my-voice',()=>{}),/view was closed/);assert.equal(stopped,true);
 if(descriptor)Object.defineProperty(globalThis,'navigator',descriptor);h.dom.window.close();
});
test('a closed dialog releases a pending microphone even while the video stays in the document',async()=>{
 const h=setup(),descriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');let stopped=false;
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped=true;}}]})}}});
 const video=document.querySelector('video'),dialog=document.createElement('dialog');document.body.append(dialog);dialog.append(video);dialog.open=true;video.captureStream=()=>h.stream;
 const pending=recordInterviewVoice(video,'my-voice',()=>{});dialog.open=false;
 await assert.rejects(pending,/view was closed/);assert.equal(video.isConnected,true);assert.equal(stopped,true);
 if(descriptor)Object.defineProperty(globalThis,'navigator',descriptor);h.dom.window.close();
});
