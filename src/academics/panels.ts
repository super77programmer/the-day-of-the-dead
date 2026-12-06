import {CAST} from './cast.mjs';
import type {HubApi,PanelView} from './site-menu';
import {subjects,subjectById,subjectBodyHTML,downloadsHTML,bindSubjectInteractions,type Subject,type SubjectId} from './subject-pages';
import {groupRoster} from './data.mjs';
import {documents,groupTasks} from './documents';
import {requirementSteps,historyMilestones} from '../project-requirements.mjs';
export {subjectById};

let disposer:(()=>void)|null=null;
/** Bumped whenever a panel is torn down, so a team-guide import that resolves late cannot render into a closed or replaced panel. */
let renderTicket=0;
export function disposePanel(_root:HTMLElement){renderTicket++;disposer?.();disposer=null;}
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
const chrome=(title:string,kicker:string,body:string,cls='')=>`<div class="hp-shell ${cls}"><header class="hp-bar"><div><p class="hp-kicker">${kicker}</p><h1 id="hp-title" tabindex="-1">${title}</h1></div><button class="hub-btn hp-back" data-hp-close>← Back to the 3D world</button></header>${body}</div>`;

export function renderPanel(root:HTMLElement,view:PanelView,api:HubApi){
 disposePanel(root);const ticket=renderTicket;root.scrollTop=0;
 if(view.view==='read')renderRead(root,api,view.subject,view.section);
 else if(view.view==='exhibit')renderExhibit(root,api,view.subject);
 else if(view.view==='documents')renderDocuments(root,api);
 else if(view.view==='walkthrough')renderWalkthrough(root,api);
 else void import('./team-guide').then(m=>{if(ticket!==renderTicket)return;disposer=m.renderTeamGuide(root,api);});
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','hp-title');
}
 function common(root:HTMLElement,api:HubApi){
 root.onclick=ev=>{const t=ev.target instanceof Element?ev.target:null;if(!t)return;
  if(t.closest('[data-hp-close]')){void api.backToWorld();return;}
  if(t.closest('[data-open-studio]')){api.close();if(api.host.startCinematicStudio)api.host.startCinematicStudio();else api.host.videoMode?.();return;}
  const visit=t.closest<HTMLElement>('[data-visit-subject]');if(visit){void api.visitSubject(visit.dataset.visitSubject!);return;}
  const read=t.closest<HTMLElement>('[data-read-subject]');if(read){void api.open({view:'read',subject:read.dataset.readSubject!,section:read.dataset.section});return;}
 };
 bindSubjectInteractions(root);
 root.querySelector<HTMLElement>('#hp-title')?.focus({preventScroll:true});
}

/* ───────── Read ───────── */
type Hit={subject:Subject;id:string;title:string;snippet:string};
let index:{subject:Subject;id:string;title:string;text:string}[]|null=null;
function buildIndex(){if(index)return index;index=[];const holder=document.createElement('div');for(const s of subjects){holder.innerHTML=subjectBodyHTML(s.id);holder.querySelectorAll<HTMLElement>('.rd-section').forEach(sec=>index!.push({subject:s,id:sec.id,title:sec.dataset.title||'',text:(sec.textContent||'').replace(/\s+/g,' ')}));}return index;}
const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function searchSubjects(query:string):Hit[]{const words=fold(query).split(/\s+/).filter(w=>w.length>1);if(!words.length)return[];const hits:(Hit&{score:number})[]=[];for(const e of buildIndex()){const text=fold(e.text),title=fold(e.title);if(!words.every(w=>text.includes(w)))continue;const at=text.indexOf(words[0]),start=Math.max(0,at-60);const raw=e.text.slice(start,at+130);hits.push({subject:e.subject,id:e.id,title:e.title,snippet:(start>0?'…':'')+raw+'…',score:words.reduce((n,w)=>n+(title.includes(w)?5:0)+text.split(w).length-1,0)});}return hits.sort((a,b)=>b.score-a.score).slice(0,24);}

