// Run against a server started from the commit under test. CHROMIUM_PATH is optional.
const {chromium}=require('@playwright/test');const fs=require('fs');const assert=require('node:assert/strict');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{fs.mkdirSync(process.env.CROSSING_ARTIFACT_DIR||'/tmp',{recursive:true});const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});const reports=[];
for(const kind of ['skip','escape','reduce','score','hub-pause']){
 let ctx=await b.newContext({viewport:{width:540,height:400},reducedMotion:kind==='reduce'?'reduce':'no-preference'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(new URL('?qa',process.env.APP_URL||'http://127.0.0.1:5173/').href);if(kind==='reduce')await p.evaluate(()=>document.querySelector('#return-world').click());await p.waitForFunction(()=>!!window.__world,null,{timeout:120000});await p.evaluate(()=>window.__world.setQuality('low'));
 async function snap(tag){return {tag,...await p.evaluate(()=>({dataset:{...document.querySelector('#world').dataset},story:!document.querySelector('#afterlife-journey').hidden,skip:!document.querySelector('#skip-finale').hidden,mode:document.querySelector('#experience').dataset.mode,track:document.querySelector('#concert-player-title').textContent,audio:(()=>{const a=document.querySelector('#concert-audio');return a?{time:a.currentTime,paused:a.paused,duration:a.duration,src:a.getAttribute('src')}:null})()}))};}
 let steps=[];
 if(kind==='score'){
  await p.evaluate(()=>document.querySelector('#tour-play').click());await p.waitForSelector('#concert-audio',{timeout:30000});await p.waitForFunction(()=>document.querySelector('#concert-audio').duration>100,null,{timeout:30000});await p.evaluate(()=>{let a=document.querySelector('#concert-audio');a.currentTime=a.duration*.93;});await p.waitForFunction(()=>document.querySelector('#world').dataset.finale!==undefined,null,{timeout:90000});steps.push(await snap('track1-crossing'));
  await p.evaluate(()=>document.querySelector('#concert-next').click());await p.waitForFunction(()=>document.querySelector('#concert-audio')?.src.includes('02-la-bruja'),null,{timeout:30000});await p.waitForFunction(()=>document.querySelector('#concert-audio')?.duration>100,null,{timeout:30000});await p.evaluate(()=>{document.querySelector('#concert-audio').currentTime=5;});await sleep(6000);steps.push(await snap('track2-playing'));
  await p.evaluate(()=>document.querySelector('#score-play').click());await sleep(1500);steps.push(await snap('score-paused'));await sleep(3500);steps.push(await snap('score-paused-later'));await p.evaluate(()=>document.querySelector('#score-play').click());await sleep(4000);steps.push(await snap('score-resumed'));await p.evaluate(()=>document.querySelector('#skip-finale').click());await sleep(3000);steps.push(await snap('score-skipped'));
 }else{
  await p.evaluate(()=>document.querySelector('#finish-journey').click());
  if(kind==='reduce'){await p.waitForFunction(()=>!document.querySelector('#afterlife-journey').hidden && document.querySelector('#world').dataset.realm==='afterlife',null,{timeout:120000});steps.push(await snap('reduced-arrival'));}
  else {await p.waitForFunction(()=>document.querySelector('#world').dataset.finale!==undefined,null,{timeout:120000});steps.push(await snap('crossing'));
   if(kind==='skip'){await p.evaluate(()=>document.querySelector('#skip-finale').click());await sleep(3000);steps.push(await snap('skipped'));}
   if(kind==='escape'){await p.keyboard.press('Escape');await sleep(3000);steps.push(await snap('escaped'));}
   if(kind==='hub-pause'){
    await p.evaluate(()=>document.querySelector('#site-menu-button').click());await p.evaluate(()=>document.querySelector('[data-open="guide"]').click());await p.waitForFunction(()=>!document.querySelector('#hub-panel').hidden,null,{timeout:30000});await sleep(1200);steps.push(await snap('hub-open'));await sleep(4000);steps.push(await snap('hub-open-later'));await p.evaluate(()=>document.querySelector('#hub-panel [data-hp-close]').click());await sleep(4000);steps.push(await snap('hub-closed'));
   }
  }
 }
 const by=tag=>steps.find(step=>step.tag===tag);
 assert.deepEqual(errors,[],kind+' page errors');
 if(kind==='skip'||kind==='score'){const x=by(kind==='skip'?'skipped':'score-skipped');assert.equal(x.story,true,kind+' arrival');assert.equal(x.dataset.realm,'afterlife');assert.equal(x.audio?.paused,false);}
 if(kind==='escape'){const x=by('escaped');assert.equal(x.dataset.realm,'living');assert.equal(x.story,false);assert.equal(x.skip,false);}
 if(kind==='reduce'){const x=by('reduced-arrival');assert.equal(x.story,true);assert.equal(x.dataset.realm,'afterlife');assert.equal(x.skip,false);}
 if(kind==='score'){const a=by('score-paused'),z=by('score-paused-later');assert.equal(a.audio.paused,true);assert.ok(Math.abs(a.audio.time-z.audio.time)<.1);assert.equal(a.dataset.finale,z.dataset.finale);assert.equal(by('score-resumed').audio.paused,false);}
 if(kind==='hub-pause'){const a=by('hub-open'),z=by('hub-open-later'),end=by('hub-closed');assert.equal(a.audio.paused,true);assert.ok(Math.abs(a.audio.time-z.audio.time)<.1);assert.equal(a.dataset.finale,z.dataset.finale);assert.equal(end.audio.paused,false);assert.ok(end.audio.time>z.audio.time);}
 reports.push({kind,steps,errors});console.log(kind,JSON.stringify(steps.map(x=>({tag:x.tag,t:x.dataset.finale,realm:x.dataset.realm,story:x.story,skip:x.skip,audio:x.audio}))));await ctx.close();
}
fs.writeFileSync((process.env.CROSSING_ARTIFACT_DIR||'/tmp')+'/crossing-controls.json',JSON.stringify(reports,null,2));await b.close();})().catch(e=>{console.error(e);process.exit(1)});
