// Run against a built preview: APP_URL=http://localhost:5173 CHROMIUM_PATH=... node scripts/verify-arrival-layout.cjs
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const profile of [{name:'short desktop',viewport:{width:640,height:480}},{name:'mobile emulation',viewport:{width:390,height:844},isMobile:true,hasTouch:true}]){
   const context=await browser.newContext(profile),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(new URL('?qa',process.env.APP_URL||'http://127.0.0.1:5173').href);
   await page.waitForFunction(()=>!!window.__world,null,{timeout:120000});
   await page.evaluate(()=>{window.__world.setQuality('low');document.querySelector('#finish-journey').click();});
   await page.waitForFunction(()=>!document.querySelector('#skip-finale').hidden,null,{timeout:120000});
   await page.locator('#skip-finale').click({timeout:30000});
   await page.waitForFunction(()=>!document.querySelector('#afterlife-journey').hidden,null,{timeout:30000});
   const panel=await page.locator('#afterlife-journey').boundingBox(),player=await page.locator('#concert-player').boundingBox();
   assert.ok(panel.x>=0&&panel.y>=0&&panel.x+panel.width<=profile.viewport.width&&panel.y+panel.height<=profile.viewport.height,profile.name+' panel fits');
   assert.ok(panel.x+panel.width<=player.x||player.x+player.width<=panel.x||panel.y+panel.height<=player.y||player.y+player.height<=panel.y,profile.name+' soundtrack does not cover the card');
   if(profile.name==='short desktop')assert.ok(panel.x>profile.viewport.width/2+40,'card leaves the central host view clear');
   const input=page.locator('#afterlife-journey input');await input.focus();await input.fill('Familia');await input.press('Enter');
   await page.waitForFunction(()=>!document.querySelector('[data-story-next]').disabled,null,{timeout:30000});
   assert.match(await page.locator('[data-activity-status]').innerText(),/Familia/);
   assert.deepEqual(errors,[]);console.log(profile.name,'PASS: bounds, soundtrack, keyboard handoff');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