function renderRead(root:HTMLElement,api:HubApi,subjectId?:string,sectionId?:string){
 const requestedLang=subjectId==='french'||subjectId==='german'?subjectId:null;
 let current=subjectById(requestedLang?'languages':(subjectId||''))??null;
 root.innerHTML=chrome('Read','Complete reference · six subjects',`<div class="rd-layout"><aside class="rd-rail"><label class="rd-search"><span class="sr-only">Search every subject</span><input type="search" id="rd-search" placeholder="Search every subject…" autocomplete="off"></label><nav aria-label="Subjects"><button class="rd-tab" data-tab="">Overview</button>${subjects.map(s=>`<button class="rd-tab" data-tab="${s.id}"><span class="sm-glyph s-${s.id}" aria-hidden="true">${s.glyph}</span>${s.name}</button>`).join('')}</nav><button class="rd-culture hub-btn is-quiet" data-culture>Illustrated culture guide →</button></aside><div class="rd-main" id="rd-main" role="region" aria-label="Subject reference"></div></div>`,'is-read');
 const main=root.querySelector<HTMLElement>('#rd-main')!,search=root.querySelector<HTMLInputElement>('#rd-search')!;
 const tabs=()=>root.querySelectorAll<HTMLElement>('.rd-tab').forEach(t=>{const on=(t.dataset.tab||'')===(current?.id||'');t.classList.toggle('is-current',on);if(on)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});
 function overview(){main.innerHTML=`<div class="rd-hero"><img src="/academics/street.jpg" alt="A Mexican town street decorated for Día de Muertos" loading="lazy"><div><p class="hp-kicker">One world, six subjects</p><h2>Everything the project teaches, in one place</h2><p>Choose a subject to read the full explanation, see the diagrams and download the finished work. Each subject also has a place in the Academic 3D Journey, where you can see it inside the town.</p></div></div><div class="rd-cards">${subjects.map(s=>`<button class="rd-card s-${s.id}" data-tab="${s.id}"><span class="sm-glyph s-${s.id}" aria-hidden="true">${s.glyph}</span><h3>${s.name}</h3><p>${s.summary}</p><span class="rd-card-go">Read →</span></button>`).join('')}</div>`;}
 function show(s:Subject|null,section?:string,lang?:string|null){current=s;root.dataset.subject=s?.id||'';tabs();
  if(!s){overview();root.scrollTop=0;return;}
  const body=subjectBodyHTML(s.id as SubjectId);
  const optBadge=s.optional?'<span class="rd-optional-badge" aria-label="Optional archive">Optional · archive</span>':'';main.innerHTML=`<header class="rd-head s-${s.id}"><span class="sm-glyph s-${s.id}" aria-hidden="true">${s.glyph}</span><div><h2>${s.name}${optBadge}</h2><p>${s.summary}</p></div></header><div class="rd-meta"><div class="rd-where"><p class="hp-kicker">In the 3D world</p><p><b>${s.place}.</b> ${s.placeNote}</p><button class="hub-btn is-primary" data-visit-subject="${s.id}">Go to this exhibit</button></div><div><p class="hp-kicker">Key facts</p><ul class="rd-facts">${s.facts.map(f=>`<li>${f}</li>`).join('')}</ul></div><div><p class="hp-kicker">Downloads</p>${downloadsHTML(s)}</div></div><nav class="rd-toc" aria-label="On this page"></nav><div class="rd-body">${body}</div>`;
  const toc=main.querySelector<HTMLElement>('.rd-toc')!;toc.innerHTML='<span>On this page</span>'+[...main.querySelectorAll<HTMLElement>('.rd-section')].map(sec=>`<a href="#${sec.id}" data-jump="${sec.id}">${sec.dataset.title}</a>`).join('');
  bindSubjectInteractions(main);
  if(lang&&s.id==='languages'){main.querySelector<HTMLButtonElement>(`[data-fl="${lang}"]`)?.click();}
  if(section)jump(section);else root.scrollTop=0;
 }
 function jump(id:string){const el=main.querySelector<HTMLElement>('#'+CSS.escape(id));if(!el)return;el.querySelectorAll('details').forEach(d=>d.open=true);el.scrollIntoView({block:'start'});el.classList.add('is-found');setTimeout(()=>el.classList.remove('is-found'),2200);}
 function results(q:string){const hits=searchSubjects(q);current=null;tabs();main.innerHTML=`<div class="rd-results"><h2>${hits.length?`${hits.length} result${hits.length===1?'':'s'} for “${esc(q)}”`:`Nothing found for “${esc(q)}”`}</h2>${hits.length?'':'<p>Try a single word such as <i>parabola</i>, <i>ofrenda</i>, <i>femur</i> or <i>bougie</i>.</p>'}<ul>${hits.map(h=>`<li><button data-hit="${h.subject.id}" data-section="${h.id}"><span class="rd-hit-subject s-${h.subject.id}">${h.subject.short}</span><b>${esc(h.title)}</b><span>${esc(h.snippet)}</span></button></li>`).join('')}</ul></div>`;}
 let timer=0;search.oninput=()=>{clearTimeout(timer);timer=window.setTimeout(()=>{const q=search.value.trim();if(q.length>1)results(q);else show(current);},140);};
 common(root,api);
 const inherited=root.onclick!;
 root.onclick=ev=>{const t=ev.target instanceof Element?ev.target:null;if(!t)return;
  const tab=t.closest<HTMLElement>('[data-tab]');if(tab){search.value='';show(subjectById(tab.dataset.tab||'')??null);return;}
  const hit=t.closest<HTMLElement>('[data-hit]');if(hit){search.value='';show(subjectById(hit.dataset.hit!)!,hit.dataset.section);return;}
  const j=t.closest<HTMLElement>('[data-jump]');if(j){ev.preventDefault();jump(j.dataset.jump!);return;}
  if(t.closest('[data-culture]')){api.close();api.host.openCultureGuide();return;}
  inherited.call(root,ev);};
 show(current,sectionId,requestedLang);
}

