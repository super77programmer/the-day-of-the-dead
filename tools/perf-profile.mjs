#!/usr/bin/env node
/**
 * Browser performance probe for the integrated app.
 *
 * Measures startup readiness, per-frame interval/CPU, WebGL submissions, shader
 * compiles, JS heap and per-process CPU/PSS at fixed, named viewpoints. It never
 * edits application source: camera poses are driven through a debugger-derived
 * accessor, and the quality control is driven exactly as a visitor would.
 *
 * IMPORTANT: results describe the renderer the browser actually used. Always
 * report `renderer.renderer` / `renderer.hardware` from the JSON. A SwiftShader
 * run is a software CPU rasteriser and is NOT a hardware GPU or a physical phone.
 *
 * Usage:
 *   node tools/perf-profile.mjs --url http://127.0.0.1:4175/ --out artifacts/perf-run
 *
 * Environment:
 *   PERF_CHROMIUM   path to a Chromium executable (default: Playwright's bundled one)
 *   PERF_SCENES     comma list of viewpoint ids (default: all)
 *   PERF_QUALITY    auto | balanced | high | low   (default: low)
 *   PERF_SAMPLE_MS  steady sampling window in ms   (default: 20000)
 *   PERF_MIN_FRAMES minimum rendered frames to wait for (default: 8)
 *   PERF_MAX_EXTRA_MS extra wait beyond the window (default: 45000)
 *   PERF_WARMUP_MS  settle time after arriving     (default: 8000)
 *   PERF_LABEL      label recorded in each result  (default: run)
 *   PERF_NO_MSAA    '1' to force context antialias off (DIAGNOSTIC ABLATION ONLY)
 *   PERF_SHADOWS    off | basic | pcf | soft  shadow filter override (DIAGNOSTIC ABLATION ONLY)
 *   PERF_EXTRA_LIGHTS integer: add N non-shadow point lights near the camera to price them
 *                   (DIAGNOSTIC ONLY - brightens the scene; never a shipping setting)
 *   PERF_WIDTH / PERF_HEIGHT  viewport (default 1280x720)
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {afterlifeFlightPose,afterlifeFlightDuration} from '../src/world/afterlife-flight.mjs';
import {concertPosition,concertLook} from '../src/world/afterlife-concert.mjs';
import {nightPlaces} from '../src/world/night-locations.mjs';

const nightPlace=id=>{const place=nightPlaces.find(p=>p.id===id);if(!place)throw new Error(`Unknown night place ${id}`);return place;};

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?process.argv[i+1]:fallback;};
const env=(name,fallback)=>process.env[name]??fallback;
const num=(name,fallback)=>Number(env(name,fallback));

const URL_=arg('url',env('PERF_URL','http://127.0.0.1:4175/'));
const OUT=arg('out',env('PERF_OUT','artifacts/perf-profile'));
const LABEL=env('PERF_LABEL','run');
const SETTINGS=Object.freeze({
  url:URL_,
  viewport:{width:num('PERF_WIDTH',1280),height:num('PERF_HEIGHT',720)},
  deviceScaleFactor:1,hasTouch:false,isMobile:false,
  reducedMotion:'no-preference',locale:'en-US',timezoneId:'UTC',
  quality:env('PERF_QUALITY','low'),
  warmupMs:num('PERF_WARMUP_MS',8000),
  sampleMs:num('PERF_SAMPLE_MS',20000),
  minFrames:num('PERF_MIN_FRAMES',8),
  maxExtraMs:num('PERF_MAX_EXTRA_MS',45000),
  noMsaa:env('PERF_NO_MSAA','0')==='1',
  shadows:env('PERF_SHADOWS',''),
  extraLights:Number(env('PERF_EXTRA_LIGHTS','0')),
});

/** Fixed viewpoints. Living poses use the shared town metre grid; Afterlife
 * poses come from the app's own place definitions so they stay walkable. */
