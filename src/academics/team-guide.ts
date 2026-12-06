import {canonicalCastName,refreshCastCopy} from './cast.mjs';
import type {HubApi} from './site-menu';
import {guideSections,speakerSlots,paces,totalSeconds,filmingScriptShots} from './guide-data.mjs';
import {groupRoster} from './data.mjs';
import {createGuideTimer,guideElapsed,toggleGuideTimer,resetGuideTimer,markGuideSection,guideTimerSnapshot,applyGuideTimerSnapshot} from './guide-timer.mjs';

type Section=(typeof guideSections)[number];
type Saved={names:string[];slots:Record<string,number>;done:string[];lines:Record<string,string>;pace:string;current:number};
const KEY='dia-team-guide-v1';
const defaultGroup2Names=groupRoster.map((person:{name:string})=>person.name);
const blank=(withRoster=false):Saved=>({names:Array.from({length:speakerSlots},(_,i)=>withRoster?defaultGroup2Names[i]??'':''),slots:{},done:[],lines:{},pace:'standard',current:0});
function load():Saved{
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)||'null');
  if(raw&&Array.isArray(raw.names)){
   const names=blank().names.map((_,i)=>canonicalCastName(String(raw.names[i]||'').slice(0,40)));
   const originalLines=raw.lines&&typeof raw.lines==='object'?raw.lines:{};
   const lines=Object.fromEntries(Object.entries(originalLines).filter(([,v])=>typeof v==='string').map(([id,v])=>[id,refreshCastCopy(v as string)]));
   const saved={...blank(),...raw,names,lines};
   if(JSON.stringify(names)!==JSON.stringify(raw.names)||JSON.stringify(lines)!==JSON.stringify(originalLines)){
    try{localStorage.setItem(KEY,JSON.stringify(saved));}catch{/* still use migrated names */}
   }
   return saved;
  }
 }catch{/* start fresh */}
 return blank(true);
}
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
const clock=(s:number)=>`${s<0?'−':''}${Math.floor(Math.abs(s)/60)}:${String(Math.floor(Math.abs(s))%60).padStart(2,'0')}`;

/* The timer lives outside the panel so it keeps running while the group previews a scene.
   The presenter window owns it; the audience window follows broadcasts so both clocks agree. */
const timer=createGuideTimer();
const elapsed=()=>guideElapsed(timer,performance.now());
const isPresenterWindow=new URLSearchParams(location.search).has('presenter');
let state=load(),hud:HTMLElement|null=null,hudTick=0,api_:HubApi|null=null;
const channel=typeof BroadcastChannel==='undefined'?null:new BroadcastChannel('dia-team-guide');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{/* private browsing */}};
const scale=()=>Number(paces.find(p=>p[0]===state.pace)?.[2]??1);
const secondsFor=(s:Section)=>Math.round(s.seconds*scale());
const slotOf=(s:Section)=>state.slots[s.id]??s.slot;
const speaker=(s:Section)=>state.names[slotOf(s)-1]?.trim()||s.speaker||`Speaker ${slotOf(s)}`;
const linesOf=(s:Section)=>state.lines[s.id]??s.script;

async function preview(index:number){const s=guideSections[index],api=api_;if(isPresenterWindow){channel?.postMessage({type:'section',index,navigate:true});api?.host.announce('Sent to the main window.');return;}if(!api)return;api.close();const arrived=await api.goToPlace({realm:s.target.realm as 'living'|'dead',id:s.target.id,name:s.scene});if(!arrived){api.host.announce('You can keep presenting from the guide while 3D is unavailable.');await api.open({view:'guide'});return;}showHud();}
function go(index:number,navigate:boolean){state.current=Math.max(0,Math.min(guideSections.length-1,index));markGuideSection(timer,performance.now());save();broadcastTimer();channel?.postMessage({type:'section',index:state.current,navigate});}
channel?.addEventListener('message',ev=>{const d=ev.data;if(d?.type==='timer'&&typeof d.banked==='number'){if(isPresenterWindow)return;applyGuideTimerSnapshot(timer,d,performance.now());rerender?.();return;}if(d?.type==='section'&&typeof d.index==='number'){state=load();state.current=d.index;if(d.navigate&&!isPresenterWindow)void preview(d.index);else rerender?.();}});
let rerender:(()=>void)|null=null;