/* ───────── Exhibit: the focused, in-world view of one subject ───────── */
const exhibitSections:Record<string,string[]>={
 math:['math-graph','math-equations','math-joins'],english:['english-story','english-elements'],social:['social-brochure','social-us','social-blend'],
 languages:['french-video','french-script','german-video','german-comic','german-script'],
 french:['french-video','french-script','french-storyboard'],german:['german-video','german-comic','german-script','german-task1'],ict:['ict-cover','ict-elements','ict-size'],science:['science-skeleton','science-joints','science-movement','science-embalming','science-process'],
};
const exhibitIntro:Record<string,string>={
 math:'Drive the 3D maths rally: clear the numbered domain gates, park at each glowing marker to read f(x), verify all five joins, then complete the final cross-check lap from (0, 0) to (24, 2).',
 english:'The ancient story book beside the ofrenda holds the story this whole journey tells.',
 social:'When entering the world, collect the Class 10E Group 2 invitation brochure and explore the US timeline and cultural blending.',
 languages:'Watch both captioned journalist–tourist interviews. The German comic is available separately.',
 french:'A journalist is interviewing a visitor by the stage. Watch, then read along.',
 german:`${CAST.malek} & ${CAST.karimMokhless}’s 8-panel comic “Eine Zitrone für Oma” pairs with the German report and Task Sheet 1.`,
 ict:'The 3D game CD & PS5 box live upstairs in the Playroom beside the console. Inspect the cover front and back.',
 science:'Beside the calaveras, a pavilion shows what a skeleton really is and how it moves.',
};
function renderExhibit(root:HTMLElement,api:HubApi,id:string){
 const s=subjectById(id);if(!s){renderRead(root,api);return;}
 root.dataset.subject=s.id;
 const holder=document.createElement('div');holder.innerHTML=subjectBodyHTML(s.id as SubjectId);
 const parts=exhibitSections[s.id].map(sec=>holder.querySelector('#'+sec)?.outerHTML||'').join('');
 const back=api.returnPlace();
 const play=s.id==='math'?'<div class="ex-play"><div><h3>Drive the rally</h3><p>Park at each glowing marker to read f(x). Clear the numbered domain gates, check all five joins and finish the cross-check lap to (24, 2). 2D fallback available without WebGL.</p></div><a class="hub-btn is-primary" href="/maths-rally.html" target="_blank" rel="noopener">Open maths rally &rarr;</a><a class="hub-btn" href="/math-bridge.html" target="_blank" rel="noopener">Open 2D Math Bridge (archive) &rarr;</a></div>':'';
 const exOpt=s.optional?'<span class="rd-optional-badge" aria-label="Optional archive">Optional · archive</span>':'';root.innerHTML=chrome(`${s.name}${exOpt}`,`Academic 3D Journey · ${s.place}`,`<div class="ex-layout s-${s.id}"><div class="ex-intro"><span class="sm-glyph s-${s.id}" aria-hidden="true">${s.glyph}</span><p>${exhibitIntro[s.id]}</p><div class="ex-actions"><button class="hub-btn" data-inspect="${s.study}">Inspect the 3D object</button><button class="hub-btn" data-read-subject="${s.id}">Full Read section</button>${back?`<button class="hub-btn is-quiet" data-return>← Back to ${back.name}</button>`:''}</div></div>${play}<div class="rd-body">${parts}</div><footer class="ex-foot"><div><p class="hp-kicker">Take it with you</p>${downloadsHTML(s)}</div></footer></div>`,'is-exhibit');
 common(root,api);
 const inherited=root.onclick!
 root.onclick=ev=>{const t=ev.target instanceof Element?ev.target:null;if(!t)return;
  const inspect=t.closest<HTMLElement>('[data-inspect]');if(inspect){const study=inspect.dataset.inspect!;api.close();void api.host.showWorld().then(ok=>{if(ok)api.host.inspect(study);});return;}
  if(t.closest('[data-return]')){const place=api.returnPlace();api.close();if(place)void api.goToPlace(place);return;}
  inherited.call(root,ev);};
}