export const POSES={
  'living-market':{position:[37.8,1.75,-43.2],look:[37.8,2,-38],fov:59,progress:.925,realm:'living'},
  'living-house':{position:[-10.5,1.75,-13.8],look:[-10.5,1.35,-10.5],fov:58,progress:.54,realm:'living'},
  'afterlife-city':{position:[86,83.75,-117],look:[86,85,-138],fov:62,progress:1,realm:'afterlife',place:'spirit-street'},
  // The remembrance store interior, reached through the app's own night-place table.
  'living-store':{position:nightPlace('memorial-market').position,look:nightPlace('memorial-market').look,fov:60,progress:.925,realm:'living',night:'memorial-market'},
  'living-musicians-home':{position:nightPlace('music-home').position,look:nightPlace('music-home').look,fov:60,progress:.54,realm:'living',night:'music-home'},
  // Seated in the opera stalls beside the reserved companion seat: the audience view of the stage.
  'opera-audience':{position:concertPosition,look:concertLook,fov:62,progress:1,realm:'afterlife',place:'concert'},
  // Close to the stage apron, where performers must stay readable: worst-case character fill.
  'opera-stage':{position:[58,83.4,-128.6],look:[58,83.9,-133.6],fov:62,progress:1,realm:'afterlife',place:'concert'},
  'afterlife-flight':{position:[58,93,-97],look:[58,83,-104],fov:62,progress:1,realm:'afterlife',place:'concert',flight:true},
};
const requested=env('PERF_SCENES',Object.keys(POSES).join(',')).split(',').map(s=>s.trim()).filter(Boolean);
for(const id of requested)if(!POSES[id])throw new Error(`Unknown viewpoint "${id}". Known: ${Object.keys(POSES).join(', ')}`);

const flightSamples=Array.from({length:afterlifeFlightDuration*10+1},(_,i)=>afterlifeFlightPose(i/10));

export function stats(values){
  const a=values.filter(Number.isFinite).sort((x,y)=>x-y);
  if(!a.length)return null;
  const q=p=>a[Math.min(a.length-1,Math.max(0,Math.ceil(p*a.length)-1))];
  return {n:a.length,min:a[0],mean:a.reduce((x,y)=>x+y,0)/a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a[a.length-1]};
}

async function launch(){
  const executablePath=env('PERF_CHROMIUM','')||undefined;
  return chromium.launch({executablePath,headless:true,args:[
    '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader',
    '--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
  ]});
}

/** Count real WebGL submissions and rendered RAF callbacks from inside the page. */
async function instrument(page){
  await page.addInitScript(()=>{
    window.__profileFrames=[];window.__profileLongTasks=[];
    window.__profileGL={draws:0,triangles:0,compiles:0,uploads:0};
    const gl=window.__profileGL;
    for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
      if(!proto)continue;
      for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
        const original=proto[name];if(!original)continue;
        proto[name]=function(...args){
          gl.draws++;
          const mode=args[0],count=name.includes('Elements')?args[1]:args[2];
          const instances=name.includes('Instanced')?args[args.length-1]:1;
          gl.triangles+=mode===4?Math.floor(count/3)*instances:(mode===5||mode===6)?Math.max(0,count-2)*instances:0;
          return original.apply(this,args);
        };
      }
      for(const [name,key] of [['compileShader','compiles'],['linkProgram','compiles'],['texImage2D','uploads'],['texImage3D','uploads'],['compressedTexImage2D','uploads']]){
        const original=proto[name];if(!original)continue;
        proto[name]=function(...args){gl[key]++;return original.apply(this,args);};
      }
    }
    const raf=window.requestAnimationFrame.bind(window);
    let previous=0,lastDriven=-1;
    window.requestAnimationFrame=callback=>raf(timestamp=>{
      if(window.__profileDriver&&timestamp!==lastDriven){lastDriven=timestamp;try{window.__profileDriver(performance.now())}catch{}}
      const start=performance.now(),before={...gl};let called=false;
      try{callback(timestamp);called=true;}finally{
        const end=performance.now(),draws=gl.draws-before.draws;
        if(called&&draws>0){
          window.__profileFrames.push({t:start,interval:previous?start-previous:null,cpu:end-start,draws,
            triangles:gl.triangles-before.triangles,compiles:gl.compiles-before.compiles,uploads:gl.uploads-before.uploads});
          previous=start;
          if(window.__profileFrames.length>4000)window.__profileFrames.shift();
        }
      }
    });
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__profileLongTasks.push({t:e.startTime,duration:e.duration});})
      .observe({type:'longtask',buffered:true});}catch{}
  });
}

/**
 * The production bundle keeps the renderer/camera in a closure. Reach them once
 * through a breakpoint on the public setQuality method, then install a small
 * accessor. This avoids adding any debug surface to shipped application code.
 */
