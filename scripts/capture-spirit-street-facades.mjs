#!/usr/bin/env node
/**
 * Render fixed Spirit Street views of the two prototype buildings in the real app and record what the
 * renderer reports for each one.
 *
 *   APP_URL=http://127.0.0.1:5173/ CHROMIUM_PATH=/path/to/chromium \
 *     node scripts/capture-spirit-street-facades.mjs <output-directory>
 *
 * Set VIEWS=cantina-avenue,workshop-roof to render a subset, or VIEWS_FILE=views.json to render
 * other positions: a JSON array of [name,[x,y,z] camera,[x,y,z] look-at].
 *
 * Uses the app's own `?qa` camera hook, so the frames come from the shipped scene, lights, fog and
 * post-processing. Draw calls and triangles are read from the renderer after each frame. Frame time
 * is only meaningful on real graphics hardware; under a software rasteriser it is recorded as such.
 */
import {chromium} from '@playwright/test';
import fs from 'node:fs';
const out=(process.argv[2]||'artifacts/spirit-street-facades').replace(/\/?$/,'/'),origin=process.env.APP_URL??'http://127.0.0.1:5173/';
fs.mkdirSync(out,{recursive:true});
export const facadeViews=[
 ['cantina-avenue',[86.5,83.75,-104.5],[78,86.6,-109.5]],
 ['cantina-side',[85.2,83.75,-109],[80,86.1,-109]],
 ['cantina-front',[82.6,83.75,-103.7],[76,85.6,-104.7]],
 ['cantina-roof',[88,93.5,-100],[76,88.5,-109]],
 ['workshop-avenue',[85.5,83.75,-137.5],[94,86.6,-142.5]],
 ['workshop-side',[86.8,83.75,-142],[92,86.1,-142]],
 ['workshop-front',[89.4,83.75,-136.7],[96,85.6,-137.7]],
 ['workshop-roof',[84,93.5,-133],[96,88.5,-142]],
 ['street-south',[86,83.75,-117],[86,85,-138]],
 ['street-north',[86,83.75,-128],[86,86,-100]],
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const errors=[],results=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'?qa',{waitUntil:'domcontentloaded'});
 await p.locator('#return-world').click();
 await p.locator('#loading').waitFor({state:'hidden',timeout:180000});
 await p.locator('#skip-intro').click({timeout:180000});
 await p.waitForFunction(()=>!!window.__world,null,{timeout:180000});
 const renderer=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info');return g?String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)):'no WebGL2';});
 await p.evaluate(()=>window.__world.exploreUnderworld(true,'spirit-street'));
 await p.waitForFunction(()=>document.querySelector('#world')?.dataset.afterlifeBuilt==='true',null,{timeout:180000});
 // Only the 3D canvas is photographed: the interface is unchanged by this work and would cover the walls.
 await p.addStyleTag({content:'body *{visibility:hidden!important}#world,#world canvas{visibility:visible!important}'});
 const quality=await p.evaluate(()=>document.querySelector('#world').dataset.renderProfile);
 const only=process.env.VIEWS?.split(','),views=process.env.VIEWS_FILE?JSON.parse(fs.readFileSync(process.env.VIEWS_FILE,'utf8')):facadeViews;
 for(const [name,position,look] of views.filter(([name])=>!only||only.includes(name))){
  await p.evaluate(([position,look])=>window.__world.qaView(position,look),[position,look]);
  const before=Number(await p.locator('#world').getAttribute('data-render-frames'))||0;
  await p.waitForFunction(n=>(Number(document.querySelector('#world').dataset.renderFrames)||0)>n+1,before,{timeout:120000}).catch(()=>{});
  await p.waitForTimeout(1500);
  await p.screenshot({path:out+name+'.png',timeout:300000});
  const row={view:name,position,look,...await p.evaluate(()=>{const d=document.querySelector('#world').dataset;return {drawCalls:Number(d.drawCalls),triangles:Number(d.triangles),realm:d.realm};})};
  results.push(row);console.log(JSON.stringify(row));
 }
 fs.writeFileSync(out+'results.json',JSON.stringify({origin,viewport:[1280,720],webglRenderer:renderer,renderProfile:quality,note:/swiftshader|llvmpipe/i.test(renderer)?'software rasteriser: draw calls and triangles are real, frame time is not representative and was not recorded':'hardware renderer',results,pageErrors:errors},null,2));
 if(errors.length)console.log('page errors',errors);
}finally{await browser.close();}