/* ───────── Project documents ───────── */
function renderDocuments(root:HTMLElement,api:HubApi){
 const rosterHTML=`<section class="doc-roster"><h2>Group 2 · Class 10E &amp; Language Tracks</h2><p>Foreign language split: <b>${CAST.malek}</b> and <b>${CAST.karimMokhless}</b> are in <b>German</b>; <b>${CAST.ahmad}</b>, <b>${CAST.karimHazem}</b>, <b>${CAST.omar}</b>, <b>${CAST.maya}</b>, and <b>${CAST.sara}</b> are in <b>French</b>.</p><ul>${groupRoster.map((m:{name:string;language:string;role:string})=>`<li><b>${esc(m.name)}</b><span class="doc-lang-tag is-${m.language.toLowerCase()}">${esc(m.language)}</span><small>${esc(m.role)}</small></li>`).join('')}</ul></section>`;
 root.innerHTML=chrome('Project Documents','Downloads and printable copies',`<div class="doc-layout"><p class="doc-lead">Every finished piece of work can be downloaded on its own. “Print view” opens a clean page sized for paper.</p>${rosterHTML}<div class="doc-grid">${documents.map(d=>`<article class="doc-card s-${d.subject}"><p class="hp-kicker">${d.subjectName}</p><h3>${d.title}</h3><p>${d.note}</p><div class="doc-actions">${d.files.map(([label,f])=>`<a class="hub-btn is-primary" href="/project/${f}" download>${label} ↓</a>`).join('')}${d.print?`<a class="hub-btn" href="/documents.html?doc=${d.print}" target="_blank" rel="noreferrer">Print view</a>`:''}${d.id==='promo'||d.id==='video-script'?'<button class="hub-btn" data-open-studio>▸ Open Studio</button>':''}${d.read?`<button class="hub-btn is-quiet" data-read-subject="${d.subject}">Read</button>`:''}</div></article>`).join('')}</div><section class="doc-todo"><h2>School hand-in checklist</h2><p>Use this list to check your group and individual submissions in Google Classroom. These belong to the group itself and are never marked complete automatically.</p><ul>${groupTasks.map(t=>`<li><span aria-hidden="true">☐</span><div><b>${t[0]}</b><span>${t[1]}</span></div></li>`).join('')}</ul></section></div>`,'is-documents');
 common(root,api);
}

/* ───────── Group Task Sheet (walkthrough) ───────── */
function renderWalkthrough(root:HTMLElement,api:HubApi){
 const steps=requirementSteps.map(raw=>{
  const step=raw as unknown as {step:string;title:string;checks:string[];files:[string,string][];remaining:string;optional?:boolean};
  const label=step.step==='End product'?'End product':`Step ${step.step}`;
  const stepOpt=step.optional?'<span class="rd-optional-badge" aria-label="Optional archive">Optional · archive</span>':'';
  return `<section class="requirement-step${step.optional?' is-optional':''}"><p class="requirement-number">${label}</p><h3>${esc(step.title)}${stepOpt}</h3><ul>${step.checks.map(c=>`<li>${esc(c)}</li>`).join('')}</ul><p class="source-note"><span aria-hidden="true">☐</span> ${esc(step.remaining)}</p><p>${step.files.map(([name,f])=>`<a class="study-file" href="/project/${f}" target="_blank" rel="noreferrer">${esc(name)} ↗</a>`).join(' ')}</p></section>`;
 }).join('');
 const timeline=`<h3>A checked public-history timeline</h3><p class="source-note">Early public arts events in Los Angeles and San Francisco date to 1972. No single first-ever US observance is asserted.</p><ol class="requirement-timeline">${historyMilestones.map(item=>`<li><strong>${item.year} · ${esc(item.title)}</strong><p>${esc(item.text)}</p><a href="${item.source}" target="_blank" rel="noreferrer">Source ↗</a></li>`).join('')}</ol>`;
 const todo=`<section class="doc-todo"><h2>Still for the group to do</h2><p>These need the group itself. The website cannot complete them and does not mark them as done.</p><ul>${groupTasks.map(t=>`<li><span aria-hidden="true">☐</span><div><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div></li>`).join('')}</ul></section>`;
 root.innerHTML=chrome('Group Task Sheet','Semester project · eight steps',`<div class="doc-layout"><p class="doc-lead">Every step lists what to check, the files to hand in, and what still belongs to your group. Nothing here is marked complete — the group does that work.</p><div class="requirements-list">${steps}</div>${timeline}${todo}</div>`,'is-walkthrough');
 common(root,api);
}
