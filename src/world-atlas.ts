import './world-atlas.css';

type Place = { id:string; name:string; note?:string; current?:boolean };
type Realm = 'living'|'dead'|'interiors';
type AtlasOptions = { realm:Realm; living:Place[]; dead:Place[]; interiors:Place[] };
const sections = [
  { id:'living', title:'Living World', detail:'Homes, workshops and streets', chunk:'data-jump' },
  { id:'dead', title:'World of the Dead', detail:'The terraces and Grand Opera', chunk:'data-underworld-place' },
  { id:'interiors', title:'Open doors', detail:'Markets and interiors', chunk:'data-night-place' },
] as const;
const escape = (text:string) => text.replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));

export function atlasHTML(options:AtlasOptions) {
  return `<section class="world-atlas" data-atlas>
    <p class="atlas-kicker">Choose a destination</p>
    <div class="atlas-realms" aria-label="Worlds and interiors">${sections.map(({id,title,detail})=>
      `<button type="button" data-atlas-realm="${id}" aria-pressed="${id===options.realm}"><b>${title}</b><small>${detail}</small></button>`).join('')}</div>
    <label class="atlas-search">Find a place<input type="search" placeholder="Search homes, workshops, opera…" autocomplete="off"></label>
    <button type="button" class="atlas-context-toggle" data-atlas-context-toggle aria-expanded="false" aria-controls="atlas-context">Show evidence &amp; imagination notes</button>
    <aside class="atlas-context" id="atlas-context" hidden>
      <p><b>Living World · fictional setting.</b> The town is imagined, even when its design draws on cultural and architectural references. Its scenes are examples, not a template; practices vary among families and communities.</p>
      <p><b>World of the Dead · website fantasy.</b> The portal, bridge, spirit characters, glowing waterfalls and Grand Opera are invented settings, not documented requirements or claims about an afterlife.</p>
      <p><b>Open doors · story examples.</b> The named shops and interactions are fictional. Everyday objects can carry personal meaning, but no object is prescribed for every family.</p>
      <p class="atlas-context-source"><b>Culture exhibit · reference-backed context.</b> The “A living tradition” page links <a href="https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noopener noreferrer">UNESCO’s Indigenous festivity listing ↗</a> as one source anchor for a particular context, not a universal checklist.</p>
    </aside>
    <p class="atlas-empty" role="status" hidden>No places match your search.</p>
    ${sections.map(({id,title,chunk})=>`<section data-atlas-panel="${id}" ${id===options.realm?'':'hidden'}>
      <h3>${title}</h3>
      <div class="atlas-destinations">${options[id].map(({id,name,note,current})=>`<button type="button" ${chunk}="${escape(id)}"${current?' aria-current="step"':''}><span><b>${escape(name)}</b>${note?`<small>${escape(note)}</small>`:''}</span><span aria-hidden="true">→</span></button>`).join('')}</div>
    </section>`).join('')}
  </section>`;
}

export function bindAtlas(root:HTMLElement) {
  const atlas=root.querySelector<HTMLElement>('[data-atlas]');
  if (!atlas) return;
  const input=atlas.querySelector<HTMLInputElement>('input')!;
  const toggles=Array.from(atlas.querySelectorAll<HTMLButtonElement>('[data-atlas-realm]'));
  const panels=Array.from(atlas.querySelectorAll<HTMLElement>('[data-atlas-panel]'));
  let selected=toggles.find(button=>button.getAttribute('aria-pressed')==='true')!.dataset.atlasRealm;
  const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const empty=atlas.querySelector<HTMLElement>('.atlas-empty')!;
  const contextToggle=atlas.querySelector<HTMLButtonElement>('[data-atlas-context-toggle]');
  const contextPanel=atlas.querySelector<HTMLElement>('#atlas-context');
  if(contextToggle&&contextPanel)contextToggle.onclick=()=>{
    const open=contextToggle.getAttribute('aria-expanded')!=='true';
    contextToggle.setAttribute('aria-expanded',String(open));
    contextToggle.textContent=open?'Hide evidence & imagination notes':'Show evidence & imagination notes';
    contextPanel.hidden=!open;
  };
  function refresh() {
    const query=normalize(input.value);
    let matches=0;
    for (const panel of panels) {
      let count=0;
      for (const place of panel.querySelectorAll<HTMLButtonElement>('button')) {
        const match=normalize(place.textContent??'').includes(query);
        place.hidden=!match;
        if (match) count++;
      }
      panel.hidden=query?count===0:panel.dataset.atlasPanel!==selected;
      if (!panel.hidden) matches+=count;
    }
    empty.hidden=matches>0;
  }
  input.oninput=refresh;
  for (const toggle of toggles) toggle.onclick=()=>{
    selected=toggle.dataset.atlasRealm;
    input.value='';
    for (const button of toggles) button.setAttribute('aria-pressed',String(button===toggle));
    refresh();
  };
}
