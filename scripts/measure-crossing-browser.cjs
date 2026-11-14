// Run against a server started from the commit under test. CHROMIUM_PATH is optional.
const {chromium}=require('@playwright/test');const fs=require('fs');const assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){fs.mkdirSync(process.env.CROSSING_ARTIFACT_DIR||'/tmp',{recursive:true});let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});let all=[];
for(const profile of [{name:'desktop',viewport:{width:640,height:480}},{name:'mobile-emulated',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}]){
 let ctx=await b.newContext({...profile, name:undefined, reducedMotion:'no-preference'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));let cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
 async function snap(tag){let heap=await cdp.send('Runtime.getHeapUsage');return {tag,when:Date.now(),heapUsed:heap.usedSize,heapTotal:heap.totalSize,...await p.evaluate(()=>({world:{...document.querySelector('#world').dataset},story:!document.querySelector('#afterlife-journey').hidden,mode:document.querySelector('#experience').dataset.mode,track:document.querySelector('#concert-player-title').textContent,playback:document.querySelector('#score-status').textContent}))};}
 await p.goto(new URL('?qa',process.env.APP_URL||'http://127.0.0.1:5173/').href);await p.waitForSelector('#loading',{state:'hidden',timeout:90000});await p.evaluate(()=>{window.__world.setQuality('low');window._raf=[];let last=performance.now();function tick(t){window._raf.push(t-last);last=t;requestAnimationFrame(tick)}requestAnimationFrame(tick)});let samples=[await snap('loaded')];
 await p.evaluate(()=>document.querySelector('#finish-journey').click());await p.waitForFunction(()=>document.querySelector('#world').dataset.finale!==undefined,null,{timeout:120000});let start=Date.now();samples.push(await snap('crossing-start'));
 if(profile.name==='desktop'){
  await sleep(4500);await p.evaluate(()=>window.__world.setPaused(true));samples.push(await snap('paused'));await sleep(4000);samples.push(await snap('paused-after-4s'));await p.evaluate(()=>window.__world.setPaused(false));
  await sleep(2500);await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});samples.push(await snap('background-simulated'));await sleep(4000);samples.push(await snap('background-after-4s'));await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))});
 }
 await p.waitForFunction(()=>!document.querySelector('#afterlife-journey').hidden,null,{timeout:120000});samples.push(await snap('arrived'));await p.screenshot({path:(process.env.CROSSING_ARTIFACT_DIR||'/tmp/')+'/'+profile.name+'-arrival.png'});
 await p.evaluate(()=>document.querySelector('#exit-underworld').click());await p.waitForFunction(()=>document.querySelector('#world').dataset.realm==='living',null,{timeout:45000});samples.push(await snap('returned'));
 let frames=await p.evaluate(()=>window._raf);let v=frames.filter(x=>x>0).sort((a,b)=>a-b);let stats={count:v.length,p50:v[Math.floor(v.length*.5)],p95:v[Math.floor(v.length*.95)],p99:v[Math.floor(v.length*.99)],max:v.at(-1)};
 const get=tag=>samples.find(sample=>sample.tag===tag);
 assert.equal(get('arrived').story,true);assert.equal(get('arrived').world.realm,'afterlife');assert.equal(get('returned').world.realm,'living');assert.deepEqual(errors,[]);
 if(profile.name==='desktop'){assert.equal(get('paused').world.finale,get('paused-after-4s').world.finale);assert.equal(get('background-simulated').world.finale,get('background-after-4s').world.finale);}
 all.push({profile:profile.name,crossingWallMs:Date.now()-start,frames:stats,samples,errors});await ctx.close();
}
fs.writeFileSync((process.env.CROSSING_ARTIFACT_DIR||'/tmp')+'/crossing-scenarios.json',JSON.stringify(all,null,2));console.log(JSON.stringify(all,null,2));await b.close()}
main().catch(e=>{console.error(e);process.exit(1)});
