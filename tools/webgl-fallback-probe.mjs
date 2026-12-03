#!/usr/bin/env node
// Browser smoke check for the startup failure path, not a simulation of every GPU failure.
// Usage: PERF_CHROMIUM=/path/to/chromium node tools/webgl-fallback-probe.mjs --url http://127.0.0.1:4175/
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const i=process.argv.indexOf('--url');
const url=i>=0?process.argv[i+1]:'http://127.0.0.1:4175/';
const browser=await chromium.launch({executablePath:process.env.PERF_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const pageErrors=[];page.on('pageerror',error=>pageErrors.push(error.message));
 // Reject WebGL contexts while preserving the 2D canvas used by the reading view.
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(['webgl','webgl2','experimental-webgl'].includes(type))return null;
   return original.call(this,type,...args);
  };
 });
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>{const el=document.querySelector('#world-error');return el&&!el.hidden;},null,{timeout:120000});
 const state=await page.evaluate(()=>({
  error:document.querySelector('#world-error').innerText,
  readingVisible:!document.querySelector('#reading').hidden,
  readingText:document.querySelector('#reading').innerText,
  returnDisabled:document.querySelector('#return-world').disabled,
  loadingHidden:document.querySelector('#loading').hidden,
 }));
 assert.match(state.error,/reading view/i);
 assert.equal(state.readingVisible,true);
 assert.match(state.readingText,/Día de/i);
 assert.equal(state.returnDisabled,true);
 assert.equal(state.loadingHidden,true);
 assert.deepEqual(pageErrors,[]);
 console.log(JSON.stringify({url,viewport:[1280,720],injectedFailure:'WebGL getContext returns null',...state,readingText:state.readingText.slice(0,250),pageErrors},null,2));
}finally{await browser.close();}
