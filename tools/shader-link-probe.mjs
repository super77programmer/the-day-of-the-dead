#!/usr/bin/env node
/**
 * Deterministic shader-link blocking probe.
 *
 * End-to-end crossing time on a 2-core software rasteriser varies by tens of percent
 * between runs, so it cannot prove a small change. This instead times the exact WebGL
 * calls Three.js uses on a program's first use when `debug.checkShaderErrors` is true:
 * getProgramInfoLog / getShaderInfoLog / getProgramParameter. Each one blocks until the
 * driver has finished compiling or linking, so their summed duration is main-thread time
 * the visitor spends frozen.
 *
 * Usage: node tools/shader-link-probe.mjs --url http://127.0.0.1:4175/ --out artifacts/shader.json
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
const arg=(n,f)=>{const i=process.argv.indexOf(`--${n}`);return i>=0?process.argv[i+1]:f;};
const url=arg('url','http://127.0.0.1:4175/');
const out=arg('out','artifacts/shader-link.json');

const browser=await chromium.launch({executablePath:process.env.PERF_CHROMIUM||undefined,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.addInitScript(()=>{
 window.__gl={calls:{},phase:'startup'};
 const names=['getProgramInfoLog','getShaderInfoLog','getProgramParameter','getShaderParameter','compileShader','linkProgram'];
 for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
  if(!proto)continue;
  for(const name of names){
   const original=proto[name];if(typeof original!=='function')continue;
   proto[name]=function(...args){
    const before=performance.now();const result=original.apply(this,args);const ms=performance.now()-before;
    const bucket=window.__gl.calls[window.__gl.phase]??={};
    const entry=bucket[name]??={count:0,ms:0};entry.count++;entry.ms+=ms;
    return result;
   };
  }
 }
});
await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction(()=>document.querySelector('#world')?.dataset.readyMs,null,{timeout:240000});
await page.locator('#skip-intro').click({timeout:30000});
await page.waitForTimeout(6000);
const phase=async n=>page.evaluate(v=>{window.__gl.phase=v;},n);
await phase('living');
await page.waitForTimeout(15000);
await phase('crossing');
await page.locator('#menu-button').click({timeout:30000});
await page.locator('#menu-other-world').click({timeout:30000});
await page.locator('#dedication').waitFor({state:'visible',timeout:30000});
await page.locator('#dedication').fill('Abuela Rosa');
const tRelease=await page.evaluate(()=>performance.now());
await page.locator('#memory-form button[type=submit]').click({timeout:30000});
await page.waitForFunction(()=>document.querySelector('#world')?.dataset.realm==='afterlife',null,{timeout:300000});
const tRealm=await page.evaluate(()=>performance.now());
await phase('afterlife');
await page.waitForTimeout(15000);
const calls=await page.evaluate(()=>window.__gl.calls);
const dataset=await page.evaluate(()=>({...document.querySelector('#world').dataset}));
const renderer=await page.evaluate(()=>{const c=document.querySelector('#world canvas[data-engine]'),gl=c?.getContext('webgl2');
 const ext=gl?.getExtension('WEBGL_debug_renderer_info');
 return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER),
  parallelShaderCompile:!!gl?.getExtension('KHR_parallel_shader_compile')};});
const blocking=phaseName=>{const p=calls[phaseName]??{};
 const names=['getProgramInfoLog','getShaderInfoLog','getProgramParameter'];
 return {calls:names.reduce((n,k)=>n+(p[k]?.count??0),0),ms:Number(names.reduce((n,k)=>n+(p[k]?.ms??0),0).toFixed(1))};};
const result={url,renderer,shaderDiagnostics:dataset.shaderDiagnostics,graphicsBackend:dataset.graphicsBackend,
 releaseToRealmMs:Math.round(tRealm-tRelease),
 startup:blocking('startup'),living:blocking('living'),crossing:blocking('crossing'),afterlife:blocking('afterlife'),
 raw:calls,errors};
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(result,null,1));
console.log(JSON.stringify({renderer:renderer.renderer,parallelShaderCompile:renderer.parallelShaderCompile,
 shaderDiagnostics:result.shaderDiagnostics,releaseToRealmMs:result.releaseToRealmMs,
 startup:result.startup,living:result.living,crossing:result.crossing,afterlife:result.afterlife,errors},null,1));
await browser.close();
