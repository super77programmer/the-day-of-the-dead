import {chromium,expect} from '@playwright/test';
import fs from 'node:fs';
const origin=process.env.APP_URL??'http://127.0.0.1:5173/';
const out=new URL('../artifacts/reading-trail/',import.meta.url).pathname;fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],requests=[];
try{
 const p=await b.newPage({viewport:{width:320,height:740},deviceScaleFactor:.5,reducedMotion:'reduce',hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/\/src\/world\/runtime\.ts|\/assets\/runtime-/.test(r.url()))requests.push(r.url());});
 await p.goto(new URL('?no3d',origin).href);await expect(p.locator('#reading')).toBeVisible();await expect(p.locator('#return-world')).toBeDisabled();await expect(p.locator('#world canvas')).toHaveCount(0);
 await p.locator('#reading-trail').click();
 const tasks=[['home',0],['plaza',1],['workshop',2],['kitchen',0],['graves',1],['garden',2]];
 for(let i=0;i<tasks.length;i++){
  const[id,answer]=tasks[i];if(i>0)await p.locator('[data-trail-next]').click();
  await expect(p.locator('.trail-scene')).toBeVisible();await p.locator(`[data-trail-read="${id}"]`).click();await expect(p.locator('#drawer-title')).toBeFocused();
  if(i===0){await p.locator('input[name="trail-choice"]').nth(1).check();await p.locator('#trail-question-form button[type=submit]').click();await expect(p.locator('#trail-feedback')).toContainText('clue');await p.locator('.trail-clue summary').click();await expect(p.locator('.trail-clue')).toHaveAttribute('open','');}
  if(id==='plaza')for(let j=1;j<=6;j++){await p.locator('[data-trail-trace]').click();await expect(p.locator('[data-trail-trace]')).toHaveText(j===6?'Six pieces traced ✓':`Trace piece ${j+1} of 6`);}
  await p.locator('input[name="trail-choice"]').nth(answer).check();await p.locator('#trail-question-form button[type=submit]').click();await expect(p.locator('.trail-complete')).toContainText('Discovery kept');console.log('Reading discovery',id);
 }
 await p.locator('[data-trail-next]').click();await expect(p.locator('[data-learning-trail]')).toContainText('Your trail is complete');
 const overflow=await p.locator('#drawer').evaluate(e=>e.scrollWidth>e.clientWidth);if(overflow)throw Error('Drawer overflows 320px viewport');
 await p.locator('#drawer').evaluate(e=>e.scrollTop=0);await p.screenshot({path:out+'completed-without-webgl.png'});
 await p.locator('.drawer-close').click();await p.reload();await expect(p.locator('#reading-trail')).toContainText('Revisit');if(requests.length)throw Error('Reading mode downloaded the 3D runtime');
 await p.locator('#reading-trail').scrollIntoViewIfNeeded();const invitation=await p.locator('#reading-trail').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return {right:a.right,parentRight:b.right};});if(invitation.right>invitation.parentRight+1)throw Error('Reading invitation button overflows');await p.screenshot({path:out+'reading-invitation-320.png'});console.log('No WebGL needed for all six discoveries');
 await p.emulateMedia({reducedMotion:'no-preference'});await p.goto(new URL('#read',origin).href);await expect(p.locator('#world canvas')).toHaveCount(0);if(requests.length)throw Error('Read deep link loaded 3D');
 let release;const gate=new Promise(r=>release=r);
 await p.route('**/src/world/runtime.ts*',async route=>{await gate;await route.continue();});
 await p.locator('#return-world').click();await expect(p.locator('#return-world')).toContainText('Preparing');
 await p.locator('#reading-trail').click();release();
 await expect(p.locator('#loading')).toBeHidden({timeout:90000});await expect(p.locator('#reading')).toBeVisible();await expect(p.locator('#drawer')).toBeVisible();await expect(p.locator('[data-learning-trail]')).toContainText('Your trail is complete');
 await p.locator('.drawer-close').click();await p.locator('#return-world').click();await expect(p.locator('#experience')).toBeVisible({timeout:90000});await expect(p.locator('#world canvas:not(.world-freeze)')).toHaveCount(1);await expect(p.locator('#trail-notebook')).toContainText('6 / 6');
 if(requests.length!==1)throw Error(`Expected one lazy world load, got ${requests.length}`);
 await p.locator('#read-button').click();await p.locator('.cg-place-link[data-culture-visit="home"]').click();await expect(p.locator('#experience')).toHaveAttribute('data-chapter','home',{timeout:15000});
 await p.locator('#world canvas:not(.world-freeze)').evaluate(c=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));await p.locator('#error-read').click();await expect(p.locator('#reading')).toBeVisible();await expect(p.locator('#return-world')).toBeDisabled();await expect(p.locator('.cg-place-link[data-culture-visit="home"]')).toBeDisabled();console.log('Deferred world loads once; reading gameplay remains uninterrupted');
 const fallback=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:.5});fallback.on('pageerror',e=>errors.push(e.message));
 await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return ['webgl','webgl2','experimental-webgl'].includes(type)?null:original.call(this,type,...args);};});
 await fallback.goto(origin);await expect(fallback.locator('#reading')).toBeVisible({timeout:90000});await expect(fallback.locator('#return-world')).toBeDisabled();await expect(fallback.locator('.cg-place-link[data-culture-visit="home"]')).toBeDisabled();await fallback.locator('#reading-trail').click();await fallback.locator('[data-trail-read="home"]').click();await fallback.locator('input[name="trail-choice"]').first().check();await fallback.locator('#trail-question-form button[type=submit]').click();await expect(fallback.locator('.trail-complete')).toContainText('Discovery kept');
 if(errors.length)throw Error(JSON.stringify(errors));
 fs.writeFileSync(out+'results.json',JSON.stringify({status:'PASS',checks:['All six discoveries without WebGL','Wrong-answer clue','Graph tracing in reading mode','320px drawer without overflow','Saved progress on reload','Read deep link avoids renderer download','A single lazy world initialization','Opening a notebook cancels pending entry into 3D','Shared progress across reading and 3D','3D destination links initialise/enter correctly','Actual WebGL failure retains playable reading fallback','Context-loss event disables unusable 3D links','Notebook transitions place keyboard focus at the scene heading'],pageErrors:errors},null,2));console.log('PASS');
}finally{await b.close();}