async function attachRendererCapture(page,cdp){
  let resolveCapture,rejectCapture;
  const captured=new Promise((resolve,reject)=>{resolveCapture=resolve;rejectCapture=reject;});
  const timer=setTimeout(()=>rejectCapture(new Error('Renderer capture timed out')),180000);
  let handling=false;
  cdp.on('Debugger.scriptParsed',async event=>{
    if(!/\/assets\/runtime-[^/]+\.js$/.test(event.url))return;
    try{
      const {scriptSource}=await cdp.send('Debugger.getScriptSource',{scriptId:event.scriptId});
      const index=scriptSource.indexOf('setQuality(');if(index<0)return;
      const line=scriptSource.slice(0,index).split('\n').length-1;
      const column=index-scriptSource.lastIndexOf('\n',index-1)-1;
      await cdp.send('Debugger.setBreakpoint',{location:{scriptId:event.scriptId,lineNumber:line,columnNumber:column}});
    }catch{}
  });
  cdp.on('Debugger.paused',async event=>{
    if(handling)return;handling=true;
    try{
      const frame=event.callFrames[0],names=new Set();
      for(const scope of frame.scopeChain){
        if(!['local','closure'].includes(scope.type))continue;
        const props=await cdp.send('Runtime.getProperties',{objectId:scope.object.objectId,ownProperties:false});
        for(const p of props.result){
          if(/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(p.name)&&!['this','arguments','eval','let','const','var'].includes(p.name))names.add(p.name);
        }
      }
      const entries=[...names].map(n=>`[${JSON.stringify(n)},(()=>{try{return ${n}}catch{return undefined}})()]`).join(',');
      const discover=`(()=>{const e=[${entries}];
const r=e.find(([n,v])=>v&&v.domElement&&v.domElement.tagName==='CANVAS'&&v.info&&v.info.memory&&typeof v.render==='function');
const s=e.filter(([n,v])=>v&&v.isScene);
const p=e.find(([n,v])=>v&&typeof v.ratio==='number'&&typeof v.shadows==='boolean'&&typeof v.fps==='number');
const b=e.find(([n,v])=>v&&typeof v.tier==='number'&&typeof v.sample==='function'&&typeof v.reset==='function');
return {renderer:r?.[0]||null,scenes:s.map(x=>x[0]),profile:p?.[0]||null,budget:b?.[0]||null};})()`;
      const result=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression:discover,returnByValue:true});
      if(result.exceptionDetails)throw new Error(JSON.stringify(result.exceptionDetails));
      const vars=result.result.value;
      const {scriptSource}=await cdp.send('Debugger.getScriptSource',{scriptId:frame.location.scriptId});
      const match=scriptSource.match(/getWorldDirection\(([$\w]+)\)[;,]([$\w]+)=Math\.atan2\(-\1\.x,-\1\.z\),([$\w]+)=Math\.asin\(\1\.y\)/);
      // `profile` is a nicety for the snapshot; the authoritative quality/ratio/tier values
      // are also published on #world. Do not fail capture when minification hides it.
      if(!vars.renderer||!match)throw new Error(`Missing closure bindings: ${JSON.stringify(vars)} pose=${!!match}`);
      const accessor=`const scenes=[${vars.scenes.join(',')}];
const active=()=>{const realm=document.querySelector('#world').dataset.realm;
return realm==='afterlife'?(scenes.find(s=>s.name==='World of the Dead realm')||scenes[0])
:(scenes.find(s=>s.children.some(c=>c.name==='Living World realm'))||scenes.find(s=>s.name!=='World of the Dead realm')||scenes[0]);};
window.__profileWorld=this;
window.__profileSnapshot=()=>({renderer:{memory:{...${vars.renderer}.info.memory},render:{...${vars.renderer}.info.render},programs:${vars.renderer}.info.programs?.length||0},
profile:{...(${vars.profile||'null'}||{})},tier:${vars.budget?`${vars.budget}.tier`:'null'},
camera:{position:this.camera.position.toArray(),quaternion:this.camera.quaternion.toArray(),fov:this.camera.fov,far:this.camera.far},
canvas:[${vars.renderer}.domElement.width,${vars.renderer}.domElement.height],
host:{...document.querySelector('#world').dataset},scenes:scenes.map(s=>({name:s.name,visible:s.visible,children:s.children.length}))});
window.__profileSetPose=(position,look,fov)=>{this.camera.position.fromArray(position);this.camera.lookAt(look[0],look[1],look[2]);
const dx=look[0]-position[0],dy=look[1]-position[1],dz=look[2]-position[2];
${match[2]}=Math.atan2(-dx,-dz);${match[3]}=Math.asin(dy/Math.hypot(dx,dy,dz));
this.camera.fov=fov;this.camera.updateProjectionMatrix();this.setMotion(true);};
window.__profileRenderImage=()=>{${vars.renderer}.render(active(),this.camera);return document.querySelector('#world canvas').toDataURL('image/png');};
window.__profileLights=()=>{const scene=active(),counts={};let shadowLights=0;
scene.traverseVisible(o=>{if(!o.isLight)return;counts[o.type]=(counts[o.type]||0)+1;if(o.castShadow)shadowLights++;});
return {counts,shadowLights,shadowMapEnabled:${vars.renderer}.shadowMap.enabled,shadowMapType:${vars.renderer}.shadowMap.type,shadowAutoUpdate:${vars.renderer}.shadowMap.autoUpdate};};
window.__profileInventory=()=>{const scene=active(),rows=new Map();scene.updateMatrixWorld(true);
scene.traverseVisible(o=>{if(!(o.isMesh||o.isPoints||o.isLine))return;
let root=o;while(root.parent&&root.parent!==scene)root=root.parent;const key=root.name||root.type;
const r=rows.get(key)||{name:key,meshes:0,triangles:0,points:0,instanced:0,transparent:0,shadowCasters:0};
const g=o.geometry,n=g?.index?g.index.count:g?.attributes?.position?.count||0,instances=o.isInstancedMesh?o.count:1;
r.meshes++;if(o.isMesh)r.triangles+=Math.floor(n/3)*instances;else if(o.isPoints)r.points+=n*instances;
if(o.isInstancedMesh)r.instanced++;const mats=Array.isArray(o.material)?o.material:[o.material];
if(mats.some(m=>m?.transparent))r.transparent++;if(o.castShadow)r.shadowCasters++;rows.set(key,r);});
return {scene:scene.name,rows:[...rows.values()].sort((a,b)=>b.triangles-a.triangles)};};
window.__profileReset=()=>{window.__profileFrames.length=0;window.__profileLongTasks.length=0;};
window.__profileAddLights=count=>{
if(!count)return {added:0};
const scenes=[${vars.scenes.join(',')}];let template;
for(const s of scenes){s.traverse(o=>{if(!template&&o.isPointLight)template=o;});}
if(!template)return {added:0,error:'no PointLight template in any realm'};
const scene=active(),camera=this.camera,added=[];
for(let i=0;i<count;i++){
 const light=template.clone();light.castShadow=false;light.intensity=12;light.distance=14;light.decay=2;
 const angle=i/Math.max(1,count)*Math.PI*2;
 light.position.set(camera.position.x+Math.cos(angle)*3,camera.position.y+1.2,camera.position.z+Math.sin(angle)*3);
 light.name='perf-probe-light-'+i;scene.add(light);added.push(light);
}
window.__profileProbeLights=added;return {added:added.length};};
window.__profileShadowState=()=>({enabled:${vars.renderer}.shadowMap.enabled,type:${vars.renderer}.shadowMap.type});
window.__profileShadows=mode=>{const r=${vars.renderer};const T=r.shadowMap;
if(mode==='off'){T.enabled=false;return {enabled:T.enabled,type:T.type};}
const types={basic:0,pcf:1,soft:2};if(mode in types){T.enabled=true;T.type=types[mode];}
r.shadowMap.needsUpdate=true;const sc=[${vars.scenes.join(',')}];
for(const s of sc)s.traverse(o=>{if(o.isMesh&&o.material){const m=Array.isArray(o.material)?o.material:[o.material];for(const x of m)x.needsUpdate=true;}});
return {enabled:T.enabled,type:T.type};};
'captured'`;
      const installed=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression:accessor,returnByValue:true});
      if(installed.exceptionDetails)throw new Error(JSON.stringify(installed.exceptionDetails));
      const check=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression:'typeof window.__profileWorld',returnByValue:true});
      if(check.result.value!=='object')throw new Error('Profile accessor did not persist');
      await cdp.send('Debugger.resume');await cdp.send('Debugger.disable');
      clearTimeout(timer);resolveCapture(vars);
    }catch(error){
      clearTimeout(timer);try{await cdp.send('Debugger.resume')}catch{}
      rejectCapture(error);
    }
  });
  await cdp.send('Debugger.enable');
  return {async capture(quality){
    await page.$eval('#dock-quality',(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},quality);
    return captured;
  }};
}

