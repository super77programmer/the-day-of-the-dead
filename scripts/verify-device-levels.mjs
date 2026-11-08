import{chromium,expect}from '@playwright/test';import fs from 'node:fs';
const url=process.env.APP_URL??'http://127.0.0.1:5173/';const out=new URL('../artifacts/device-levels/',import.meta.url).pathname;fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],sizes=[];const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
try{
 await p.addInitScript(()=>{window.__glDraws=0;for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const fn=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){window.__glDraws++;return fn.apply(this,args);};}});
 await p.goto(url);await p.locator('#return-world').click();await expect(p.locator('#loading')).toBeHidden({timeout:90000});await expect(p.locator('#world-error')).toBeHidden();
 await p.locator('#start-trail').click();await p.locator('[data-trail-back]').click();await expect(p.locator('[data-level-state="locked"]')).toHaveCount(5);
 await p.locator('[data-trail-open="garden"]').click();await expect(p.locator('.trail-locked')).toContainText('Level 1');await expect(p.locator('#trail-question-form')).toHaveCount(0);
 await p.locator('[data-trail-resume="home"]').click();await p.locator('[data-trail-visit="home"]').click();await expect(p.locator('#level-arrival')).toBeVisible({timeout:15000});await expect(p.locator('#world')).toHaveAttribute('data-active-level','home');
 await p.waitForTimeout(700);const before=await p.evaluate(()=>window.__glDraws);await p.waitForTimeout(700);const after=await p.evaluate(()=>window.__glDraws);if(before<=0||after!==before)throw Error(`Idle scene still drawing: ${before} -> ${after}`);console.log('Static scene made zero additional WebGL draws');
 const matrix=[[320,568],[390,844],[600,960],[768,1024],[820,1180],[1024,768],[1024,1366],[844,390],[1280,800],[1366,768],[1920,1080]];
 for(const[width,height]of matrix){
  await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const result=await p.evaluate(()=>{
   const selectors=['.world-header','.world-header nav','.world-header .wordmark','.trail-hud','#level-arrival','#visit-dock'];const visible=s=>{const e=document.querySelector(s);return e&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&!e.hidden;};
   const rects=selectors.filter(visible).map(s=>({s,r:document.querySelector(s).getBoundingClientRect()}));const overlap=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if((a.s==='.world-header'&&b.s.startsWith('.world-header '))||(b.s==='.world-header'&&a.s.startsWith('.world-header ')))continue;if(a.r.left<b.r.right-1&&a.r.right>b.r.left+1&&a.r.top<b.r.bottom-1&&a.r.bottom>b.r.top+1)overlap.push(a.s+' / '+b.s);}
   const canvas=document.querySelector('#world canvas:not(.world-freeze)');return{width:innerWidth,height:innerHeight,pixels:canvas.width*canvas.height,ratio:document.querySelector('#world').dataset.pixelRatio,frameLimit:document.querySelector('#world').dataset.frameLimit,overlap,outside:rects.filter(({r})=>r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5).map(({s})=>s)};
  });sizes.push(result);if(result.overlap.length||result.outside.length||result.pixels>1000001)throw Error(JSON.stringify(result));
  if([[320,568],[768,1024],[1024,1366],[1366,768]].some(([w,h])=>w===width&&h===height))await p.screenshot({path:out+`${width}x${height}.png`,scale:'css'});
  console.log('Layout',width,height,'pixels',result.pixels);
 }
 await p.setViewportSize({width:1024,height:1366});await p.locator('#explore').click();await expect(p.locator('#touch-controls')).toBeVisible();await p.keyboard.press('Escape');
 await p.locator('#level-arrival').click();await p.locator('#study-quiz').click();await p.locator('#study-answers button').first().click();await p.locator('#study-close').click();await p.locator('#menu-button').click();await p.locator('#menu-trail').click();await p.locator('[data-trail-resume="plaza"]').click();await expect(p.locator('#world')).toHaveAttribute('data-active-level','plaza');await p.locator('[data-trail-visit="plaza"]').click();await expect(p.locator('#level-arrival')).toHaveAttribute('data-level','plaza');await expect(p.locator('#level-arrival')).toBeVisible();
 await p.locator('#level-arrival').click();await p.locator('#study-close').click();await p.locator('#menu-button').click();await p.locator('#menu-trail').click();await p.locator('[data-trail-pause]').click();await expect(p.locator('#trail-notebook')).toBeHidden();await expect(p.locator('#world')).toHaveAttribute('data-active-level','none');
 await p.reload();await p.locator('#reading-trail').click();await expect(p.locator('[data-learning-trail]')).toContainText('1 of 6');
 if(errors.length)throw Error(JSON.stringify(errors));fs.writeFileSync(out+'results.json',JSON.stringify({status:'PASS',sizes,checks:['Sequential locks','Physical arrival prompts at home and procession','World marker state changes with completion','Zero idle WebGL draws with motion off','Touch controls on a 1024px tablet','Free exploration preserves progress','Reading mode resumes the same levels'],pageErrors:errors},null,2));console.log('PASS');
}finally{await b.close();}
