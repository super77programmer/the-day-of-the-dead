#!/usr/bin/env node
/**
 * Startup, portal-crossing and first-animation probe.
 *
 * Answers the AI 4 question in issue #30: how long until 3D is usable, how long the
 * skull/portal crossing blocks, and when the first frame of the new realm appears.
 * It drives the real UI (Explore -> Places -> dedicate lantern -> release -> cross)
 * and never repositions the camera, so the numbers describe the visitor's path.
 *
 * Reported times are wall-clock from the browser's own clock. `longTasks` are
 * PerformanceObserver entries: a task over 50 ms blocks input, and the crossing
 * builds a whole realm synchronously, so the longest task is the perceived freeze.
 *
 * Usage:
 *   node tools/startup-portal-probe.mjs --url http://127.0.0.1:4175/ --out artifacts/startup.json
 * Environment:
 *   PERF_CHROMIUM   Chromium executable (default: Playwright's bundled one)
 *   PROBE_WINDOW_MS steady frame window per realm (default 20000)
 *   PROBE_NAME      label for the run (default run)
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?process.argv[i+1]:fallback;};
const url=arg('url','http://127.0.0.1:4175/');
const out=arg('out','artifacts/startup-portal.json');
const windowMs=Number(process.env.PROBE_WINDOW_MS??20000);
const label=process.env.PROBE_NAME??'run';

const percentile=(values,p)=>{if(!values.length)return null;const a=[...values].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.max(0,Math.ceil(p*a.length)-1))];};
const summarise=values=>{const a=values.filter(Number.isFinite);if(!a.length)return null;
 return {n:a.length,p50:percentile(a,.5),p95:percentile(a,.95),p99:percentile(a,.99),max:Math.max(...a),
  mean:a.reduce((x,y)=>x+y,0)/a.length};};

const browser=await chromium.launch({executablePath:process.env.PERF_CHROMIUM||undefined,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const cdp=await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
const errors=[],failed=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));

// Record frames, long tasks and the app's own readiness/realm milestones before app code runs.
await page.addInitScript(()=>{
 const probe={frames:[],longTasks:[],marks:{},t0:performance.now()};
 window.__probe=probe;
 const read=()=>{try{const host=document.querySelector('#world');if(!host)return;
  for(const key of ['readyMs','geometryMs','realm','afterlifeBuilt','realmPrewarm','renderFrames','adaptiveTier','pixelRatio','graphicsBackend','antialias']){
   const value=host.dataset[key];const id=key+'='+value;
   if(value!==undefined&&!(id in probe.marks))probe.marks[id]=performance.now();
  }}catch{}};
 window.__probeRead=read;
 window.__probeWindow=start=>{const f=probe.frames.filter(t=>t>=start);
  return {frames:f.length,intervals:f.slice(1).map((t,i)=>t-f[i]),start,end:performance.now()};};
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())probe.longTasks.push({t:e.startTime,duration:e.duration,name:e.name});})
  .observe({entryTypes:['longtask']});}catch{probe.longTaskObserver='unsupported';}
 const tick=()=>{probe.frames.push(performance.now());requestAnimationFrame(tick);};
 try{requestAnimationFrame(tick);}catch{}
 const attach=()=>{try{new MutationObserver(read).observe(document.documentElement,{subtree:true,attributes:true,
  attributeFilter:['data-ready-ms','data-realm','data-afterlife-built','data-realm-prewarm','data-render-frames','data-adaptive-tier','data-pixel-ratio']});}catch{}read();};
 if(document.documentElement)attach();
 document.addEventListener('DOMContentLoaded',attach);
});

const heap=async()=>{const {metrics}=await cdp.send('Performance.getMetrics');
 const m=Object.fromEntries(metrics.map(x=>[x.name,x.value]));
 return {jsHeapUsedBytes:m.JSHeapUsedSize,jsHeapTotalBytes:m.JSHeapTotalSize,nodes:m.Nodes,documents:m.Documents};};
const now=()=>page.evaluate(()=>performance.now());
const dataset=()=>page.evaluate(()=>{window.__probeRead();return {...document.querySelector('#world').dataset};});
const marks=()=>page.evaluate(()=>({...window.__probe.marks}));
const longTasks=()=>page.evaluate(()=>window.__probe.longTasks.map(x=>({...x})));
const steps=[];
const step=async(name,fn)=>{const started=Date.now();
 try{const value=await fn();steps.push({name,ok:true,wallMs:Date.now()-started});console.log('OK  ',name);return value;}
 catch(error){steps.push({name,ok:false,wallMs:Date.now()-started,error:String(error).slice(0,240)});console.log('FAIL',name,String(error).slice(0,180));return undefined;}};

const navStart=Date.now();
await step('load',()=>page.goto(url,{waitUntil:'domcontentloaded',timeout:120000}));
await step('app reports ready',()=>page.waitForFunction(()=>document.querySelector('#world')?.dataset.readyMs,null,{timeout:240000}));
const loadWallMs=Date.now()-navStart;
const readyDataset=await dataset();
const readyMarks=await marks();
const firstFrame=await page.evaluate(()=>window.__probe.frames[0]??null);
const usable=await page.evaluate(()=>{const p=window.__probe;const ready=p.marks['readyMs='+document.querySelector('#world').dataset.readyMs];
 return {readyMark:ready??null,firstFrameAfterReady:p.frames.find(t=>t>=(ready??0))??null};});
const startupHeap=await heap();

await step('Explore (real click)',async()=>{await page.locator('#skip-intro').click({timeout:30000});await page.waitForTimeout(6000);});
const livingStart=await now();
await page.waitForTimeout(windowMs);
const livingWindow=await page.evaluate(s=>window.__probeWindow(s),livingStart);

// The real portal path: dedicate and release a lantern, then cross.
await step('open dedication',async()=>{await page.locator('#menu-button').click({timeout:30000});
 await page.locator('#menu-other-world').click({timeout:30000});
 await page.locator('#dedication').waitFor({state:'visible',timeout:30000});});
let releaseClick=null;
await step('name and release lantern',async()=>{await page.locator('#dedication').fill('Abuela Rosa');
 releaseClick=await now();
 await page.locator('#memory-form button[type=submit]').click({timeout:30000});await page.waitForTimeout(6000);});
const beforeCrossTasks=await longTasks();
const crossClick=await now();
await step('cross the bridge (portal)',async()=>{
 const finish=page.locator('#finish-journey');
 if(await finish.isVisible().catch(()=>false))await finish.click({timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#world')?.dataset.realm==='afterlife',null,{timeout:300000});});
const crossDone=await now();
const crossMarks=await marks();
const afterCrossTasks=await longTasks();
const crossTasks=afterCrossTasks.filter(t=>t.t>=crossClick&&!beforeCrossTasks.some(b=>b.t===t.t&&b.duration===t.duration));
const releaseTasks=afterCrossTasks.filter(t=>releaseClick!==null&&t.t>=releaseClick);
const firstAfterlifeFrame=await page.evaluate(s=>window.__probe.frames.find(t=>t>=s)??null,crossDone);
const afterlifeDataset=await dataset();
const portalHeap=await heap();

const afterlifeStart=await now();
await page.waitForTimeout(windowMs);
const afterlifeWindow=await page.evaluate(s=>window.__probeWindow(s),afterlifeStart);

// Opera: the seated auditorium and the stage performance.
await step('Places -> opera',async()=>{await page.locator('#menu-button').click({timeout:30000});
 await page.locator('[data-underworld-place="concert"]').click({timeout:30000});await page.waitForTimeout(12000);});
const operaStart=await now();
await page.waitForTimeout(windowMs);
const operaWindow=await page.evaluate(s=>window.__probeWindow(s),operaStart);
const operaDataset=await dataset();
const operaHeap=await heap();

const renderer=await page.evaluate(()=>{const c=document.querySelector('#world canvas[data-engine]'),gl=c?.getContext('webgl2');
 const ext=gl?.getExtension('WEBGL_debug_renderer_info');
 const name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);
 return {renderer:name,vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,
  hardware:!/swiftshader|software|llvmpipe|basic render/i.test(String(name)),samples:gl?.getParameter(gl.SAMPLES),
  canvas:[c?.width,c?.height]};});

const result={label,url,startedAt:new Date().toISOString(),renderer,
 viewport:[1280,720],deviceScaleFactor:1,quality:readyDataset.renderProfile,windowMs,
 environment:{cores:await page.evaluate(()=>navigator.hardwareConcurrency),
  deviceMemory:await page.evaluate(()=>navigator.deviceMemory??null),
  coarsePointer:await page.evaluate(()=>matchMedia('(pointer: coarse)').matches)},
 startup:{loadWallMs,appReadyMs:Number(readyDataset.readyMs),appGeometryMs:Number(readyDataset.geometryMs),
  firstFrameMs:firstFrame,readyMarkMs:usable.readyMark,firstFrameAfterReadyMs:usable.firstFrameAfterReady,
  timeToUsable3dMs:usable.firstFrameAfterReady,heap:startupHeap,
  longTasksBeforeReady:(await longTasks()).filter(t=>t.t<=(readyMarks['readyMs='+readyDataset.readyMs]??Infinity)).length},
 portal:{releaseToRealmMs:releaseClick===null?null:crossDone-releaseClick,clickToRealmMs:crossDone-crossClick,firstFrameAfterRealmMs:firstAfterlifeFrame===null?null:firstAfterlifeFrame-crossDone,
  longTasks:crossTasks,longTaskCount:crossTasks.length,
  longTaskTotalMs:crossTasks.reduce((n,t)=>n+t.duration,0),
  longestTaskMs:crossTasks.reduce((n,t)=>Math.max(n,t.duration),0),
  realmPrewarm:afterlifeDataset.realmPrewarm,afterlifeBuilt:afterlifeDataset.afterlifeBuilt,heap:portalHeap,
  releaseWindow:{longTaskCount:releaseTasks.length,longTaskTotalMs:releaseTasks.reduce((n,t)=>n+t.duration,0),
   longestTaskMs:releaseTasks.reduce((n,t)=>Math.max(n,t.duration),0)}},
 frames:{living:{...summarise(livingWindow.intervals),frames:livingWindow.frames,wallMs:livingWindow.end-livingWindow.start},
  afterlife:{...summarise(afterlifeWindow.intervals),frames:afterlifeWindow.frames,wallMs:afterlifeWindow.end-afterlifeWindow.start},
  opera:{...summarise(operaWindow.intervals),frames:operaWindow.frames,wallMs:operaWindow.end-operaWindow.start}},
 datasets:{ready:readyDataset,afterlife:afterlifeDataset,opera:operaDataset},
 marks:crossMarks,steps,errors,failed};
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(result,null,1));
console.log(JSON.stringify({renderer:renderer.renderer,hardware:renderer.hardware,
 startup:{readyMs:result.startup.appReadyMs,geometryMs:result.startup.appGeometryMs,timeToUsable3dMs:result.startup.timeToUsable3dMs},
 portal:{releaseToRealmMs:result.portal.releaseToRealmMs===null?null:Math.round(result.portal.releaseToRealmMs),clickToRealmMs:Math.round(result.portal.clickToRealmMs),longestTaskMs:Math.round(result.portal.longestTaskMs),
  longTaskTotalMs:Math.round(result.portal.longTaskTotalMs),longTaskCount:result.portal.longTaskCount,prewarm:result.portal.realmPrewarm},
 frames:{living:result.frames.living,afterlife:result.frames.afterlife,opera:result.frames.opera},
 errors},null,1));
await browser.close();