function showHud(){
 hud?.remove();hud=document.createElement('div');hud.className='guide-hud';hud.setAttribute('role','region');hud.setAttribute('aria-label','Presentation guide');document.body.append(hud);
 let open=false;
 const paint=()=>{if(!hud)return;const s=guideSections[state.current],next=guideSections[state.current+1],used=elapsed()-timer.sectionAt,left=secondsFor(s)-used;
  hud.innerHTML=`<div class="gh-row"><button class="gh-time${left<0?' is-over':''}" data-gh="timer" aria-label="${timer.running?'Pause':'Start'} timer">${timer.running?'II':'▶'} ${clock(elapsed())}</button><div class="gh-now"><b>${state.current+1}. ${esc(s.title)}</b><span>${esc(speaker(s))} · <span data-gh-left>${clock(left)}</span> left${next?` · next: ${esc(next.scene)}`:''}</span></div><button class="hub-btn" data-gh="lines" aria-expanded="${open}">${open?'Hide lines':'Lines'}</button><button class="hub-btn" data-gh="full" aria-label="Fullscreen">⛶</button><button class="hub-btn is-primary" data-gh="next"${next?'':' disabled'}>Next →</button><button class="hub-btn is-quiet" data-gh="guide">Guide</button><button class="gh-x" data-gh="close" aria-label="Hide the presentation bar">×</button></div>${open?`<div class="gh-lines"><p>${esc(linesOf(s))}</p>${s.subject?'<button type="button" class="hub-btn" data-gh="exhibit">Open project material</button>':''}${next?`<p class="gh-next">Next: ${esc(speaker(next))} · ${esc(next.scene)}</p>`:''}</div>`:''}`;};
  /* Tick text in place: never rebuild the controls while the teacher waits or reads. */
  const tickHud=()=>{if(!hud)return;const used=elapsed()-timer.sectionAt,l=secondsFor(guideSections[state.current])-used;
    const btn=hud.querySelector<HTMLElement>('.gh-time');if(btn){btn.classList.toggle('is-over',l<0);btn.innerHTML=`${timer.running?'II':'▶'} ${clock(elapsed())}`;btn.setAttribute('aria-label',`${timer.running?'Pause':'Start'} timer`);}
    const left=hud.querySelector<HTMLElement>('[data-gh-left]');if(left)left.textContent=clock(l);};
 hud.onclick=ev=>{const t=ev.target instanceof Element?ev.target.closest<HTMLElement>('[data-gh]'):null;if(!t)return;const a=t.dataset.gh;
  if(a==='timer')toggleTimer();else if(a==='lines')open=!open;else if(a==='close'){hideHud();return;}
  else if(a==='full'){const d=document;if(d.fullscreenElement)void d.exitFullscreen();else void d.documentElement.requestFullscreen?.().catch(()=>api_?.host.announce('Fullscreen is not available in this browser.'));return;}
  else if(a==='guide'){hideHud();void api_?.open({view:'guide'});return;}
  else if(a==='exhibit'){const subject=guideSections[state.current].subject;if(subject)void api_?.visitSubject(subject);return;}
  else if(a==='next'){const id=guideSections[state.current].id;if(!state.done.includes(id))state.done.push(id);go(state.current+1,false);void preview(state.current);return;}
  paint();};
 paint();clearInterval(hudTick);hudTick=window.setInterval(()=>{if(hud?.querySelector('.gh-lines:hover'))return;tickHud();},1000);
}
function hideHud(){clearInterval(hudTick);hud?.remove();hud=null;}
function toggleTimer(){toggleGuideTimer(timer,performance.now());broadcastTimer();}
function resetTimer(){resetGuideTimer(timer);broadcastTimer();}
function broadcastTimer(){channel?.postMessage(guideTimerSnapshot(timer,performance.now()));}

