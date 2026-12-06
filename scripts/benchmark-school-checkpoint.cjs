/* APP_URL=http://127.0.0.1:4173 CHROMIUM_PATH=/path/to/chromium node scripts/benchmark-school-checkpoint.cjs
 * Serve a production build before running. Software WebGL + CDP CPU slowdown
 * is a repeatable proxy; neither CPU nor GPU matches the classroom laptop.
 */
const {chromium}=require('@playwright/test');
const {performance}=require('node:perf_hooks');
const assert=require('node:assert/strict');

(async()=>{
 const base=process.env.APP_URL||'http://127.0.0.1:4173';
 const url=new URL('/index.html?qa=1&room=street',base);
 for(const rate of [4,6]){
  const browser=await chromium.launch({
   executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
   const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const cdp=await context.newCDPSession(page);
   await cdp.send('Network.enable');
   await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate});
   const start=performance.now();
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:180000});
   await page.waitForFunction(()=>window.__qaReady===true||!!window.__qaError,null,{timeout:230000,polling:200});
   const checkpointMs=Math.round(performance.now()-start);
   const sample=await page.evaluate(()=>{
    const {room,drawCalls,triangles,frameTimeMs}=window.__qaInfo??{};
    const {qualityPreset,graphicsBackend,canvasBuffer}=document.getElementById('world').dataset;
    return {ready:window.__qaReady,error:window.__qaError,room,drawCalls,triangles,frameTimeMs,qualityPreset,graphicsBackend,canvasBuffer};
   });
   console.log(JSON.stringify({rate,checkpointMs,...sample,errors}));
   assert.equal(sample.graphicsBackend,'software');
   assert.equal(sample.ready,true,sample.error);
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
