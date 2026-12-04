import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {graphSegments} from '../src/learning-trail.mjs';
import {routeFunctions,routePoints,routeVertices,routeGraphSVG} from '../src/academics/route-graph.mjs';
import {timeline,causeEffect,bones,joints,embalming,storyboard,frenchVocabulary,cdSpec,storyElements,sources} from '../src/academics/data.mjs';
import {storyPages,storyParts,storyWordCount,storyTitle} from '../src/story-pages.mjs';
import {guideSections,speakerSlots,totalSeconds,paces} from '../src/academics/guide-data.mjs';
import {classroomRoute} from '../src/academics/classroom-route.mjs';
import {skeletonSVG} from '../src/academics/skeleton-svg.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>readFile(path.join(root,f),'utf8');
/** Turns "y = −0.5(x − 6)² + 4" into a function, so the printed equation itself is what gets tested. */
function parse(equation){
 const js=equation.replace(/^y\s*=\s*/,'').replace(/−/g,'-').replace(/\s+/g,'').replace(/\(x([+-]\d+(?:\.\d+)?)\)²/g,'*(x$1)**2').replace(/(\d)x/g,'$1*x');
 return new Function('x',`return ${js};`);
}

test('the path uses at least three lines and three parabolas, each with an equation and a domain',()=>{
 assert.equal(routeFunctions.length,6);
 assert.ok(routeFunctions.filter(f=>f.kind==='line').length>=3);
 assert.ok(routeFunctions.filter(f=>f.kind==='parabola').length>=3);
 for(const f of routeFunctions){assert.match(f.equation,/^y = /);assert.match(f.domain,/^\d+ ≤ x ≤ \d+$/);assert.ok(f.work.length>=3,`f${f.id} shows its working`);}
});

test('every printed equation gives the same heights as the function the game walks',()=>{
 assert.equal(graphSegments.length,6);
 routeFunctions.forEach((f,i)=>{
  const game=graphSegments[i],printed=parse(f.equation),[lo,hi]=f.domain.match(/\d+/g).map(Number);
  assert.equal(game.equation.replace(/\s/g,''),f.equation.replace(/\s/g,''),`f${f.id} equation text matches the game`);
  assert.equal(lo,game.lo);assert.equal(hi,game.hi);
  assert.equal(game.kind,f.kind);
  for(let x=lo;x<=hi;x+=.25)assert.ok(Math.abs(printed(x)-game.at(x))<1e-9,`f${f.id}(${x})`);
  if(f.expanded){const expanded=new Function('x',`return ${f.expanded.replace(/^y\s*=\s*/,'').replace(/−/g,'-').replace(/\s+/g,'').replace(/(\d)x²/g,'$1*x**2').replace(/(\d)x/g,'$1*x')};`);for(let x=lo;x<=hi;x+=.5)assert.ok(Math.abs(expanded(x)-game.at(x))<1e-9,`f${f.id} standard form at ${x}`);}
 });
});

test('the path is continuous, covers 0 to 24 without gaps, and the stated ranges are right',()=>{
 assert.equal(graphSegments[0].lo,0);assert.equal(graphSegments.at(-1).hi,24);
 for(let i=0;i<5;i++){const a=graphSegments[i],b=graphSegments[i+1];assert.equal(a.hi,b.lo);assert.ok(Math.abs(a.at(a.hi)-b.at(b.lo))<1e-9,`join at x=${a.hi}`);}
 routePoints.forEach(([x,y])=>{const seg=graphSegments.find(s=>x>=s.lo&&x<=s.hi);assert.ok(Math.abs(seg.at(x)-y)<1e-9,`point (${x},${y})`);});
 routeVertices.forEach(([x,y])=>{const seg=graphSegments.find(s=>x>s.lo&&x<s.hi);assert.equal(seg.kind,'parabola');assert.ok(Math.abs(seg.at(x)-y)<1e-9);assert.ok(seg.at(x-.1)<y&&seg.at(x+.1)<y,'vertex is the highest point');});
 routeFunctions.forEach((f,i)=>{const [lo,hi]=f.range.match(/\d+/g).map(Number),s=graphSegments[i];let min=Infinity,max=-Infinity;for(let x=s.lo;x<=s.hi+1e-9;x+=.01){const y=s.at(x);min=Math.min(min,y);max=Math.max(max,y);}assert.ok(Math.abs(min-lo)<.01&&Math.abs(max-hi)<.01,`f${f.id} range ${f.range}`);});
 const svg=routeGraphSVG();assert.equal((svg.match(/data-piece=/g)||[]).length,6);assert.ok(svg.includes('(24,2)'));
});

