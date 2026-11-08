import {createLearningTrail,trailTasks,trailScenes,graphSegments} from './learning-trail.mjs';
import './learning-trail.css';

type Options={mount:HTMLElement;content:HTMLElement;storage:Storage|null;show:(html:string)=>void;visit:(id:string)=>void;arrival:()=>string|null;isOpen:()=>boolean;reading:()=>boolean;entries:HTMLButtonElement[];levels:(active:boolean,states:{id:string;state:string}[])=>void;finish:()=>void;leave:()=>void;announce:(text:string)=>void;study?:(id:string)=>void};
/** Optional field notebook, attached to the existing town and its native drawer. */
export function createLearningTrailUI(options:Options){
 const model=createLearningTrail(options.storage);
 const hud=document.createElement('button');hud.className='trail-hud';hud.id='trail-notebook';hud.hidden=true;options.mount.append(hud);
 const arrival=document.createElement('button');arrival.id='level-arrival';arrival.className='level-arrival';arrival.hidden=true;options.mount.append(arrival);
 let selected='',animation=0,nearby='';
 const point=(x:number,y:number)=>`${18+x*18.5},${120-y*21}`;
 function focusPanel(){const heading=options.content.querySelector<HTMLElement>('#drawer-title');if(heading){const dialog=options.content.closest('dialog');if(dialog)dialog.scrollTop=0;heading.tabIndex=-1;heading.focus({preventScroll:true});}}
 function refresh(){
  const next=model.next();options.levels(model.active,model.levels);arrival.hidden=true;hud.hidden=!model.active;hud.innerHTML=`<span>Levels<small>${next?`Level ${trailTasks.indexOf(next)+1}: ${next.place}`:'All six levels complete'}</small></span><span>${model.count} / 6 ${model.count===6?'✓':'✿'}</span>`;hud.setAttribute('aria-label',`Open your learning trail, ${model.count} of 6 discoveries complete${next?`. Next: ${next.title}`:''}`);
  for(const entry of options.entries){if(entry.firstChild)entry.firstChild.textContent=(model.active||model.hasProgress)?(model.count===6?'Revisit your level journey ':`Continue to level ${trailTasks.indexOf(model.next()!)+1} · ${model.count}/6 `):'Begin the six levels ';}
 }
 function scene(id:string){const context=trailScenes[id as keyof typeof trailScenes];return context?`<div class="trail-scene"><p class="trail-scene-label">A moment in the imagined town</p><p>${context.text}</p></div>`:'';}
 function clue(id:string){const context=trailScenes[id as keyof typeof trailScenes];return context?`<details class="trail-clue"><summary>Look for a clue</summary><p>${context.hint}</p></details>`:'';}
 function graph(){
  const end=model.traced?graphSegments[model.traced-1]:null,x=end?.hi??0,y=end?.at(x)??0;
  return `<figure class="trail-graph"><svg viewBox="0 0 480 146" role="img" aria-label="Six connected graph pieces: three straight lines and three downward-opening parabolas, from zero zero to twenty-four two."><path d="M18 12V120H466" fill="none" stroke="#c5b295"/>${[4,8,12,16,20,24].map(n=>`<text x="${18+n*18.5}" y="139" text-anchor="middle" font-size="12" fill="#725445">${n}</text>`).join('')}${[2,4].map(n=>`<text x="2" y="${124-n*21}" font-size="12" fill="#725445">${n}</text>`).join('')}${graphSegments.map(s=>`<polyline points="${Array.from({length:41},(_,i)=>{const x=s.lo+(s.hi-s.lo)*i/40;return point(x,s.at(x));}).join(' ')}" fill="none" stroke="${s.kind==='line'?'#b97624':'#a33e65'}" stroke-width="3"/>`).join('')}<circle id="trail-traveller" cx="${18+x*18.5}" cy="${120-y*21}" r="5" fill="#355c54" stroke="#fff8e9" stroke-width="2"/></svg><figcaption>Three lines in gold. Three parabolas in rose. Coordinates are model units. These same functions drive Elena’s raised 3D course at the procession exhibit.</figcaption><p id="trail-equation" class="trail-equation">${end?`${end.equation}<br>${end.lo} ≤ x ≤ ${end.hi}`:'Start at (0, 0). Trace each piece to see its equation and domain.'}</p><button type="button" data-trail-trace ${model.traced===6?'disabled':''}>${model.traced===6?'Six pieces traced ✓':`Trace piece ${model.traced+1} of 6`}</button><details><summary>Equations &amp; domains</summary><ol class="trail-equations">${graphSegments.map(s=>`<li>${s.equation}<br>${s.lo} ≤ x ≤ ${s.hi}</li>`).join('')}</ol></details></figure>`;
 }
 function open(id?:string){
  animation++;selected=id??'';
  const task=trailTasks.find(t=>t.id===selected);
  const summary=`${model.count} of 6 discoveries complete. Levels unlock in order. ${model.saved?'Your trail stays in this browser.':'Progress is available for this visit; this browser could not save it.'}`;
  let html=`<div data-learning-trail>${task?`<p class="trail-level-label">Level ${trailTasks.indexOf(task)+1} / 6 · ${task.place}</p>`:''}<h2 id="drawer-title">${task?task.title:'Follow a story. Keep a discovery.'}</h2><p class="trail-summary">${summary}</p>`;
  if(task){
   html+='<button class="trail-back" data-trail-back>← Your trail</button>';
   if(!model.unlocked(task.id)){const next=model.next()!;html+=`<div class="trail-locked"><p>This level unlocks after the earlier levels.</p><p>Continue with Level ${trailTasks.indexOf(next)+1}: ${next.title}.</p><button class="primary-button" data-trail-resume="${next.id}">Go to your current level →</button></div>`;}
   else if(!model.visited(task.id))html+=options.reading()?`${scene(task.id)}<p>Read the scene, then try its discovery. Take your time; the trail has no timer.</p><button class="primary-button" data-trail-read="${task.id}">Ready to discover →</button>`:`<p>Visit ${task.place.toLowerCase()} to look around and unlock this discovery. Take your time; the trail has no timer.</p><button class="primary-button" data-trail-visit="${task.id}">Visit this place →</button>`;
   else if(model.completed(task.id))html+=`<div class="trail-complete"><p>✿ Discovery kept. Level complete.</p><p>${task.explanation}</p></div>${task.id==='plaza'?graph():''}${source(task.source)}<div class="trail-actions"><button class="primary-button" data-trail-next>${model.count===6?'See your completed trail':'Next level →'}</button><button class="text-link" ${options.reading()?`data-trail-reread="${task.id}"`:`data-trail-visit="${task.id}"`}>${options.reading()?'Read the scene again':'Visit again'}</button></div>`;
   else html+=`${options.reading()?scene(task.id):''}${task.id==='plaza'?graph():''}<form id="trail-question-form" class="trail-form"><fieldset class="trail-question"><legend>${task.question}</legend>${task.choices.map((c,i)=>`<label class="trail-choice"><input type="radio" name="trail-choice" value="${i}" required><span>${c}</span></label>`).join('')}</fieldset>${clue(task.id)}<button class="primary-button" type="submit">Keep this discovery ✿</button><p class="trail-feedback" role="status" id="trail-feedback"></p></form>${source(task.source)}`;
  }else{
   const next=model.next();
   html+=`<p>Six small discoveries through the town: offerings, a route puzzle, flowers, food, movement and respectful remembrance. ${options.reading()?'Read each imagined scene and keep your discoveries here.':'Explore freely, then open your notebook when you are ready.'}</p>${model.count===6?`<div class="trail-complete"><p>✿ Your trail is complete.</p><p>You explored, checked six ideas and traced a six-function path. All six levels are complete.</p></div>${!options.reading()?'<button class="primary-button" data-trail-finish>Release a lantern &amp; finish →</button>':''}`:`<div class="trail-next"><p class="trail-scene-label">Your next level</p><strong>Level ${trailTasks.indexOf(next!)+1}: ${next!.title}</strong><p>${next!.place}</p><button class="primary-button" data-trail-resume="${next!.id}">Continue your trail →</button></div>`}<div class="trail-cards">${trailTasks.map((t,i)=>`<button class="trail-card" data-trail-open="${t.id}" data-complete="${model.completed(t.id)}" data-level-state="${model.levels[i].state}"${next?.id===t.id?' aria-current="step"':''}><span aria-hidden="true">${model.completed(t.id)?'✿':String(i+1).padStart(2,'0')}</span><span><strong>${t.title}</strong><small>${t.place}</small></span><span class="trail-state">${model.completed(t.id)?'Complete':!model.unlocked(t.id)?'Locked':model.visited(t.id)?'Ready to begin':options.reading()?'Read to begin':'Find this level'}</span></button>`).join('')}</div><p class="source-note">An optional learning game in this imagined town. It does not stand for every family or community. Restarting the trail clears only these discoveries, not your remembrance candle.</p><div class="trail-actions"><button class="text-link" data-trail-pause>Explore freely · keep progress</button></div><button class="trail-reset" data-trail-reset>Start a fresh learning trail</button>`;
  }
  options.show(html+'</div>');refresh();focusPanel();
 }
 function source(url:string|null){return url?`<p class="source-note"><a href="${url}" target="_blank" rel="noreferrer">Read the source ↗</a></p>`:'';}
 function start(){model.start();const arrived=options.arrival();if(arrived)model.visit(arrived);refresh();open(model.next()?.id);}
 function trace(button:HTMLButtonElement){
  if(!model.unlocked('plaza')||!model.visited('plaza')||model.traced===6)return;
  const s=graphSegments[model.traced],dot=options.content.querySelector<SVGCircleElement>('#trail-traveller'),label=options.content.querySelector<HTMLElement>('#trail-equation');
  if(!dot||!label)return;
  const token=++animation,start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1500;
  button.disabled=true;label.textContent=`${s.equation} · ${s.lo} ≤ x ≤ ${s.hi}`;
  function frame(now:number){
   if(token!==animation||!dot!.isConnected||!options.isOpen()||document.hidden){button.disabled=false;return;}
   const t=duration?Math.min(1,(now-start)/duration):1,x=s.lo+(s.hi-s.lo)*t;
   dot!.setAttribute('cx',String(18+x*18.5));dot!.setAttribute('cy',String(120-s.at(x)*21));
   if(t<1)requestAnimationFrame(frame);
   else{model.trace(s.id);button.disabled=model.traced===6;button.textContent=model.traced===6?'Six pieces traced ✓':`Trace piece ${model.traced+1} of 6`;if(model.traced===6)options.announce('All six route pieces traced. You can answer the route question.');}
  }
  requestAnimationFrame(frame);
 }
 hud.onclick=()=>open();
 arrival.onclick=()=>{if(nearby){if(options.study)options.study(nearby);else open(nearby);}};
 options.content.addEventListener('click',e=>{
  const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!button||!button.closest('[data-learning-trail]'))return;
  if(button.dataset.trailOpen)open(button.dataset.trailOpen);
  else if(button.dataset.trailResume)open(button.dataset.trailResume);
  else if(button.dataset.trailRead&&options.reading()){model.visit(button.dataset.trailRead);open(button.dataset.trailRead);}
  else if(button.dataset.trailReread&&options.reading()){const task=trailTasks.find(t=>t.id===button.dataset.trailReread);if(task){animation++;options.show(`<div data-learning-trail><h2 id="drawer-title">${task.title}</h2>${scene(task.id)}${source(task.source)}<button class="trail-back" data-trail-open="${task.id}">← Back to this discovery</button></div>`);focusPanel();}}
  else if(button.dataset.trailVisit&&model.unlocked(button.dataset.trailVisit))options.visit(button.dataset.trailVisit);
  else if(button.hasAttribute('data-trail-pause')){model.pause();refresh();options.leave();}
  else if(button.hasAttribute('data-trail-finish')&&model.count===6)options.finish();
  else if(button.hasAttribute('data-trail-back'))open();
  else if(button.hasAttribute('data-trail-next'))open(model.next()?.id);
  else if(button.hasAttribute('data-trail-reset')){model.restart();const arrived=options.arrival();if(arrived)model.visit(arrived);open();}
  else if(button.hasAttribute('data-trail-trace'))trace(button);
 });
 options.content.addEventListener('submit',e=>{
  if((e.target as HTMLElement).id!=='trail-question-form')return;e.preventDefault();
  const value=new FormData(e.target as HTMLFormElement).get('trail-choice');if(value===null)return;
  const result=model.answer(selected,Number(value)),feedback=options.content.querySelector<HTMLElement>('#trail-feedback');
  if(result==='correct'){open(selected);options.content.querySelector<HTMLElement>('.trail-complete')?.setAttribute('tabindex','-1');options.content.querySelector<HTMLElement>('.trail-complete')?.focus();options.announce(`Discovery kept. ${model.count} of 6 complete.`);}
  else if(feedback)feedback.textContent=result==='locked'?'Complete the earlier levels first.':result==='trace'?'Trace all six pieces above, then check your answer.':result==='visit'?'Explore this scene first to unlock the discovery.':'Take another look and try again. Open the clue if you need a hand. There is no penalty.';
 });
 refresh();
 return {start,open,worldTrace(piece:number){if(model.active&&model.unlocked('plaza')){model.visit('plaza');if(model.trace(piece)){refresh();options.announce(`3D course: ${model.traced} of 6 pieces walked.`);}}},worldAnswer(id:string,choice:number){if(!model.active)return 'inactive';model.visit(id);const result=model.answer(id,choice);refresh();if(result==='correct')options.announce(`Discovery kept. ${model.count} of 6 complete.`);return result;},restart(){model.restart();refresh();},pause(){model.pause();refresh();},get active(){return model.active;},get count(){return model.count;},get nextId(){return model.next()?.id;},syncWorld(){options.levels(model.active,model.levels);},locate(cue:{id:string;distance:number}|null){
  const task=model.next();nearby='';
  if(!model.active||!task||!cue||cue.id!==task.id||cue.distance>2.8||options.reading()||options.isOpen()){if(!arrival.hidden)arrival.hidden=true;return;}
  if(model.visit(task.id)){refresh();options.announce(`You reached Level ${trailTasks.indexOf(task)+1}: ${task.title}.`);}
  nearby=task.id;if(arrival.hidden)arrival.hidden=false;if(arrival.dataset.level!==task.id){arrival.dataset.level=task.id;arrival.innerHTML=`<span>Level ${trailTasks.indexOf(task)+1} / 6 · ${task.place}</span><strong>Level ${trailTasks.indexOf(task)+1} · ${task.title} →</strong>`;}
 },arrive(id:string){if(model.visit(id)){refresh();options.announce(`A new discovery is ready in your learning trail: ${trailTasks.find(t=>t.id===id)?.title}.`);}}};
}
