import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {graphSegments} from '../src/learning-trail.mjs';
import {routeFunctions,routePoints,routeVertices,routeGraphSVG} from '../src/academics/route-graph.mjs';
import {timeline,causeEffect,bones,joints,embalming,storyboard,frenchVocabulary,cdSpec,storyElements,sources,groupRoster} from '../src/academics/data.mjs';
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

test('the story is complete, matches the journey, and pages cleanly',()=>{
 assert.ok(storyWordCount>=900&&storyWordCount<=1500);
 assert.equal(storyPages.length,storyParts.length);
 const text=storyParts.map(p=>p.text).join(' ');
 for(const word of ['Lucía','Abuela Rosa','ofrenda','marigold','lantern','bridge','terrace','papel picado','pan de muerto','alebrije','Elena','Marisol','Inés','Mateo'])assert.ok(text.includes(word),`story mentions ${word}`);
 assert.ok(storyParts[0].text.includes('frame')&&storyParts.at(-1).text.includes('frame'),'the frame opens and closes the story');
 const names=storyElements.map(e=>e[0]);
 for(const n of ['Characters','Setting','Point of view','Conflict','Climax','Resolution'])assert.ok(names.includes(n));
 assert.ok(storyTitle.length>5);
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

test('the live team guide covers the subjects, assigns roster slots, and stays within three minutes',()=>{
 assert.ok(guideSections.length>=8);
 for(const id of ['math','english','social','french','ict','science'])assert.ok(guideSections.some(s=>s.subject===id),`${id} has a checkpoint`);
 assert.match(guideSections.find(s=>s.id==='languages').script,/a French and a German animated TV interview/,'the language stop covers both Step 4 interviews');
 for(const s of guideSections){assert.ok(s.slot>=1&&s.slot<=speakerSlots);assert.ok(s.script.length>120&&s.points.length&&s.qa.length);assert.ok(s.seconds>=15);assert.ok(['living','dead'].includes(s.target.realm));}
 assert.equal(totalSeconds(),guideSections.reduce((n,s)=>n+s.seconds,0));assert.equal(totalSeconds(),165);
 assert.equal(paces.length,1);assert.ok(totalSeconds()<=180,'the live presentation remains under the school maximum');
 assert.ok(guideSections.every(s=>s.target.realm==='living'),'the academic presentation stays in the Day of the Dead town');
});

test('the public team guide uses the corrected seven speaker slots and language assignments',()=>{
 assert.deepEqual(groupRoster.map(person=>[person.name,person.language]),[
  ['Ahmad Rami','French'],['Kareem Hazem','French'],['Kareem Mokhless','German'],['Malek Wessam','German'],
  ['Maya Tamer','French'],['Sara Kadry','French'],['Omar Hani','French'],
 ]);
 const byId=Object.fromEntries(classroomRoute.map(stop=>[stop.id,stop.speaker]));
 assert.equal(byId.culture,'Kareem Hazem');assert.equal(byId.story,'Ahmad Rami');assert.equal(byId.design,'Malek Wessam');
 assert.equal(byId.math,'Kareem Mokhless');assert.equal(byId.chemistry,'Maya Tamer');assert.equal(byId.rhetoric,'Sara Kadry');
 for(const section of guideSections){
  const person=groupRoster[section.slot-1];
  assert.ok(person,`${section.id} has a real roster slot`);
 }
 assert.equal(guideSections.find(section=>section.id==='welcome').slot,1);
 assert.equal(guideSections.find(section=>section.id==='social').slot,2);
 assert.equal(guideSections.find(section=>section.id==='ict').slot,4);
 assert.equal(groupRoster[guideSections.find(section=>section.id==='languages').slot-1].language,'German');
 assert.equal(guideSections.find(section=>section.id==='languages').slot,4,'the bilingual interview demonstration belongs to the French/German track');
 assert.equal(guideSections.find(section=>section.id==='rhetoric').slot,6);
 assert.equal(guideSections.find(section=>section.id==='science').slot,5);
 assert.equal(guideSections.find(section=>section.id==='closing').slot,7);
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

test('download-only school rows never render a broken print-view destination',async()=>{
 const docs=await read('src/academics/documents.ts');
 const panels=await read('src/academics/panels.ts');
 const printPage=await read('src/academics/print-page.ts');
 assert.match(panels,/\$\{d\.print\?`<a class="hub-btn" href="\/documents\.html\?doc=\$\{d\.print\}"/);
 assert.match(printPage,/\$\{d\.print\?`<a class="is-primary" href="\/documents\.html\?doc=\$\{encodeURIComponent\(d\.print\)\}"/);
 assert.doesNotMatch(panels,/doc=undefined/);assert.doesNotMatch(printPage,/doc=undefined/);
 assert.match(docs,/id:'promo'[\s\S]*?files:[\s\S]*?group-recording-pack\.pdf/);
});

test('the menu offers three experiences, six subjects and the presentation resources',async()=>{
 const menu=await read('src/academics/site-menu.ts');
 for(const label of ['Academic 3D Journey','Presenter journey','Free roam','Read','Mathematics','English Language Arts','Social Studies','French','ICT','Biology &amp; Chemistry','Presentation Mode','Project Documents','Settings'])assert.ok(menu.includes(label)||menu.includes(label.replace('&amp;','&')),label);
 assert.ok(menu.includes("aria-expanded")&&menu.includes('smb-lines'));
});
