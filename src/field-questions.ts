import {gameById,projectGames,createProjectAdventure} from './project-games.mjs';
import {exhibitById,boneFacts} from './world-learning-data.mjs';
import type {World} from './world/runtime';
import './field-questions.css';

type Options={mount:HTMLElement;storage:Storage|null;model:ReturnType<typeof createProjectAdventure>;world:()=>World|undefined;prepare:()=>void;inspect:(id:string)=>void;show:(html:string)=>void;announce:(text:string)=>void;requirements?:()=>void};
const escape=(text:string)=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

/** Questions are found by walking to objects. Opening one never moves the camera. */
export function createFieldQuestions(options:Options){
  const prompt=document.createElement('button');prompt.id='field-discovery';prompt.hidden=true;options.mount.append(prompt);
  const card=document.createElement('section');card.id='field-question';card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','field-question-title');options.mount.append(card);
  let nearby='',active='',answered=false;
  let found=new Set<string>(),foundSaved=!!options.storage;
  try{const saved=JSON.parse(options.storage?.getItem('dia-found-questions-v1')||'[]');if(Array.isArray(saved))found=new Set(saved.filter(id=>!!gameById(id)));}catch{}
  function remember(id:string){if(found.has(id))return;found.add(id);try{options.storage?.setItem('dia-found-questions-v1',JSON.stringify([...found]));}catch{foundSaved=false;}}
  const kept=()=>projectGames.reduce((sum,g)=>sum+(options.model.completed.includes(g.id)?g.steps.length:options.model.round(g.id)+(options.model.ready(g.id)?1:0)),0);
  function close(focus=true){if(card.hidden)return;card.hidden=true;active='';options.world()?.setInteractionBlocked(false);if(focus&&nearby){prompt.hidden=false;prompt.focus({preventScroll:true});}}
  function open(id:string){
    if(!gameById(id)||!options.world())return;
    remember(id);options.prepare();options.model.start();
    if(options.model.ready(id)&&!options.model.completed.includes(id))options.model.nextStep(id);
    active=id;answered=false;prompt.hidden=true;options.world()?.setInteractionBlocked(true);render();
  }
  function render(message=''){
    const g=gameById(active)!;if(!g)return;const step=options.model.step(active)!,done=options.model.completed.includes(active);
    card.innerHTML=`<div class="field-heading"><span>${escape(exhibitById(active)?.name||g.name)}</span><button data-field-close aria-label="Close question and keep exploring">×</button></div><p class="field-kicker">A discovery on your journey · ${kept()} answers kept</p><h2 id="field-question-title" tabindex="-1">${escape(done?'A place you know':step.title)}</h2>${message?`<p class="field-feedback" role="status">${escape(message)}</p>`:''}${done?'<p>You have kept every answer at this place. Keep exploring the town.</p>':answered?'':`<p>${escape(step.question)}</p>${step.kind==='choice'?`<div class="field-answers">${step.choices.map((choice:string,i:number)=>`<button data-field-answer="${i}">${escape(choice)}</button>`).join('')}</div>`:step.kind==='bone'?`<label class="field-label">Choose the bone<select id="field-bone">${boneFacts.map((bone,i)=>`<option value="${i}">${bone[0]}</option>`).join('')}</select></label><button data-field-check class="field-check">Check answer</button>`:step.kind==='course'?`<p class="field-course">${options.model.course} of 6 route sections explored</p><button data-field-inspect class="field-check">Examine & walk the route</button><button data-field-check>Check the crossing</button>`:`<form id="field-journal">${(['contribution','learning','improvement']as const).map((key,i)=>`<label>${['What did you contribute?','What did you learn?','What would you improve?'][i]}<textarea name="${key}" required minlength="10" maxlength="4000" rows="2">${escape(options.model.journal[key])}</textarea></label>`).join('')}<button type="submit" class="field-check">Keep my reflection</button></form>`}`}${answered&&!done?'<button data-field-again class="field-check">Another question here</button>':''}<div class="field-footer"><button data-field-close class="field-continue">Keep exploring →</button><button data-field-inspect>Look for a clue</button></div>`;
    card.hidden=false;card.querySelector<HTMLElement>('#field-question-title')?.focus({preventScroll:true});
  }
  function answer(choice:number){
    if(!active||answered)return;
    const step=options.model.step(active)!,result=options.model.choose(active,choice);
    if(result==='correct'){
      const explanation=step.explanation;options.model.nextStep(active);answered=true;
      render('Discovery kept. '+explanation);options.announce('Discovery kept. You can keep exploring.');
    }else render(step.kind==='course'&&options.model.course<6?'Explore all six sections of the model route, then check again.':'Take another look at this place or open a clue. Try again whenever you are ready.');
  }
  card.addEventListener('click',event=>{
    const b=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;if(!b)return;
    if(b.hasAttribute('data-field-close'))close();
    else if(b.dataset.fieldAnswer!==undefined)answer(Number(b.dataset.fieldAnswer));
    else if(b.hasAttribute('data-field-check'))answer(options.model.step(active)?.kind==='bone'?Number(card.querySelector<HTMLSelectElement>('#field-bone')?.value):0);
    else if(b.hasAttribute('data-field-again')){answered=false;render();}
    else if(b.hasAttribute('data-field-inspect')){const id=active;close(false);options.inspect(id);}
  });
  card.addEventListener('submit',event=>{if(!(event.target instanceof HTMLFormElement))return;event.preventDefault();const data=new FormData(event.target);options.model.saveJournal({contribution:String(data.get('contribution')||''),learning:String(data.get('learning')||''),improvement:String(data.get('improvement')||'')});answer(0);});
  prompt.onclick=()=>open(nearby);
  document.addEventListener('keydown',event=>{
    if(event.key==='Tab'&&!card.hidden){const items=[...card.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,textarea,a[href]')];const first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===card.querySelector('h2'))){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
    else if(event.key==='Escape'&&!card.hidden){event.preventDefault();event.stopImmediatePropagation();close();}
    else if(event.key.toLowerCase()==='e'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.repeat&&card.hidden&&!prompt.hidden&&!(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,dialog,[contenteditable]'))){event.preventDefault();open(nearby);}
  },true);
  function notebook(){close(false);options.show(`<h2 id="drawer-title">Your discoveries</h2><p>${found.size} places found · ${kept()} answers kept. Explore the streets and homes to find more questions. Every place is available in any order.</p><div class="field-notebook">${projectGames.map(g=>`<article><strong>${found.has(g.id)?escape(exhibitById(g.id)?.name||g.name):'An undiscovered place'}</strong><p>${found.has(g.id)?`${options.model.completed.includes(g.id)?g.steps.length:options.model.round(g.id)} of ${g.steps.length} answers kept`:'Look for a glowing question marker on your journey.'}</p></article>`).join('')}</div><p class="source-note">${options.model.saved&&foundSaved?'Your progress is saved in this browser. You can leave any question and return later.':'Saving is unavailable. Progress is kept for this visit only; export it before leaving.'}</p><button data-field-export class="primary-button">Export my discoveries</button><p class="source-note">Exports include answers and journal notes.</p><button data-field-requirements class="text-link">Project tasks & files →</button>`);}
  document.addEventListener('click',event=>{if(event.target instanceof Element&&event.target.closest('[data-field-requirements]')){options.requirements?.();return;}if(!(event.target instanceof Element)||!event.target.closest('[data-field-export]'))return;
    const blob=new Blob([JSON.stringify({progress:JSON.parse(options.model.export()),found:[...found]},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='dia-de-muertos-discoveries.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  return {open,close,notebook,get found(){return [...found];},get active(){return !card.hidden;},update(cue:{id:string;name:string}|null,blocked:boolean){
    if(!card.hidden){prompt.hidden=true;return;}
    if(blocked||!cue){prompt.hidden=true;nearby='';return;}
    if(nearby!==cue.id||prompt.hidden){nearby=cue.id;prompt.textContent=`? ${options.model.completed.includes(cue.id)?'Revisit':'A question here'} · ${cue.name}`;prompt.setAttribute('aria-label',`Discover a question at ${cue.name}. Press E or select this button.`);prompt.hidden=false;}
  }};
}
