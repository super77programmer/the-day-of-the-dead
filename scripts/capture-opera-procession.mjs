// Plays the lantern procession in the running app and photographs it as the runtime carries the visitor.
//
//   [APP_URL=http://localhost:5173/] CHROMIUM_PATH=/path/to/chromium node scripts/capture-opera-procession.mjs <out-dir>
//
// Unlike capture-spirit-street-facades.mjs this never places the camera: it presses the app's own
// "replay" and "follow" actions (world.replayEscort / world.followEscort) with Motion on, and records
// where the runtime put the recipient and the camera at each frame. It is still an automated, carried
// walk, not a person steering, and a software renderer's frame rate is not representative.
import fs from 'node:fs';
import {chromium} from 'playwright-core';
const out=(process.argv[2]||'procession-shots').replace(/\/?$/,'/'),origin=process.env.APP_URL||'http://localhost:5173/';
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const errors=[],frames=[];
try{
 // The landing page is entered with reduced motion (its intro otherwise hides the entry button); Motion
 // is then switched on in the world itself, which is what the escort clock and the curtain obey.
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'?qa',{waitUntil:'domcontentloaded'});
 await p.locator('#return-world').click();
 await p.locator('#loading').waitFor({state:'hidden',timeout:180000});
 await p.locator('#skip-intro').click({timeout:180000});
 await p.waitForFunction(()=>!!window.__world,null,{timeout:180000});
 const renderer=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info');return g?String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)):'no WebGL2';});
 await p.evaluate(()=>window.__world.exploreUnderworld(true,'terrace'));
 await p.waitForFunction(()=>document.querySelector('#world')?.dataset.afterlifeBuilt==='true',null,{timeout:180000});
 await p.addStyleTag({content:'body *{visibility:hidden!important}#world,#world canvas{visibility:visible!important}'});
 const sample=()=>p.evaluate(()=>{const w=window.__world,s=w.escortStatus(),c=w.qa.renderer&&w.qa.afterlifeScene?null:null,d=document.querySelector('#world').dataset;return {progress:+s.progress.toFixed(4),stage:s.stage,arrived:s.arrived,recipient:s.position.map(v=>+v.toFixed(2)),following:w.followingEscort,drawCalls:Number(d.drawCalls),triangles:Number(d.triangles)};});
 const started=Date.now();
 await p.evaluate(()=>{window.__world.setMotion(true);window.__world.replayEscort();window.__world.followEscort();});
 let shot=0,last=-1;
 for(;;){
  const state=await sample();
  if(state.progress-last>=.07||state.arrived){
   const name=`walk-${String(shot++).padStart(2,'0')}-${Math.round(state.progress*100)}pc.png`;
   // A software-rendered screenshot takes tens of seconds, so the walk is paused while each is taken;
   // the escort clock excludes paused time, so nothing is skipped.
   await p.evaluate(()=>window.__world.setPaused(true));await p.screenshot({path:out+name,timeout:300000});await p.evaluate(()=>window.__world.setPaused(false));
   frames.push({file:name,seconds:+((Date.now()-started)/1000).toFixed(1),...state});console.log(JSON.stringify(frames[frames.length-1]));last=state.progress;
  }
  if(state.arrived)break;
  if(Date.now()-started>600000)throw new Error('the escort did not arrive within ten minutes');
  await p.waitForTimeout(400);
 }
 // Seated: the curtain is cued to open a few seconds after arrival.
 for(const [label,wait] of [['curtain-opening',2500],['curtain-open',9000],['performance',20000]]){
  await p.waitForTimeout(wait);await p.screenshot({path:out+label+'.png',timeout:300000});
  frames.push({file:label+'.png',seconds:+((Date.now()-started)/1000).toFixed(1),...await sample()});console.log(JSON.stringify(frames[frames.length-1]));
 }
 fs.writeFileSync(out+'results.json',JSON.stringify({origin,viewport:[width,height],webglRenderer:renderer,method:'runtime escort playback (replayEscort + followEscort), Motion on; camera never placed by the script',frames,pageErrors:errors},null,2));
 if(errors.length)console.log('page errors',errors);
}finally{await browser.close();}