async function memory(cdp,collectGarbage=false){
  if(collectGarbage)await cdp.send('HeapProfiler.collectGarbage');
  const {metrics}=await cdp.send('Performance.getMetrics');
  const m=Object.fromEntries(metrics.map(x=>[x.name,x.value]));
  const dom=await cdp.send('Memory.getDOMCounters');
  return {jsHeapUsedBytes:m.JSHeapUsedSize,jsHeapTotalBytes:m.JSHeapTotalSize,nodes:m.Nodes,documents:m.Documents,
    layoutObjects:m.LayoutObjects,dom,taskDuration:m.TaskDuration,scriptDuration:m.ScriptDuration};
}

/** Linux-only per-process CPU/RSS/PSS, so GPU-process work is not mistaken for JS. */
export function processTree(rootPid){
  if(process.platform!=='linux')return [];
  const all=[];
  for(const name of fs.readdirSync('/proc')){
    if(!/^\d+$/.test(name))continue;
    try{
      const stat=fs.readFileSync(`/proc/${name}/stat`,'utf8'),close=stat.lastIndexOf(')');
      const fields=stat.slice(close+2).trim().split(/\s+/);
      const cmd=fs.readFileSync(`/proc/${name}/cmdline`,'utf8').replaceAll('\0',' ');
      const status=fs.readFileSync(`/proc/${name}/status`,'utf8');
      let pssKb=null;
      try{pssKb=Number(fs.readFileSync(`/proc/${name}/smaps_rollup`,'utf8').match(/^Pss:\s+(\d+)/m)?.[1]||0)}catch{}
      all.push({pid:Number(name),ppid:Number(fields[1]),ticks:Number(fields[11])+Number(fields[12]),
        rssKb:Number(status.match(/VmRSS:\s+(\d+)/)?.[1]||0),pssKb,cmd});
    }catch{}
  }
  const wanted=new Set([rootPid]);let changed=true;
  while(changed){changed=false;for(const p of all)if(wanted.has(p.ppid)&&!wanted.has(p.pid)){wanted.add(p.pid);changed=true;}}
  return all.filter(p=>wanted.has(p.pid)).map(p=>({...p,type:p.pid===rootPid?'browser':p.cmd.match(/--type=([\w-]+)/)?.[1]||'other'}));
}
export function processDelta(before,after,wallMs){
  const b=new Map(before.map(p=>[p.pid,p]));
  const rows=after.map(p=>({...p,cpuMs:b.has(p.pid)?(p.ticks-b.get(p.pid).ticks)*10:null}));
  const groups={};
  for(const p of rows){
    const g=groups[p.type]||={cpuMs:0,rssKb:0,pssKb:0,pids:[]};
    g.cpuMs+=p.cpuMs||0;g.rssKb+=p.rssKb;g.pssKb+=p.pssKb||0;g.pids.push(p.pid);
  }
  return {wallMs,groups};
}