test('the Social Studies timeline runs to 2021 with sources, and the diagram has causes and effects',()=>{
 const years=timeline.map(t=>t.year);
 assert.ok(years.includes('1972')&&years.includes('2008')&&years.includes('2020')&&years.at(-1)==='2021');
 assert.ok(timeline.length>=8);
 for(const t of timeline){assert.ok(t.text.length>60);if(t.source)assert.ok(sources[t.source]?.url.startsWith('https://'),`${t.year} cites a real source key`);}
 assert.ok(timeline.filter(t=>t.source).length>=timeline.length-1);
 assert.ok(causeEffect.causes.length>=3&&causeEffect.effects.length>=3&&causeEffect.blend.length===3);
});

test('the French storyboard covers every line of the interview',async()=>{
 const interviews=JSON.parse(await read('src/language-interviews.json'));
 const turns=interviews.fr.turns;assert.equal(turns.length,8);
 turns.forEach((t,i)=>{assert.equal(t.role,i%2?'tourist':'reporter');assert.ok(t.text&&t.translation);});
 const covered=new Set(storyboard.flatMap(s=>s.turns));for(let i=0;i<turns.length;i++)assert.ok(covered.has(i),`turn ${i+1} appears in the storyboard`);
 for(const s of storyboard)await access(path.join(root,'public/academics',s.image));
 assert.ok(frenchVocabulary.length>=15);
});

test('the CD cover spec has the brief’s dimensions and every required element',()=>{
 const px=mm=>Math.round(mm/25.4*cdSpec.ppi);
 assert.deepEqual(cdSpec.front.px,cdSpec.front.mm.map(px));assert.deepEqual(cdSpec.back.px,cdSpec.back.mm.map(px));
 const names=cdSpec.elements.map(e=>e[0]);
 for(const n of ['Title','Logo','Combined images','Summary','Sponsors','Barcode','Copyright'])assert.ok(names.includes(n));
 assert.ok(cdSpec.summary.length>100&&cdSpec.copyright.includes('©'));
});

test('the skeleton labels at least ten bones and explains joints and preservation concepts',()=>{
 assert.ok(bones.length>=10);assert.equal(new Set(bones.map(b=>b.id)).size,bones.length);
 const svg=skeletonSVG();for(const b of bones){assert.ok(svg.includes(`data-bone="${b.id}"`),`${b.name} is drawn`);assert.ok(svg.includes(`data-bone-label="${b.id}"`),`${b.name} is labelled`);}
 assert.deepEqual(joints.map(j=>j.id),['hinge','ball','pivot']);for(const j of joints)assert.ok(j.where&&j.move&&j.example);
 assert.deepEqual(embalming.materials.map(([role])=>role),['Preservatives','Antimicrobial agents','Moisture-regulating agents']);
 assert.equal(embalming.steps.length,4);
 assert.ok(embalming.materials.some(([,description])=>description.includes('Formaldehyde')));
 assert.match(embalming.note,/separate science topic/);
 assert.match(embalming.chemistry,/bond between protein chains/);
});

test('the team guide covers the subjects, assigns roster slots, and its timings add up',()=>{
 assert.equal(guideSections.length,12);
 for(const id of ['math','english','social','french','german','ict','science'])assert.ok(guideSections.some(s=>s.subject===id),`${id} has a checkpoint`);
 for(const s of guideSections){assert.ok(s.slot>=1&&s.slot<=speakerSlots);assert.ok(s.script.length>120&&s.points.length&&s.qa.length);assert.ok(s.seconds>=15);assert.ok(['living','dead'].includes(s.target.realm));assert.ok(s.pronounce?.length>=2,`${s.id} has pronunciation guidance`);}
 assert.equal(totalSeconds(),guideSections.reduce((n,s)=>n+s.seconds,0));assert.equal(totalSeconds(),300);assert.equal(totalSeconds(0.6),180);
 assert.equal(paces.length,3);
 assert.ok(guideSections.findIndex(s=>s.target.realm==='dead')>guideSections.findIndex(s=>s.id==='crossing'),'the Afterlife comes after the crossing');
 for(const [i,s] of guideSections.entries()){if(i<guideSections.length-1)assert.ok(s.transition,`${s.id} hands over`);else assert.equal(s.transition,'');}
});