export function renderTeamGuide(root:HTMLElement,api:HubApi){
 api_=api;hideHud();state=load();
 root.innerHTML=`<div class="hp-shell is-guide"><header class="hp-bar"><div><p class="hp-kicker">Presentation Mode</p><h1 id="hp-title" tabindex="-1">Presenter journey</h1></div><div class="tg-bar-actions"><button class="hub-btn is-primary" data-tg="start">Start presentation</button><button class="hub-btn" data-tg="window">Open presenter window</button><button class="hub-btn" data-tg="print">Print script</button><button class="hub-btn hp-back" data-hp-close>← Back to the 3D world</button></div></header><div class="tg-layout"><aside class="tg-side"></aside><div class="tg-main" role="region" aria-label="Presenter section"></div></div></div>`;
 const side=root.querySelector<HTMLElement>('.tg-side')!,main=root.querySelector<HTMLElement>('.tg-main')!;
 const paintSide=()=>{const total=totalSeconds(scale());
  side.innerHTML=`<section class="tg-timer"><p class="tg-clock" data-clock>${clock(elapsed())}</p><p class="tg-of">of ${clock(total)} planned</p><div class="tg-timer-actions"><button class="hub-btn is-primary" data-tg="timer">${timer.running?'Pause':'Start'}</button><button class="hub-btn" data-tg="reset">Reset</button></div><label class="tg-pace">Length<select data-tg-pace>${paces.map(p=>`<option value="${p[0]}"${p[0]===state.pace?' selected':''}>${p[1]}</option>`).join('')}</select></label></section>
  <nav class="tg-steps" aria-label="Checkpoints"><ol>${guideSections.map((s,i)=>`<li class="${i===state.current?'is-current ':''}${state.done.includes(s.id)?'is-done':''}"><button data-tg-go="${i}"${i===state.current?' aria-current="step"':''}><span class="tg-n">${state.done.includes(s.id)?'✓':i+1}</span><span><b>${esc(s.title)}</b><small>${esc(speaker(s))} · ${clock(secondsFor(s))}</small></span></button></li>`).join('')}</ol></nav>
  <details class="tg-names"><summary>Speaker names</summary><p>Type the group’s names. They are saved on this device only, so nobody else sees them.</p>${state.names.map((n,i)=>`<label>Speaker ${i+1}<input data-tg-name="${i}" value="${esc(n)}" maxlength="40" placeholder="Name" autocomplete="off"></label>`).join('')}<button class="hub-btn is-quiet" data-tg="clear">Clear names and progress</button></details>`;};
 const paintMain=()=>{const s=guideSections[state.current],next=guideSections[state.current+1],done=state.done.includes(s.id),edited=state.lines[s.id]!==undefined;
  const cue=filmingScriptShots.find(f=>f.sectionId===s.id);
  main.innerHTML=`<article class="tg-card"><header><p class="hp-kicker">Checkpoint ${state.current+1} of ${guideSections.length} · ${esc(s.scene)}</p><h2>${esc(s.title)}</h2><div class="tg-who"><label>Speaker<select data-tg-slot>${state.names.map((_,i)=>`<option value="${i+1}"${slotOf(s)===i+1?' selected':''}>${esc(state.names[i]?.trim()||`Speaker ${i+1}`)}</option>`).join('')}</select></label><span class="tg-dur">Suggested ${clock(secondsFor(s))}</span><span class="tg-used" data-used></span></div></header>
  <div class="tg-actions"><button class="hub-btn is-primary" data-tg="preview">Show this scene in 3D</button>${s.subject?`<button class="hub-btn" data-tg="exhibit">Open project material</button>`:''}<button class="hub-btn" data-tg="studio">▸ Open Studio</button><button class="hub-btn" data-tg="full">⛶ Fullscreen</button><button class="hub-btn" data-tg="done" aria-pressed="${done}">${done?'✓ Done':'Mark done'}</button></div>
  <section><h3>Prepared lines <button class="tg-edit" data-tg="edit">${edited?'Edited · edit again':'Edit'}</button>${edited?'<button class="tg-edit" data-tg="restore">Restore prepared text</button>':''}</h3><p class="tg-lines" data-lines>${esc(linesOf(s))}</p></section>
  <section><h3>How to say it</h3><ul class="tg-pronounce">${s.pronounce.map(([t,g])=>`<li><b>${esc(t)}</b> — ${esc(g)}</li>`).join('')}</ul></section>
  <section class="tg-cols"><div><h3>Talking points</h3><ul>${s.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div><div><h3>Key facts</h3><ul class="tg-facts">${s.facts.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div></section>
  ${cue?`<details class="rd-more"><summary>CapCut &amp; Studio cue · ${esc(cue.window)}</summary><div><p><b>On camera:</b> ${esc(cue.liveAction)}</p><p><b>16:9 Studio / Gameplay:</b> ${esc(cue.studioCapture)}</p><p><b>Rhetoric &amp; evidence:</b> ${esc(cue.rhetoric)}</p></div></details>`:''}
  ${s.transition?`<section class="tg-transition"><h3>Hand over</h3><p>“${esc(s.transition)}”</p></section>`:''}
  <section><h3>Questions a teacher may ask</h3>${s.qa.map(([q,a])=>`<details class="rd-more"><summary>${esc(q)}</summary><div><p>${esc(a)}</p></div></details>`).join('')}</section>
  <footer class="tg-next">${state.current>0?'<button class="hub-btn" data-tg="prev">← Previous</button>':'<span></span>'}${next?`<div><p class="hp-kicker">Next</p><p><b>${esc(speaker(next))}</b> · ${esc(next.title)} · ${esc(next.scene)}</p></div><button class="hub-btn is-primary" data-tg="next">Done, next →</button>`:'<div><p class="hp-kicker">End of the presentation</p><p>Invite questions.</p></div>'}</footer></article>
  <div class="tg-print" aria-hidden="true">${guideSections.map((x,i)=>`<section><h2>${i+1}. ${esc(x.title)}</h2><p class="tg-print-meta">${esc(speaker(x))} · ${clock(secondsFor(x))} · ${esc(x.scene)}</p><p>${esc(linesOf(x))}</p><p class="tg-print-meta">How to say it: ${x.pronounce.map(([t,g])=>`<b>${esc(t)}</b> — ${esc(g)}`).join(' · ')}</p><ul>${x.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>${x.transition?`<p><i>Hand over: “${esc(x.transition)}”</i></p>`:''}</section>`).join('')}</div>`;};
 const paint=()=>{paintSide();paintMain();};rerender=paint;paint();
 const tick=window.setInterval(()=>{const c=side.querySelector<HTMLElement>('[data-clock]');if(c){c.textContent=clock(elapsed());c.classList.toggle('is-over',elapsed()>totalSeconds(scale()));}const u=main.querySelector<HTMLElement>('[data-used]');if(u&&(timer.running||elapsed()>0)){const used=elapsed()-timer.sectionAt,over=used>secondsFor(guideSections[state.current]);u.textContent=`${clock(used)} used`;u.classList.toggle('is-over',over);}},500);
 root.onclick=ev=>{const t=ev.target instanceof Element?ev.target:null;if(!t)return;
  if(t.closest('[data-hp-close]')){void api.backToWorld();return;}
  const goBtn=t.closest<HTMLElement>('[data-tg-go]');if(goBtn){go(Number(goBtn.dataset.tgGo),true);paint();main.scrollIntoView({block:'start'});return;}
  const a=t.closest<HTMLElement>('[data-tg]')?.dataset.tg;if(!a)return;const s=guideSections[state.current];
  if(a==='timer'){toggleTimer();paintSide();}
  else if(a==='reset'){resetTimer();paint();}
  else if(a==='start'){go(0,false);resetTimer();toggleTimer();void preview(0);}
  else if(a==='preview')void preview(state.current);
  else if(a==='studio'){api.close();if(api.host.startCinematicStudio)api.host.startCinematicStudio();else api.host.videoMode?.();}
  else if(a==='full'){const d=document;if(d.fullscreenElement)void d.exitFullscreen();else void d.documentElement.requestFullscreen?.().catch(()=>api.host.announce('Fullscreen is not available in this browser.'));}
  else if(a==='exhibit'&&s.subject)void api.visitSubject(s.subject);
  else if(a==='done'){state.done=state.done.includes(s.id)?state.done.filter(x=>x!==s.id):[...state.done,s.id];save();paint();}
  else if(a==='next'){if(!state.done.includes(s.id))state.done.push(s.id);go(state.current+1,true);paint();root.scrollTop=0;}
  else if(a==='prev'){go(state.current-1,true);paint();root.scrollTop=0;}
  else if(a==='edit'){const p=main.querySelector<HTMLElement>('[data-lines]')!;const area=document.createElement('textarea');area.className='tg-lines-edit';area.value=linesOf(s);area.rows=8;area.setAttribute('aria-label','Prepared lines');p.replaceWith(area);area.focus();area.onblur=()=>{const v=refreshCastCopy(area.value.trim());if(v&&v!==s.script)state.lines[s.id]=v;else delete state.lines[s.id];save();paintMain();};}
  else if(a==='restore'){delete state.lines[s.id];save();paintMain();}
  else if(a==='clear'){if(confirm('Clear the names, speaker choices, edits and progress saved on this device?')){state=blank();save();resetTimer();paint();}}
  else if(a==='print')window.print();
  else if(a==='window'){const w=window.open(`${location.pathname}?presenter=1`,'dia-presenter','width=520,height=820');if(!w)api.host.announce('The browser blocked the presenter window. Allow pop-ups for this site and try again.');}
 };
 root.onchange=ev=>{const t=ev.target;if(t instanceof HTMLSelectElement&&t.dataset.tgPace!==undefined){state.pace=t.value;save();paint();}
  else if(t instanceof HTMLSelectElement&&t.dataset.tgSlot!==undefined){state.slots[guideSections[state.current].id]=Number(t.value);save();paint();}
  else if(t instanceof HTMLInputElement&&t.dataset.tgName!==undefined){state.names[Number(t.dataset.tgName)]=canonicalCastName(t.value.slice(0,40));t.value=state.names[Number(t.dataset.tgName)];save();paintMain();side.querySelectorAll<HTMLElement>('.tg-steps li').forEach((li,i)=>{const small=li.querySelector('small');if(small)small.textContent=`${speaker(guideSections[i])} · ${clock(secondsFor(guideSections[i]))}`;});}};
 root.querySelector<HTMLElement>('#hp-title')?.focus({preventScroll:true});
 return ()=>{clearInterval(tick);rerender=null;root.onclick=null;root.onchange=null;};
}
export const teamGuideHud={show:showHud,hide:hideHud};
