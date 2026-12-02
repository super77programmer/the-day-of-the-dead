#!/usr/bin/env node
/**
 * Deterministic drawing-buffer reallocation probe.
 *
 * Adaptive quality makes wall-clock frame comparisons noisy: the number of tier changes
 * differs per run. This probe instead counts and times the operation that actually stalls
 * the main thread - assigning canvas.width/height, which reallocates the WebGL drawing
 * buffer - while driving a fixed, repeatable script through the public quality control.
 *
 * It needs no debugger and no application internals: it patches the canvas dimension
 * setters before any app code runs, then uses #dock-quality exactly as a visitor would.
 *
 * Usage:
 *   node tools/resize-stall-probe.mjs --url http://127.0.0.1:4175/ --out artifacts/resize.json
 * Environment:
 *   PERF_CHROMIUM  Chromium executable (default: Playwright's bundled one)
 *   PROBE_REPEATS  no-op quality re-applies (default 6)
 *   PROBE_SWITCHES alternating quality changes that must resize (default 3)
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?process.argv[i+1]:fallback;};
const url=arg('url','http://127.0.0.1:4175/');
const out=arg('out','artifacts/resize-stall.json');
const repeats=Number(process.env.PROBE_REPEATS??6);
const switches=Number(process.env.PROBE_SWITCHES??3);

const browser=await chromium.launch({executablePath:process.env.PERF_CHROMIUM||undefined,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});

// Count every drawing-buffer reallocation and the synchronous time it costs.
await page.addInitScript(()=>{
 window.__realloc={count:0,ms:0,events:[],phase:'startup'};
 const canvasProto=HTMLCanvasElement.prototype;
 for(const key of ['width','height']){
  const descriptor=Object.getOwnPropertyDescriptor(canvasProto,key);
  Object.defineProperty(canvasProto,key,{configurable:true,enumerable:descriptor.enumerable,
   get(){return descriptor.get.call(this);},
   set(value){
    // Only the visible world canvas matters; 2D helper canvases are cheap and numerous.
    const tracked=this.isConnected&&this.closest?.('#world')&&this.hasAttribute('data-engine');
    if(!tracked)return descriptor.set.call(this,value);
    const before=performance.now();descriptor.set.call(this,value);const ms=performance.now()-before;
    const r=window.__realloc;r.count++;r.ms+=ms;
    r.events.push({phase:r.phase,key,value,ms:Number(ms.toFixed(2))});
   }});
 }
});

await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction(()=>document.querySelector('#world')?.dataset.readyMs,null,{timeout:180000});
await page.waitForTimeout(6000);

const setQuality=async value=>{
 await page.$eval('#dock-quality',(el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 await page.waitForTimeout(2500);
};
const phase=async name=>page.evaluate(n=>{window.__realloc.phase=n;},name);
const mark=async name=>page.evaluate(n=>({name,...window.__realloc,dataset:{...document.querySelector('#world').dataset}}),name);

const renderer=await page.evaluate(()=>{
 const c=document.querySelector('#world canvas[data-engine]'),gl=c.getContext('webgl2');
 const ext=gl?.getExtension('WEBGL_debug_renderer_info');
 const name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);
 return {renderer:name,hardware:!/swiftshader|software|llvmpipe|basic render/i.test(String(name)),samples:gl?.getParameter(gl.SAMPLES)};
});

const startup=await mark('startup');
// 0. Enter free exploration and simply stay in a dense scene. Any reallocation here is an
//    adaptive tier change the visitor experiences as a freeze while walking.
await phase('settle');
await page.locator('#skip-intro').click({timeout:30000}).catch(()=>{});
await page.waitForTimeout(Number(process.env.PROBE_SETTLE_MS??40000));
const settled=await mark('settle');
// 1. Re-apply the quality already in force. The surface cannot change, so a correct
//    implementation performs zero reallocations here.
await phase('noop');
const quality=await page.$eval('#dock-quality',el=>el.value);
for(let i=0;i<repeats;i++)await setQuality(quality);
const noop=await mark('noop');

// 2. Alternate quality so the pixel ratio genuinely changes. These reallocations are
//    required; the probe records how many each change costs.
await phase('switch');
for(let i=0;i<switches;i++){await setQuality('low');await setQuality(quality);}
const switched=await mark('switch');

// Correctness gate: guarding resizes must never leave the drawing buffer out of step with
// the host. Check a phone portrait, a small landscape and back to desktop.
await phase('viewport');
const viewports=[];
for(const [width,height] of [[390,844],[640,480],[1280,720]]){
 await page.setViewportSize({width,height});
 await page.waitForTimeout(4000);
 const state=await page.evaluate(()=>{
  const host=document.querySelector('#world'),canvas=host.querySelector('canvas[data-engine]');
  const ratio=Number(host.dataset.pixelRatio);
  return {hostWidth:host.clientWidth,hostHeight:host.clientHeight,canvasWidth:canvas.width,canvasHeight:canvas.height,
   styleWidth:canvas.style.width,styleHeight:canvas.style.height,ratio,tier:host.dataset.adaptiveTier};
 });
 const expectedWidth=Math.floor(state.hostWidth*state.ratio),expectedHeight=Math.floor(state.hostHeight*state.ratio);
 viewports.push({requested:[width,height],...state,expectedWidth,expectedHeight,
  matches:Math.abs(state.canvasWidth-expectedWidth)<=1&&Math.abs(state.canvasHeight-expectedHeight)<=1,
  cssMatches:state.styleWidth===state.hostWidth+'px'&&state.styleHeight===state.hostHeight+'px'});
}
const result={url,renderer,viewport:[1280,720],quality,repeats,switches,viewports,
 startup:{count:startup.count,ms:Number(startup.ms.toFixed(1))},
 settle:{count:settled.count-startup.count,ms:Number((settled.ms-startup.ms).toFixed(1)),
         tier:settled.dataset.adaptiveTier,ratio:settled.dataset.pixelRatio},
 noop:{count:noop.count-settled.count,ms:Number((noop.ms-settled.ms).toFixed(1))},
 switch:{count:switched.count-noop.count,ms:Number((switched.ms-noop.ms).toFixed(1))},
 perSwitch:Number(((switched.count-noop.count)/(switches*2)).toFixed(2)),
 events:switched.events,errors};
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(result,null,1));
console.log(JSON.stringify({renderer:result.renderer.renderer,hardware:result.renderer.hardware,
 startup:result.startup,settle:result.settle,noop:result.noop,switch:result.switch,
 reallocationsPerQualityChange:result.perSwitch,viewports,errors},null,1));
await browser.close();