test('every checkpoint and subject points at a real place in the world',async()=>{
 const {stops}=await import('../src/world/journey.mjs');const {afterlifeStopOrder}=await import('../src/afterlife-journey.mjs');
 const ids=new Set(stops.map(s=>s.id));
 for(const s of guideSections){if(s.target.realm==='living')assert.ok(ids.has(s.target.id),s.target.id);else assert.ok(afterlifeStopOrder.includes(s.target.id),s.target.id);}
 const pages=await read('src/academics/subject-pages.ts');
 for(const [,stop] of pages.matchAll(/stop:'([a-z-]+)'/g))assert.ok(ids.has(stop),stop);
 const progression=new Map(stops.map(s=>[s.id,s.progress]));
 let previous=0;
 for(const {stop} of classroomRoute){const position=progression.get(stop);assert.ok(position>=previous,stop+' follows the previous classroom stop');previous=position;}
});

test('every download offered on the site exists, and group tasks are not presented as finished',async()=>{
 const pages=await read('src/academics/subject-pages.ts'),docs=await read('src/academics/documents.ts');
 const files=new Set([...pages.matchAll(/'([\w-]+\.(?:pdf|docx|png))'/g),...docs.matchAll(/'([\w-]+\.(?:pdf|docx|png|ora))'/g)].map(m=>m[1]));
 assert.ok(files.size>=9);
 for(const f of files)await access(path.join(root,'public/project',f));
 for(const f of ['cd-front.ora','cd-back.ora'])await access(path.join(root,'public/project',f));
 assert.match(docs,/Still|groupTasks/);assert.doesNotMatch(docs,/groupTasks[^;]*✓/s);
});

test('the build keeps the OpenRaster downloads it offers online',async()=>{
 // The CD-case layered files are offered as downloads on the site, so the build
 // must ship them in dist/ instead of stripping them out of the bundle.
 const build=JSON.parse(await read('package.json')).scripts.build||'';
 assert.doesNotMatch(build,/clean-ora/,'build must not strip the .ora downloads offered by the site');
 assert.ok(!existsSync(path.join(root,'tools','clean-ora-dist.mjs')),'the ora-stripping build step must stay removed');
});

test('the menu offers three experiences, six subjects and the presentation resources',async()=>{
 const menu=await read('src/academics/site-menu.ts');
 for(const label of ['Academic 3D Journey','Presenter journey','Free roam','Read','Mathematics','English Language Arts','Social Studies','French','ICT','Biology &amp; Chemistry','Presentation Mode','Project Documents','Settings'])assert.ok(menu.includes(label)||menu.includes(label.replace('&amp;','&')),label);
 assert.ok(menu.includes("aria-expanded")&&menu.includes('smb-lines'));
});

test('CD dimensions are quoted consistently on every on-screen surface',async()=>{
 const readText=async f=>readFile(path.join(root,f),'utf8');
 const [main,game,docs,lessons,subjects,notes]=await Promise.all([
  readText('src/main.ts'),readText('src/game-page.ts'),readText('src/academics/documents.ts'),
  readText('src/academics/classroom.lessons.ts'),readText('src/academics/subject-pages.ts'),readText('src/presentation-notes.ts'),
 ]);
 const front=`${cdSpec.front.mm.join(' × ')} mm`,back=`${cdSpec.back.mm.join(' × ')} mm`;
 assert.equal(front,'120 × 120 mm');assert.equal(back,'150 × 118 mm');
 for(const [name,text] of [['main',main],['game page',game],['documents',docs],['lessons',lessons],['subject pages',subjects],['presentation notes',notes]]){
  assert.ok(text.includes(front),`${name} quotes the ${front} front`);
  assert.ok(text.includes(back),`${name} quotes the ${back} back`);
 }
 assert.ok(main.includes(`Back Inlay &amp; Spines · ${back}`));
 assert.ok(!main.includes('151 × 118 mm'),'the CD modal does not use the old 151 mm back width');
 assert.ok(game.includes(`Back Cover (${back}`));
});

