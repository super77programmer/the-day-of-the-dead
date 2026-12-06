import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sourceUrls=new Map();
async function loadTs(filePath){
 const abs=path.resolve(root,filePath);
 if(sourceUrls.has(abs))return import(sourceUrls.get(abs));
 let code=ts.transpileModule(await readFile(abs,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/^import ['"][^'"]+\.css['"];?$/gm,'');
 for(const spec of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]))){
  let target;
  if(spec.startsWith('.')){
   const resolved=path.resolve(path.dirname(abs),spec);
   if(path.extname(resolved)==='.mjs')target=pathToFileURL(resolved).href;
   else if(path.extname(resolved)==='.json'){const json=await readFile(resolved,'utf8');target=`data:text/javascript;base64,${Buffer.from(`export default ${json};`).toString('base64')}`;}
   else{const tsFile=path.extname(resolved)?resolved:`${resolved}.ts`;await loadTs(tsFile);target=sourceUrls.get(tsFile);}
  }else target=import.meta.resolve(spec);
  code=code.replaceAll(`"${spec}"`,`"${target}"`).replaceAll(`'${spec}'`, `'${target}'`);
 }
 const url=`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
 sourceUrls.set(abs,url);
 return import(url);
}

test('the English exhibit builds a 3D ancient book on a pedestal with opening & page-turn animations',async()=>{
 const canvasDraws=[];
 const canvases=[];
 const makeCtx=()=>new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  measureText:v=>({width:String(v).length*18}),
  fillText:(...args)=>canvasDraws.push(args),
 },{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>((o[k]=v),true)});
 globalThis.document={createElement:()=>{const canvas={width:1024,height:1280,getContext:makeCtx};canvases.push(canvas);return canvas;}};
 const {createLearningObjects}=await loadTs('src/world/learning-objects.ts');
 const scene=new T.Scene();
 const host={clientWidth:1280,clientHeight:720,dataset:{}};
 const canvas={addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})};
 const studies=createLearningObjects(scene,host,canvas,{request(){},change(){},piece(){},answer(){return 'inactive';},activityAnswer(){}});

 const collection=scene.getObjectByName('Town learning collection');
 const storyBoard=collection.children.find(c=>c.name==='The story room');
 assert.ok(storyBoard && storyBoard.children.length>6,'in-world story board builds the carved pedestal + open book');
 assert.equal(scene.getObjectByName('Ancient story book on pedestal'),undefined,'opening the town does not build the close-up rig');
 const closeupCanvases=()=>canvases.filter(c=>c.width===1024&&c.height===1280||c.width===512&&c.height===640);
 assert.equal(closeupCanvases().length,1,'only the shared exhibit canvas is allocated at startup');

 const cam=new T.PerspectiveCamera(50,16/9,0.05,200);
 assert.equal(studies.open('story'),true);
 const bookDetail=scene.getObjectByName('Ancient story book on pedestal');
 assert.ok(bookDetail && bookDetail.visible,'opening story shows the 3D ancient book pedestal');
 assert.equal(closeupCanvases().length,4,'first inspection allocates both spreads and the cover');
 assert.ok(canvasDraws.some(a=>String(a[0]).includes('THE LANTERN ON THE MARIGOLD BRIDGE')),'left spread draws the storybook plate header');
 assert.ok(canvasDraws.some(a=>String(a[0])==='T'),'right spread draws the large colored drop-cap initial');

 // Entry / opening animation ticks smoothly until settled
 studies.applyCamera(cam);
 let animFrames=0;
 for(let i=0;i<80;i++)if(studies.update(cam,0.04))animFrames++;
 assert.ok(animFrames>=10,'opening animation animates across multiple frames');
 assert.ok(host.dataset.studyBounds && host.dataset.studyViewport==='1280x720');

 // Turning a page animates the turning leaf
 studies.pageBy(1);
 assert.equal(host.dataset.studyPage,'2');
 assert.equal(studies.update(cam,0.04),true,'page turn animates across frames');

 // Opening another exhibit hides the pedestal book and restores standard board
 studies.open('math');
 assert.equal(bookDetail.visible,false);
 const canvasesBeforeReopen=closeupCanvases().length;
 studies.open('story');
 assert.equal(scene.getObjectByName('Ancient story book on pedestal'),bookDetail,'reopening reuses the same rig');
 assert.equal(closeupCanvases().length,canvasesBeforeReopen,'reopening reuses the spread canvases');
 studies.dispose();
});

test('the web English section embeds all five bespoke storybook illustrations and chapter drop caps',async()=>{
 const {storyHTML}=await loadTs('src/academics/subject-pages.ts');
 const html=storyHTML();
 const plates=[
  'story-empty-frame.jpg',
  'story-town-lantern.jpg',
  'story-marigold-bridge.jpg',
  'story-remembrance-acts.jpg',
  'story-bicycle-home.jpg',
 ];
 for(const file of plates){
  assert.ok(html.includes(`/academics/${file}`),`storyHTML includes ${file}`);
  await access(path.join(root,'public/academics',file));
 }
 assert.ok((html.match(/class="is-dropcap"/g)||[]).length>=8,'every story chapter opening paragraph carries .is-dropcap');
});

test('Go-to-the-opera-together flow, 15-stop Afterlife copy, and courtyard hotspots are cleanly wired',async()=>{
 const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
 const neighborhoodTs=await readFile(path.join(root,'src/world/neighborhood.ts'),'utf8');
 const minimalCss=await readFile(path.join(root,'src/minimal-visit.css'),'utf8');
 const immersiveCss=await readFile(path.join(root,'src/immersive-controls.css'),'utf8');
 assert.match(mainTs,/theatreCrossingPending=true/);
 assert.match(mainTs,/if\(goToTheatre\)[\s\S]*afterlifeStory\.act\('terrace','give:'\+givenName\)[\s\S]*enterOtherWorld\('concert',false,true\)/);
 assert.doesNotMatch(mainTs,/afterlifeStoryUI\.start/);
 assert.doesNotMatch(mainTs,/of 10 optional Afterlife discoveries/);
 assert.doesNotMatch(mainTs,/HeyGen/);
 assert.match(neighborhoodTs,/addHotspot\('pottery-studio',\[60\.4,1\.6,-41\.3\],'artisan-courtyard'/);
 assert.match(neighborhoodTs,/addHotspot\('alebrije-workshop',\[65\.2,1\.6,-51\.1\],'artisan-courtyard'/);
 assert.match(neighborhoodTs,/addHotspot\('luthier-home',\[55\.1,1\.6,-60\.3\],'artisan-courtyard'/);
assert.match(minimalCss,/@media\(max-width:600px\)\{(?:[^{}]|\{[^{}]*\})*\.entry-soundcheck\{flex-basis:100%/);
assert.match(minimalCss,/@media\(max-height:500px\)\{(?:[^{}]|\{[^{}]*\})*#field-question\{/);
 assert.match(immersiveCss,/#experience\[data-chapter=threshold\]:not\(\[data-touring=true\]\) ~ #concert-player\.concert-dock-player/);
});

test('German comic Eine Zitrone für Oma, Group 2 roster, and Task Sheet 1 deliverables across subjects are complete',async()=>{
 const {subjectBodyHTML}=await loadTs('src/academics/subject-pages.ts');
 const {groupRoster,germanComic,germanVocabulary}=await import('../src/academics/data.mjs');
 const panelsTs=await readFile(path.join(root,'src/academics/panels.ts'),'utf8');

 // Group 2 exact roster & language tracks
 assert.equal(groupRoster.length,7);
 assert.deepEqual(groupRoster.filter(m=>m.language==='German').map(m=>m.name).sort(),['Karim Mokhles','Malek Wesam']);
 assert.deepEqual(groupRoster.filter(m=>m.language==='French').map(m=>m.name).sort(),['Ahmed Ramy','Karim Hazem','Maya Tamer','Omar Hani','Sara Kadry']);

 // German comic + corrected vocabulary + exhibit registration
 await access(path.join(root,'public/academics/german-comic.jpg'));
 assert.equal(germanComic.panels.length,8);
 const deHtml=subjectBodyHTML('german');
 assert.ok(deHtml.includes('/academics/german-comic.jpg'));
 assert.ok(deHtml.indexOf('interviews/de.mp4')<deHtml.indexOf('/academics/german-comic.jpg'),'the interview is visible before the companion comic');
 assert.ok(deHtml.includes('Karim legt die Zitrone neben ein Foto auf dem Altar.'));
 assert.ok(deHtml.includes('Malek schaltet das Mikrofon aus und singt kurz.'));
 assert.ok(deHtml.includes('Malek Wesam')&&deHtml.includes('Karim Mokhles'));
 assert.equal(germanComic.taskSheet1.length,4);
 assert.doesNotMatch(JSON.stringify(germanVocabulary),/das Altaar|der Studierende|das Zuckerfest/);
 assert.match(panelsTs,/german:\['german-video','german-comic','german-script','german-task1'\]/);

 // All subjects include Task Sheet 1 requirements we can complete autonomously
 const mathHtml=subjectBodyHTML('math');
 assert.ok(mathHtml.includes('h(t) = −4.9t² + 6t + 2')&&mathHtml.includes('A(x) = −2x² + 20x')&&mathHtml.includes('y(x) = −0.25(x − 6)² + 9'));
 const enHtml=subjectBodyHTML('english');
 assert.ok(enHtml.includes('Rhetorical question')&&enHtml.includes('Counterclaim'));
 const socHtml=subjectBodyHTML('social');
 assert.ok(socHtml.includes('California and Texas')&&socHtml.includes('Arizona, Illinois, and Colorado'));
 const sciHtml=subjectBodyHTML('science');
 assert.ok(sciHtml.includes('22 bones')&&sciHtml.includes('27 bones')&&sciHtml.includes('26 bones')&&sciHtml.includes('alpha-terthienyl')&&sciHtml.includes('(C₆H₁₀O₅)ₙ'));
 const ictHtml=subjectBodyHTML('ict');
 assert.ok(ictHtml.includes('GNU Image Manipulation Program')&&ictHtml.includes('RGB vs. CMYK vs. Grayscale'));
 const frHtml=subjectBodyHTML('french');
 assert.ok(frHtml.includes('Ahmed Ramy')&&frHtml.includes('Sara Kadry')&&frHtml.includes('Step 9'));

 // Class 10E Group 2 invitation pamphlet spreads + PDF
 await access(path.join(root,'public/academics/pamphlet-page-1.jpg'));
 await access(path.join(root,'public/academics/pamphlet-page-2.jpg'));
 await access(path.join(root,'public/project/brochure.pdf'));
 assert.ok(socHtml.includes('/academics/pamphlet-page-1.jpg')&&socHtml.includes('/academics/pamphlet-page-2.jpg'));
 assert.ok(socHtml.includes('/project/brochure.pdf'));

 // PS5 game box edition in ICT + playroom, non-clipped checkpoint HUD & non-overlapping study framing
 await access(path.join(root,'public/project/ps5-cover.png'));
 assert.ok(ictHtml.includes('/project/ps5-cover.png'));
 const upperTs=await readFile(path.join(root,'src/world/upper-home.ts'),'utf8');
 assert.ok(upperTs.includes('/project/ps5-cover.png')&&upperTs.includes('The Day of the Dead PS5 game case'));
 const controlsCss=await readFile(path.join(root,'src/immersive-controls.css'),'utf8');
 assert.ok(!controlsCss.includes('max-width:88px'),'checkpoint-hud never clips stop names to 88px');
 const projectCss=await readFile(path.join(root,'src/project-adventure.css'),'utf8');
 assert.ok(projectCss.includes('@media(max-width:1180px){#project-hud'));

 // Playable 3D PS5 racing mini-game + expanded auditorium + redesigned workshops
 const ps5Game=await readFile(path.join(root,'src/ps5-racing-game.ts'),'utf8');
 assert.ok(ps5Game.includes('mountPs5RacingGame')&&ps5Game.includes('PerspectiveCamera')&&ps5Game.includes('saveBest')&&ps5Game.includes('sameLaneConflict'));
 const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
 assert.ok(mainTs.includes('ps5-modal')&&mainTs.includes('openPs5Game')&&mainTs.includes('ps5ClosingAt'));
 const neighborhoodTs=await readFile(path.join(root,'src/world/neighborhood.ts'),'utf8');
 assert.ok(neighborhoodTs.includes("addHotspot('ps5-game'"));
 const artisanTs=await readFile(path.join(root,'src/world/artisan-quarter.ts'),'utf8');
 assert.ok(artisanTs.includes('Suspended beeswax candle dipping wheel')&&artisanTs.includes('Alebrije carving and painting gallery')&&artisanTs.includes('Luthier workbench and molds')&&artisanTs.includes('pottery slip water bucket'));
 const craftTs=await readFile(path.join(root,'src/world/afterlife-craft.ts'),'utf8');
 assert.ok(craftTs.includes('Mask-making workshop · sculpted masks, pigments and drying line'));
});

