import {afterlifeChapters,createAfterlifeJourney} from './afterlife-journey.mjs';
type Options={mount:HTMLElement;model:ReturnType<typeof createAfterlifeJourney>;visit:(id:string)=>void;near:(id:string)=>boolean;
 /** Called after every activity input that changed something, so the realm can show it. */
 changed:(id:string,done:boolean)=>void;followTheatre?:()=>void;returnHome:()=>void};
type ActivityOption={value:string;label:string;pressed?:boolean;done?:boolean;disabled?:boolean};
type ActivityView={title:string;prompt:string;status:string;done:boolean;groups:{label:string;options:ActivityOption[]}[];text?:{label:string;value:string;submit:string;key:string}};
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text='')=>{const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;};
/** Visitor-paced chapters, each with its own hands-on activity; no voice or compulsory gates in the open world. */
export function createAfterlifeJourneyUI(o:Options){
 const panel=document.createElement('section');panel.id='afterlife-journey';panel.hidden=true;panel.setAttribute('aria-label','Afterlife remembrance journey');o.mount.append(panel);let index=0,lastNear:boolean|null=null,lastId='',message='';
 const current=()=>afterlifeChapters[index];
 // On a phone the card is a short sheet, so the activity leads and the story text opens on request.
 const roomy=()=>typeof matchMedia!=='function'||matchMedia('(min-width:701px)').matches;
 const activityBox=()=>panel.querySelector<HTMLElement>('[data-activity]');
 function sync(){if(panel.hidden)return;const near=o.near(current().id);if(near===lastNear&&lastId===current().id)return;lastNear=near;lastId=current().id;activityBox()?.querySelectorAll<HTMLButtonElement|HTMLInputElement>('button,input').forEach(control=>{control.disabled=!near||control.dataset.locked==='true';});const hint=panel.querySelector('[data-story-hint]');if(hint)hint.textContent=near?'':'Move closer to the host or landmark to take part. Close the card to explore freely.';}
 function renderActivity(focusValue=''){
  const box=activityBox(),view=o.model.activity(current().id) as ActivityView|undefined;if(!box||!view)return;box.replaceChildren();
  box.append(el('h3','',view.title),el('p','afterlife-activity-prompt',view.prompt));
  if(view.text){const text=view.text,field=el('label','afterlife-activity-text'),input=el('input');field.append(el('span','',text.label),input);input.type='text';input.maxLength=24;input.value=text.value;input.autocomplete='off';input.setAttribute('data-activity-text','');const submit=el('button','',text.submit);submit.dataset.act=text.key;submit.dataset.text='true';input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click();}};box.append(field,submit);}
  for(const group of view.groups){const set=el('div','afterlife-activity-group');set.setAttribute('role','group');if(group.label){set.setAttribute('aria-label',group.label);set.append(el('span','afterlife-activity-label',group.label));}
   for(const option of group.options){const button=el('button','',option.label);button.dataset.act=option.value;if(option.pressed!==undefined&&option.value.includes(':'))button.setAttribute('aria-pressed',String(!!option.pressed));if(option.done){button.dataset.done='true';if(!option.value.includes(':')||option.value.startsWith('bake:')||option.value.startsWith('find:'))button.dataset.locked='true';}if(option.disabled)button.dataset.locked='true';set.append(button);}
   box.append(set);}
  const status=el('p','afterlife-activity-status',[view.status,message].filter(Boolean).join(' — '));status.setAttribute('role','status');status.setAttribute('data-activity-status','');box.append(status);
  lastNear=null;sync();
  if(focusValue){const target=[...box.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.dataset.act===focusValue&&!b.disabled)??panel.querySelector<HTMLButtonElement>('[data-story-next]:not([disabled])')??panel.querySelector<HTMLElement>('h2');target?.focus({preventScroll:true});}
 }
 function syncStory(){const c=current(),done=o.model.completed.includes(c.id);panel.querySelector('[data-story-response]')!.textContent=done?c.reply:'';const next=panel.querySelector<HTMLButtonElement>('[data-story-next]')!;next.disabled=!done;}
 function render(){lastNear=null;message='';const c=current(),last=index===afterlifeChapters.length-1;panel.innerHTML='<div class="afterlife-story-heading"><span>'+(index+1)+' / '+afterlifeChapters.length+' · Remembrance</span><button data-story-close aria-label="Close story and explore freely">×</button></div><h2 tabindex="-1">'+c.title+'</h2><p class="afterlife-story-person">'+c.person+'</p><details class="afterlife-story-text"'+(roomy()?' open':'')+'><summary>The story here</summary><p>'+c.text+'</p></details><div data-activity class="afterlife-activity"></div><p class="afterlife-reflection">'+c.reflection+'</p><p data-story-hint></p><p data-story-response role="status"></p><div class="afterlife-story-actions"><button data-story-next disabled>'+(last?'Return with this memory':c.id==='terrace'&&o.followTheatre?'Follow the lantern to the theater':'Visit next stop')+'</button></div><a href="https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Cultural context · UNESCO</a>';renderActivity();syncStory();panel.scrollTop=0;panel.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});}
 panel.onclick=e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;
  if(b.hasAttribute('data-story-close')){panel.hidden=true;document.getElementById('tour-play')?.focus({preventScroll:true});return;}
  if(b.dataset.act){if(!o.near(current().id))return;const id=current().id,value=b.dataset.text?b.dataset.act+':'+(panel.querySelector<HTMLInputElement>('[data-activity-text]')?.value??''):b.dataset.act;const result=o.model.act(id,value);message=result.message;if(result.ok)o.changed(id,result.done);renderActivity(b.dataset.act);syncStory();return;}
  if(b.hasAttribute('data-story-next')&&o.model.completed.includes(current().id)){if(index===afterlifeChapters.length-1){panel.hidden=true;o.returnHome();}else{const follow=current().id==='terrace'&&o.followTheatre;index++;if(follow){panel.hidden=true;follow();}else{o.visit(current().id);render();}}}};
 panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.hidden=true;document.getElementById('tour-play')?.focus({preventScroll:true});}};
 return {startAt(id:string){const nextIndex=afterlifeChapters.findIndex(c=>c.id===id);if(nextIndex<0)return false;index=nextIndex;panel.hidden=false;o.visit(current().id);render();return true;},start(fromBeginning=false){index=fromBeginning||o.model.finished?0:afterlifeChapters.indexOf(o.model.next!);panel.hidden=false;o.visit(current().id);render();},sync,close(){panel.hidden=true;},get open(){return !panel.hidden;},get stop(){return current().id;}};
}
