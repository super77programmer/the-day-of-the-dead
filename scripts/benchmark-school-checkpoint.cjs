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
 const samples=Number(process.env.BENCH_SAMPLES||3);
 assert.ok(Number.isInteger(samples)&&samples>0);
 const rows=new Map([[4,[]],[6,[]]]);
 // Each page has a cold cache and its own fresh browser process. No overlapping
 // runs, so the paired CPU/software-renderer samples don't steal cycles.
 for(let repeat=1;repeat<=samples;repeat++) for(const rate of [4,6]){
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
    const {qualityPreset,graphicsBackend,canvasBuffer,geometryMs,townWorkMs,townMaxUnitMs,townYields}=document.getElementById('world').dataset;
    return {ready:window.__qaReady,error:window.__qaError,room,drawCalls,triangles,frameTimeMs,qualityPreset,graphicsBackend,canvasBuffer,geometryMs:Number(geometryMs),townWorkMs:Number(townWorkMs),townMaxUnitMs:Number(townMaxUnitMs),townYields:Number(townYields)};

   });
   const row={repeat,rate,checkpointMs,...sample,errors};
   console.log(JSON.stringify(row));
   rows.get(rate).push(row);
   assert.equal(sample.graphicsBackend,'software');
   assert.equal(sample.ready,true,sample.error);
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 }
 for(const [rate,samplesAtRate] of rows){
  const medians={};
  for(const k of ['checkpointMs','geometryMs','drawCalls','triangles','frameTimeMs','townWorkMs','townMaxUnitMs','townYields']){
   const v=samplesAtRate.map(x=>x[k]).filter(Number.isFinite).sort((a,b)=>a-b);
   if(v.length)medians[k]=(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
  }
  console.log(JSON.stringify({rate,samples:samplesAtRate.length,medians}));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