test('Academic Tour launches the DDE 6 bridge drive while the separate maths rally remains available',async()=>{
 const [main,rallyHtml,rallyTs]=await Promise.all([
  readFile(path.join(root,'src/main.ts'),'utf8'),
  readFile(path.join(root,'maths-rally.html'),'utf8'),
  readFile(path.join(root,'src/mathsrally/main.ts'),'utf8'),
 ]);
 assert.ok(main.includes("openAcademicTourDde6($('#playroom-cd-chip'))"));
 assert.ok(main.includes('openPs5Game(opener,true'));
 assert.ok(main.includes('DDE 6 is still waiting at the Playroom. Complete the bridge drive before continuing the Academic Tour.'));
 assert.ok(!main.includes('math-bridge-modal'),'the Academic Tour no longer wraps the separate maths rally in a modal');
 assert.ok(!main.includes('Walk f1'));
 assert.ok(!main.includes('Keep walking'));
 assert.ok(rallyHtml.includes('maths rally')||rallyTs.includes('maths rally'),'the standalone maths-rally route remains present');
 assert.ok(main.includes('DDE 6 Sunset Drive started. Use A / D or ← / → to steer, W / ↑ for nitro boost, S / ↓ to brake and Space to jump.')); 
 // textContent does not decode HTML entities, so runtime announcements must use literal Unicode.
 for(const [,text] of main.matchAll(/\.textContent\s*=\s*'([^']*)'/g)){
  assert.ok(!/&(?:[a-z]+|#\d+);/i.test(text),`runtime text contains a literal entity: ${text}`);
 }
 for(const [,text] of main.matchAll(/announce\('([^']*)'/g)){
  assert.ok(!/&(?:[a-z]+|#\d+);/i.test(text),`announcement contains a literal entity: ${text}`);
 }
 // The published controls match the keys the rally actually handles.
 assert.ok(rallyHtml.includes('W / ↑ accelerate · S / ↓ brake or reverse · A D / ← → steer · P pause'));
 assert.ok(rallyTs.includes('stop with S / ↓'));
 assert.ok(rallyHtml.includes('adds 1.5 seconds'));
});

test('Escape stays inert in the Academic Tour theater and closing-video dialogs',async()=>{
 const main=await readFile(path.join(root,'src/main.ts'),'utf8');
 const theater=main.match(/function openTheaterModal\(\)\{([\s\S]*?)\n\}/)?.[1]??'';
 const closing=main.match(/function openGroupVideoPlaceholder\(\)\{([\s\S]*?)\n\}/)?.[1]??'';
 assert.match(theater,/m\.oncancel=event=>\{event\.preventDefault\(\);announce\('Escape keeps the theater open\. Use Continue to advance the Academic Tour\.'\);\};/);
 assert.match(closing,/m\.oncancel=event=>\{event\.preventDefault\(\);announce\('Escape keeps the closing dialog open\. Choose End Academic Tour to finish\.'\);\};/);
 assert.match(main,/id="theater-close" aria-label="Continue to project video"/);
 assert.match(main,/id="video-placeholder-close" aria-label="End Academic Tour"/);
});

test('the maths game is named the maths rally consistently',async()=>{
 const files=['src/main.ts','src/game-page.ts','src/project-requirements.mjs','src/academics/panels.ts','src/academics/documents.ts','src/academics/guide-data.mjs','src/academics/math-evidence.mjs','src/video-mode.ts','maths-rally.html','music.html','game.html'];
 for(const file of files){
  const text=await readFile(path.join(root,file),'utf8');
  assert.ok(!/\bmath rally\b/i.test(text),`${file} uses the American "math rally"`);
  assert.ok(!text.includes('Driving Maths Game'),`${file} invents a "Driving Maths Game" destination`);
  assert.ok(!text.includes('math activity'),`${file} uses the vague "math activity"`);
 }
});
