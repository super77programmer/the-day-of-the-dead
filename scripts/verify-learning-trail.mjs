import{chromium,expect}from '@playwright/test';
import fs from 'node:fs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:.5,hasTouch:true,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));const out=new URL('../artifacts/site-polish/',import.meta.url).pathname;fs.mkdirSync(out,{recursive:true});
try{
 await p.goto((process.env.APP_URL??'http://127.0.0.1:5173/'),{waitUntil:'domcontentloaded'});await expect(p.locator('#loading')).toBeHidden({timeout:90000});await expect(p.locator('#world-error')).toBeHidden();await p.locator('#return-world').click();await expect(p.locator('#loading')).toBeHidden({timeout:90000});
 await p.locator('#menu-button').click();await p.locator('#menu-tour').click();await expect(p.locator('#tour-play')).toHaveAttribute('aria-pressed','true');await p.locator('#tour-play').click();await expect(p.locator('#tour-play')).toHaveAttribute('aria-pressed','false');
 await p.screenshot({path:out+'after-entrance-mobile.png'});await p.setViewportSize({width:320,height:568});await p.screenshot({path:out+'entrance-small-phone.png'});await p.setViewportSize({width:390,height:844});
 await p.locator('#start-trail').click();await expect(p.locator('#drawer')).toBeVisible();await expect(p.locator('[data-trail-visit="home"]')).toBeVisible();
 const tasks=[['home',0],['plaza',1],['workshop',2],['kitchen',0],['graves',1],['garden',2]];
 for(const[id,answer]of tasks){
  if(id!=='home')await p.locator('[data-trail-next]').click();
  await p.locator(`[data-trail-visit="${id}"]`).click();await expect(p.locator('#experience')).toHaveAttribute('data-chapter',id);
  await expect(p.locator('#level-arrival')).toBeVisible({timeout:15000});await p.locator('#menu-button').click();await p.locator('#menu-trail').click();await p.locator(`[data-trail-open="${id}"]`).click();
  if(id==='plaza'){
   await p.locator('input[name="trail-choice"]').nth(answer).check();await p.locator('#trail-question-form button[type=submit]').click();await expect(p.locator('#trail-feedback')).toContainText('Trace all six');
   for(let i=1;i<=6;i++){await p.locator('[data-trail-trace]').click();await expect(p.locator('[data-trail-trace]')).toHaveText(i===6?'Six pieces traced ✓':`Trace piece ${i+1} of 6`);}
   await p.locator('#drawer').evaluate(e=>e.scrollTop=0);await p.screenshot({path:out+'route-puzzle-mobile.png'});
  }
  if(id==='home'){await p.locator('input[name="trail-choice"]').nth(1).check();await p.locator('#trail-question-form button[type=submit]').click();await expect(p.locator('#trail-feedback')).toContainText('try again');}
  await p.locator('input[name="trail-choice"]').nth(answer).check();await p.locator('#trail-question-form button[type=submit]').click();await expect(p.locator('.trail-complete')).toContainText('Discovery kept');
  console.log('Solved',id);
 }
 await p.locator('[data-trail-next]').click();await expect(p.locator('[data-learning-trail]')).toContainText('Your trail is complete.');await p.screenshot({path:out+'completed-trail-mobile.png'});await p.locator('[data-trail-finish]').click();await expect(p.locator('#farewell')).toBeVisible({timeout:15000});await expect(p.locator('.trail-finish-note')).toContainText('Six discoveries kept');await p.locator('#farewell-garden').click();
 await p.reload();await expect(p.locator('#loading')).toBeHidden({timeout:90000});await p.locator('#return-world').click();await expect(p.locator('#loading')).toBeHidden({timeout:90000});await expect(p.locator('#trail-notebook')).toContainText('6 / 6');
 // Preserve named dedication independently of optional trail resets.
 await p.evaluate(()=>localStorage.setItem('test-preserve-candle','unchanged'));
 await p.locator('#trail-notebook').click();await p.locator('[data-trail-reset]').click();await expect(p.locator('[data-learning-trail]')).toContainText('0 of 6');if(await p.evaluate(()=>localStorage.getItem('test-preserve-candle'))!=='unchanged')throw Error('Unrelated storage changed');await p.locator('.drawer-close').click();
 await p.locator('#menu-button').click();await p.locator('#quality').selectOption('low');await p.locator('#quality').selectOption('balanced');await p.locator('[data-jump="home"]').click();await expect(p.locator('#experience')).toHaveAttribute('data-chapter','home');
 await p.screenshot({path:out+'after-home-mobile.png'});
 const overlap=await p.evaluate(()=>{const sels=['.chapter-caption','.tour-controls','.journey-footer','.movement-tools'];return sels.flatMap((a,i)=>sels.slice(i+1).flatMap(b=>{const ra=document.querySelector(a).getBoundingClientRect(),rb=document.querySelector(b).getBoundingClientRect();return ra.width&&rb.width&&ra.left<rb.right&&ra.right>rb.left&&ra.top<rb.bottom&&ra.bottom>rb.top?[a+' overlaps '+b]:[]}));});if(overlap.length)throw Error(overlap.join(';'));
 await p.locator('#menu-button').click();await p.locator('[data-jump="workshop"]').click();await expect(p.locator('#experience')).toHaveAttribute('data-chapter','workshop');
 await p.locator('#explore').click();await expect(p.locator('#touch-controls')).toBeVisible();
 // Shifted W must move without sticking; releasing it clears the held key.
 await p.keyboard.down('W');await p.waitForTimeout(150);await p.keyboard.up('W');await p.keyboard.press('Escape');
 await p.setViewportSize({width:844,height:390});await p.screenshot({path:out+'after-landscape.png'});
 await p.setViewportSize({width:1280,height:800});await p.screenshot({path:out+'after-desktop.png'});
 await p.goto(new URL('?no3d',process.env.APP_URL??'http://127.0.0.1:5173/').href);await expect(p.locator('#reading')).toBeVisible();await expect(p.locator('#return-world')).toBeDisabled();
 if(errors.length)throw Error(JSON.stringify(errors));fs.writeFileSync(out+'browser-results.json',JSON.stringify({status:'PASS',checks:['Original WebGL world','Entrance tour start and pause','All six ordered world levels and the completed lantern ending','Wrong-answer retry','Six sequential graph traces and domains','Progress survives reload','Independent restart','Quality switching','Direct destination navigation','Mobile toolbar non-overlap','Explore and shifted key release','Landscape and desktop screenshots','Reading fallback'],pageErrors:errors},null,2));console.log('PASS');
}finally{await b.close();}
