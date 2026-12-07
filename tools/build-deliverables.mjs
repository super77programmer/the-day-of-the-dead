#!/usr/bin/env node
/**
 * Regenerates the downloadable deliverables in public/project/ from the site's own print views,
 * so the files and the website can never disagree.
 *
 *   npm run dev            (in another terminal)
 *   CHROMIUM=/path/to/chromium PW=/path/to/node_modules node tools/build-deliverables.mjs [http://localhost:5173]
 *
 * Needs playwright-core and a Chromium binary; neither is a dependency of the site itself.
 * The Word story is written by tools/build-story-docx.py.
 */
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(root,'public/project');
const base=process.argv[2]||'http://localhost:5173';
const require=createRequire(resolve(process.env.PW||root+'/node_modules','x.js'));
const {chromium}=require('playwright-core');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--font-render-hinting=none']});
const ready=async(page,url)=>{await page.goto(url,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.documentElement.dataset.ready==='1'&&[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);};
const pdfs={story:'story.pdf',brochure:'brochure.pdf',math:'math.pdf',french:'french-interview.pdf',german:'german-interview.pdf',cd:'cd-proof.pdf',poster:'science-poster.pdf',guide:'team-guide.pdf'};
{const page=await browser.newPage({viewport:{width:1300,height:900}});
 for(const [doc,file] of Object.entries(pdfs)){await ready(page,`${base}/documents.html?doc=${doc}`);await page.pdf({path:resolve(out,file),preferCSSPageSize:true,printBackground:true});console.log('pdf',file);}
 await ready(page,`${base}/documents.html?doc=math`);const box=await page.locator('.p-graph svg').boundingBox();
 await page.evaluate(()=>{const svg=document.querySelector('.p-graph svg').outerHTML;const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText)}catch{return[]}}).join('');document.body.innerHTML=`<style>${css} @page{size:260mm 104mm;margin:0} body{background:#fff;margin:0} svg{width:260mm;height:auto;display:block}</style>${svg}`;});
 await page.pdf({path:resolve(out,'route-graph.pdf'),preferCSSPageSize:true,printBackground:true});console.log('pdf route-graph.pdf',box?.width);await page.close();}
/* CD covers: a flattened PNG at 300 ppi and a layered OpenRaster file that GIMP opens directly. */
const sizes={'cd-front':[1417,1417],'cd-back':[1772,1394]};
for(const [doc,[w,h]] of Object.entries(sizes)){
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 await ready(page,`${base}/documents.html?doc=${doc}`);await page.screenshot({path:resolve(out,`${doc}.png`),clip:{x:0,y:0,width:w,height:h}});
 const layers=await page.evaluate(()=>window.__layers);const tmp=resolve(root,`.cache/ora-${doc}`);rmSync(tmp,{recursive:true,force:true});mkdirSync(resolve(tmp,'data'),{recursive:true});mkdirSync(resolve(tmp,'Thumbnails'),{recursive:true});
 for(const l of layers){await ready(page,`${base}/documents.html?doc=${doc}&layer=${l.n}`);await page.screenshot({path:resolve(tmp,`data/layer${l.n}.png`),clip:{x:0,y:0,width:w,height:h},omitBackground:true});}
 await ready(page,`${base}/documents.html?doc=${doc}`);await page.screenshot({path:resolve(tmp,'mergedimage.png'),clip:{x:0,y:0,width:w,height:h}});
 await page.setViewportSize({width:w,height:h});await page.screenshot({path:resolve(tmp,'Thumbnails/thumbnail.png'),clip:{x:0,y:0,width:w,height:h},scale:'css'});
 writeFileSync(resolve(tmp,'mimetype'),'image/openraster');
 writeFileSync(resolve(tmp,'stack.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" w="${w}" h="${h}" xres="300" yres="300">\n <stack>\n${[...layers].reverse().map(l=>`  <layer name="${l.name.replace(/&/g,'&amp;')}" src="data/layer${l.n}.png" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>`).join('\n')}\n </stack>\n</image>\n`);
 const ora=resolve(out,`${doc}.ora`);rmSync(ora,{force:true});
 execFileSync('zip',['-X0q',ora,'mimetype'],{cwd:tmp});execFileSync('zip',['-Xrq',ora,'stack.xml','mergedimage.png','Thumbnails','data'],{cwd:tmp});
 console.log('png + ora',doc,layers.length,'layers');await page.close();
}
await browser.close();
execFileSync('python',[resolve(root,'tools/finish-science-poster.py')],{cwd:root,stdio:'inherit'});
