// Tester harness: load the built site (dist/) per location, record load time, console errors and a screenshot.
// Rendering is SOFTWARE (SwiftShader via ANGLE). Frame rate measured here says nothing about real GPUs.
// Usage: PLAYWRIGHT_BROWSERS_PATH=/tmp/opencode/dde-playwright node reports/tester/fix1-harness.mjs [location ...]
import {execFileSync} from 'node:child_process';
import {access, mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

const root=fileURLToPath(new URL('../..',import.meta.url));
const out=join(root,'reports','tester','fix1');
const viewport={width:800,height:450};
const readyTimeout=Number(process.env.READY_TIMEOUT_MS??240000);
const LOCATIONS=[
  {key:'entrance',room:'threshold'},
  {key:'street',room:'street'},
  {key:'room-home',room:'home'},
  {key:'room-music-salon',room:'music-salon'},
  {key:'room-hearth-parlor',room:'hearth-parlor'},
  {key:'opera',room:'opera'},
  {key:'tombs',room:'tombs'},
];
const wanted=process.argv.slice(2);
const selected=wanted.length?LOCATIONS.filter(l=>wanted.includes(l.key)):LOCATIONS;

const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
await access(join(root,'dist','index.html')).catch(()=>{throw new Error('No dist/ build; run vite build first');});
await mkdir(out,{recursive:true});
const resultsPath=join(out,'results.json');
const previous=await readFile(resultsPath,'utf8').then(JSON.parse).catch(()=>null);
const report={
  render:'SOFTWARE (SwiftShader/ANGLE, headless) - not representative of real-GPU frame rate',
  commit:git(['rev-parse','HEAD']),
  gameCodeFrom:'origin/arena-api/fix1 '+git(['rev-parse','origin/arena-api/fix1']),
  ranAt:new Date().toISOString(),viewport,browser:null,results:{...(previous?.results??{})},
};

const server=await preview({root,logLevel:'error',preview:{host:'127.0.0.1',port:0,strictPort:true}});
const origin=`http://127.0.0.1:${server.httpServer.address().port}`;
const browser=await chromium.launch({headless:true,
  args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
report.browser=`chromium-headless-shell ${browser.version()}`;

async function run({key,room}){
  const result={location:key,room,url:`/?qa=1&room=${room}`,render:'software',status:'UNVERIFIED',
    consoleErrors:[],pageErrors:[],httpErrors:[],consoleWarnings:0};
  const context=await browser.newContext({viewport,deviceScaleFactor:1});
  const page=await context.newPage();
  page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text());else if(m.type()==='warning')result.consoleWarnings++;});
  page.on('pageerror',e=>result.pageErrors.push(e.message));
  page.on('crash',()=>result.pageErrors.push('Page crashed'));
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)result.httpErrors.push(`${r.status()} ${r.url().slice(origin.length)}`);});
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(`${origin}/`)?r.continue():r.abort());
  const t0=Date.now();
  try{
    const response=await page.goto(origin+result.url,{waitUntil:'load',timeout:120000});
    result.httpStatus=response?.status();
    result.loadEventMs=Date.now()-t0;
    const nav=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return n&&{domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),loadEventEndMs:Math.round(n.loadEventEnd)};});
    Object.assign(result,nav);
    const outcome=await page.waitForFunction(()=>window.__qaReady===true?'ready':window.__qaError?'error:'+window.__qaError:false,
      null,{timeout:readyTimeout,polling:250}).then(h=>h.jsonValue());
    result.readyMs=Date.now()-t0;
    result.qaOutcome=outcome;
    const info=await page.evaluate(()=>{
      const {dataUrl,...i}=window.__qaInfo??{};
      const gl=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl');
      const dbg=gl?.getExtension('WEBGL_debug_renderer_info');
      const world=document.querySelector('#world');
      return {...i,glRenderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER),
        realm:world?.dataset.realm,graphicsBackend:world?.dataset.graphicsBackend,qualityPreset:world?.dataset.qualityPreset};
    });
    result.frame={factoryId:info.factoryId,drawCalls:info.drawCalls,triangles:info.triangles,meshCount:info.meshCount,
      dominance:info.dominance,cameraPos:info.cameraPos,qaError:info.error??null};
    result.glRenderer=info.glRenderer;result.realm=info.realm;result.graphicsBackend=info.graphicsBackend;result.qualityPreset=info.qualityPreset;
    result.status=outcome==='ready'?'PASS':'FAIL';
  }catch(error){
    result.readyMs=null;result.status='FAIL';result.error=error.message.split('\n')[0];
  }
  if(result.consoleErrors.length||result.pageErrors.length||result.httpErrors.length)result.status='FAIL';
  result.screenshot=`${key}.jpg`;
  try{
    const jpeg=await page.evaluate(async()=>{
      const src=window.__qaInfo?.dataUrl;
      if(!src)return null;
      const img=new Image();img.src=src;await img.decode();
      const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      c.getContext('2d').drawImage(img,0,0);
      return c.toDataURL('image/jpeg',.8);
    });
    if(jpeg){
      result.screenshotSource='WebGL canvas frame captured by the site QA hook (software render)';
      await writeFile(join(out,result.screenshot),Buffer.from(jpeg.split(',')[1],'base64'));
    }else{
      result.screenshotSource='page screenshot (no QA frame available; software render)';
      await page.screenshot({path:join(out,result.screenshot),type:'jpeg',quality:80,timeout:90000});
    }
  }catch(error){result.screenshot=null;result.screenshotError=error.message.split('\n')[0];}
  await context.close();
  return result;
}

try{
  for(const location of selected){
    const result=await run(location);
    report.results[location.key]=result;
    console.log(`${result.status} ${location.key} ready=${result.readyMs}ms load=${result.loadEventMs}ms errors=${result.consoleErrors.length+result.pageErrors.length+result.httpErrors.length}${result.error?' '+result.error:''}`);
    await writeFile(resultsPath,JSON.stringify(report,null,2)+'\n');
  }
}finally{
  await browser.close();
  await server.close();
}
