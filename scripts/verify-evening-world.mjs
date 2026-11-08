import {chromium,expect} from '@playwright/test';
import fs from 'node:fs';
const out='artifacts/evening-world/';fs.mkdirSync(out,{recursive:true});fs.rmSync(out+'results.json',{force:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const errors=[],results=[],origin=process.env.APP_URL??'http://127.0.0.1:5173/';
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const Native=window.AudioContext;window.__contexts=[];window.AudioContext=class extends Native{constructor(...args){super(...args);const analyser=this.createAnalyser();analyser.fftSize=2048;const connect=AudioNode.prototype.connect;connect.call(analyser,this.destination);const destination=this.destination;this.__analyser=analyser;window.__contexts.push(this);const previous=AudioNode.prototype.connect;AudioNode.prototype.connect=function(dest,...args){return previous.call(this,dest===destination&&this!==analyser?analyser:dest,...args);};}};});
 await p.goto(origin,{waitUntil:'domcontentloaded'});await p.locator('#return-world').click();await expect(p.locator('#loading')).toBeHidden({timeout:90000});await expect(p.locator('#experience')).toBeVisible({timeout:90000});await p.locator('#skip-intro').click({timeout:90000});
 for(const id of ['cathedral','offerings','candle-home','music-home']){
  await p.locator('#menu-button').click();await p.locator(`[data-night-place="${id}"]`).click();await expect(p.locator('#experience')).toHaveAttribute('data-mode','explore');await expect(p.locator('#experience')).toHaveAttribute('data-night-place',id);await p.waitForTimeout(600);
  await p.screenshot({path:out+id+'-desktop.png',scale:'css'});console.log('Visited',id);results.push({place:id,draws:await p.locator('#world').getAttribute('data-draw-calls'),triangles:await p.locator('#world').getAttribute('data-triangles')});
  await p.keyboard.press('Escape');await expect(p.locator('#experience')).toHaveAttribute('data-mode','guided');
 }
 await p.locator('#menu-button').click();await p.locator('#menu-music').click();await expect(p.locator('[data-music-track]')).toHaveCount(6);
 const tracks=await p.locator('[data-music-track]').evaluateAll(nodes=>nodes.map(n=>n.dataset.musicTrack));
 for(const id of tracks){await p.locator('#music-stop').click();await p.locator(`[data-music-track="${id}"]`).click();await expect(p.locator(`[data-music-track="${id}"]`)).toHaveAttribute('aria-pressed','true');await p.waitForTimeout(1300);const audio=await p.evaluate(()=>window.__contexts.map(ctx=>{const values=new Float32Array(2048);ctx.__analyser.getFloatTimeDomainData(values);return {state:ctx.state,rms:Math.sqrt(values.reduce((s,v)=>s+v*v,0)/values.length),peak:Math.max(...values.map(Math.abs))};}));if(!audio.some(a=>a.state==='running'&&a.rms>1e-6))throw Error('Silent track '+id+JSON.stringify(audio));results.push({track:id,audio});console.log('Audible',id,audio[0]?.rms);}
 await p.locator('#music-volume').evaluate(input=>{input.value='31';input.dispatchEvent(new Event('input',{bubbles:true}));});await expect(p.locator('#music-volume-value')).toHaveText('31%');await p.locator('#music-next').click();await expect(p.locator('[data-music-track="courtyard"]')).toHaveAttribute('aria-pressed','true');await p.screenshot({path:out+'playlist-desktop.png'});await p.locator('#music-stop').click();await p.locator('.drawer-close').click();
 await p.locator('#menu-button').click();await p.locator('#quality').selectOption('high');await p.locator('[data-night-place="cathedral"]').click();await p.waitForTimeout(1200);await p.screenshot({path:out+'cathedral-high.png'});await p.keyboard.press('Escape');
 await p.setViewportSize({width:390,height:844});await p.locator('#menu-button').click();await p.locator('[data-night-place="offerings"]').click();await p.waitForTimeout(400);await p.screenshot({path:out+'offering-room-phone.png',scale:'css'});const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow)throw Error('Phone horizontal overflow');
 if(await p.locator('#film-player').isVisible())throw Error('Floating YouTube player visible');
 if(errors.length)throw Error(JSON.stringify(errors));fs.writeFileSync(out+'results.json',JSON.stringify({status:'PASS',results,pageErrors:errors},null,2));console.log('PASS',JSON.stringify(results));
}finally{await browser.close();}