fs.mkdirSync(OUT,{recursive:true});
const results=[];
for(const scene of requested){
  const id=`${LABEL}-${scene}`;
  console.log('START',id,new Date().toISOString());
  const browser=await launch();
  const rootPid=processTree(process.pid).find(p=>p.ppid===process.pid&&p.cmd.includes('chrom'))?.pid;
  const context=await browser.newContext({viewport:SETTINGS.viewport,deviceScaleFactor:SETTINGS.deviceScaleFactor,
    hasTouch:SETTINGS.hasTouch,isMobile:SETTINGS.isMobile,reducedMotion:SETTINGS.reducedMotion,
    locale:SETTINGS.locale,timezoneId:SETTINGS.timezoneId});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval',{interval:1000});
  const errors=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()}));
  const pose=POSES[scene];
  const result={id,label:LABEL,scene,pose,settings:SETTINGS,startedAt:new Date().toISOString()};
  try{
    if(SETTINGS.noMsaa)await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,attrs){
        if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')attrs={...(attrs||{}),antialias:false};
        return original.call(this,type,attrs);
      };
    });
    await instrument(page);
    const capture=await attachRendererCapture(page,cdp);
    await cdp.send('Profiler.start');
    const wallStart=Date.now();
    await page.goto(SETTINGS.url,{waitUntil:'domcontentloaded',timeout:120000});
    await page.locator('#loading').waitFor({state:'hidden',timeout:180000});
    result.loadWallMs=Date.now()-wallStart;
    const {profile:startupProfile}=await cdp.send('Profiler.stop');
    fs.writeFileSync(path.join(OUT,`${id}-startup.cpuprofile`),JSON.stringify(startupProfile));
    result.initial=await page.evaluate(()=>({
      host:{...document.querySelector('#world').dataset},
      navigation:performance.getEntriesByType('navigation')[0]?.toJSON(),
      resources:performance.getEntriesByType('resource').map(r=>({name:r.name,transferBytes:r.transferSize,encodedBytes:r.encodedBodySize,duration:r.duration})),
      paint:performance.getEntriesByType('paint').map(p=>({name:p.name,startTime:p.startTime})),
      viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,cores:navigator.hardwareConcurrency,
      memoryHint:navigator.deviceMemory??null,coarse:matchMedia('(pointer: coarse)').matches,
      canvas:[document.querySelector('#world canvas').width,document.querySelector('#world canvas').height],
    }));
    result.renderer=await page.evaluate(()=>{
      const gl=document.querySelector('#world canvas').getContext('webgl2');
      if(!gl)return null;
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
      return {vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer,
        version:gl.getParameter(gl.VERSION),attributes:gl.getContextAttributes(),samples:gl.getParameter(gl.SAMPLES),
        hardware:!/swiftshader|software|llvmpipe|basic render/i.test(String(renderer))};
    });
    result.closureBindings=await capture.capture(SETTINGS.quality);
    result.readyMemory=await memory(cdp,true);

    // Arrive at the viewpoint using the app's own navigation, then pin the pose.
    await page.evaluate(p=>{
      window.__profileVisitMark=performance.now();
      document.querySelector('#concert-player-close')?.click();
      const w=window.__profileWorld;
      if(p.realm==='afterlife')w.visitUnderworldPlace(p.place||'concert');
      else{document.querySelector('#skip-intro')?.click();w.setMode('explore');if(p.night)w.visitPlace(p.night);}
      w.setProgress(p.progress);
      window.__profileSetPose(p.position,p.look,p.fov);
    },pose);
    if(SETTINGS.shadows)result.shadowOverride=await page.evaluate(mode=>window.__profileShadows(mode),SETTINGS.shadows);
    if(SETTINGS.extraLights)result.extraLights=await page.evaluate(n=>window.__profileAddLights(n),SETTINGS.extraLights);
    await page.waitForFunction(()=>window.__profileFrames.some(f=>f.t>=window.__profileVisitMark),null,{timeout:180000,polling:250});
    result.firstFrame=await page.evaluate(()=>{
      const f=window.__profileFrames.find(f=>f.t>=window.__profileVisitMark);
      return {...f,completionMs:f.t+f.cpu-window.__profileVisitMark};
    });
    if(!pose.flight)await page.evaluate(p=>{
      window.__profileDriver=()=>{window.__profileWorld.setProgress(p.progress);window.__profileSetPose(p.position,p.look,p.fov);};
    },pose);
    // Adaptive tiering can re-enable shadows on resize; re-apply only when the state actually
    // drifts, never per frame, so material recompiles cannot contaminate the measurement.
    if(SETTINGS.shadows&&!pose.flight)await page.evaluate(mode=>{
      const want={enabled:mode!=='off',type:{basic:0,pcf:1,soft:2}[mode]};
      const apply=window.__profileDriver;
      window.__profileDriver=()=>{apply();const now=window.__profileShadowState();
        if(now.enabled!==want.enabled||(want.type!==undefined&&now.type!==want.type))window.__profileShadows(mode);};
    },SETTINGS.shadows);
    await page.waitForTimeout(SETTINGS.warmupMs);
    result.beforeSample=await memory(cdp,true);
    result.snapshotBefore=await page.evaluate(()=>window.__profileSnapshot());
    result.lights=await page.evaluate(()=>window.__profileLights());
    if(!pose.flight){
      result.poseVerified=await page.evaluate(p=>{
        const c=window.__profileSnapshot().camera.position;
        return Math.hypot(c[0]-p.position[0],c[1]-p.position[1],c[2]-p.position[2])<0.05;
      },pose);
      if(!result.poseVerified)throw new Error(`Pose drifted: ${JSON.stringify(result.snapshotBefore.camera.position)}`);
    }

    const sampleMs=pose.flight?afterlifeFlightDuration*1000:SETTINGS.sampleMs;
    const processBefore=processTree(rootPid);
    await page.evaluate(({flight,samples})=>{
      window.__profileReset();window.__profileSampleStart=performance.now();
      if(flight){
        const start=performance.now();window.__profileFlightDone=false;
        window.__profileDriver=now=>{
          const seconds=(now-start)/1000;
          const p=samples[Math.min(samples.length-1,Math.floor(seconds*10))];
          window.__profileSetPose(p.position,p.look,62);
          if(seconds>=70)window.__profileFlightDone=true;
        };
      }
    },{flight:!!pose.flight,samples:flightSamples});
    await cdp.send('Profiler.start');
    const sampleWallStart=Date.now();
    await page.waitForTimeout(sampleMs);
    if(pose.flight)await page.waitForFunction(()=>window.__profileFlightDone,null,{timeout:180000,polling:500});
    else await page.waitForFunction(n=>window.__profileFrames.length>=n,SETTINGS.minFrames,{timeout:SETTINGS.maxExtraMs,polling:500}).catch(()=>{});
    const {profile:steadyProfile}=await cdp.send('Profiler.stop');
    fs.writeFileSync(path.join(OUT,`${id}-steady.cpuprofile`),JSON.stringify(steadyProfile));
    result.processes=processDelta(processBefore,processTree(rootPid),Date.now()-sampleWallStart);
    const sampled=await page.evaluate(()=>{
      window.__profileDriver=null;const end=performance.now();
      return {start:window.__profileSampleStart,end,
        frames:window.__profileFrames.filter(f=>f.t>=window.__profileSampleStart&&f.t<=end),
        longTasks:window.__profileLongTasks.filter(f=>f.t>=window.__profileSampleStart&&f.t<=end)};
    });
    // The first interval spans the reset boundary and is not a steady frame.
    const intervals=sampled.frames.slice(1).map(f=>f.interval).filter(x=>x!==null);
    result.sample={
      wallMs:sampled.end-sampled.start,frames:sampled.frames,longTasks:sampled.longTasks,
      frameInterval:stats(intervals),callbackCpu:stats(sampled.frames.map(f=>f.cpu)),
      drawCalls:stats(sampled.frames.map(f=>f.draws)),triangles:stats(sampled.frames.map(f=>f.triangles)),
      renderedFps:sampled.frames.length/((sampled.end-sampled.start)/1000),
      shaderCompiles:sampled.frames.reduce((n,f)=>n+f.compiles,0),
      textureUploads:sampled.frames.reduce((n,f)=>n+f.uploads,0),
    };
    result.afterSampleMemory=await memory(cdp,false);
    result.snapshotAfter=await page.evaluate(()=>window.__profileSnapshot());
    result.inventory=await page.evaluate(()=>window.__profileInventory());
    result.afterGcMemory=await memory(cdp,true);
    const image=await page.evaluate(()=>window.__profileRenderImage());
    fs.writeFileSync(path.join(OUT,`${id}.png`),Buffer.from(image.split(',')[1],'base64'));
    result.errors=errors;result.failedRequests=failed;result.ok=true;
    console.log('DONE',id,'frames',sampled.frames.length,
      'p50',result.sample.frameInterval?.p50?.toFixed(1),
      'draws',result.sample.drawCalls?.p50,
      'heapMB',(result.afterGcMemory.jsHeapUsedBytes/1e6).toFixed(1));
  }catch(error){
    result.ok=false;result.error=String(error?.stack||error);result.errors=errors;result.failedRequests=failed;
    console.log('FAIL',id,result.error);
  }
  fs.writeFileSync(path.join(OUT,`${id}.json`),JSON.stringify(result,null,2));
  results.push({id,scene,ok:result.ok,readyMs:result.initial?.host?.readyMs,
    intervalP50:result.sample?.frameInterval?.p50,drawsP50:result.sample?.drawCalls?.p50,
    trianglesP50:result.sample?.triangles?.p50,heapMB:result.afterGcMemory?.jsHeapUsedBytes/1e6,
    hardware:result.renderer?.hardware,renderer:result.renderer?.renderer});
  await context.close().catch(()=>{});
  await browser.close().catch(()=>{});
}
fs.writeFileSync(path.join(OUT,`${LABEL}-summary.json`),JSON.stringify({settings:SETTINGS,results},null,2));
console.log('ALL DONE',new Date().toISOString());
console.table(results);
if(results.some(r=>!r.ok))process.exitCode=1;
