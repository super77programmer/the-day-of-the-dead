import {gsap} from 'gsap';
import {mountWayfinding} from './wayfinding.ts';
import {mountHudPolish} from './hud-polish.ts';
import {mountHelpOverlay} from './controls/help-overlay.ts';
import {mountVisitSettings} from './controls/settings.ts';
import {mountGamepadBridge} from './controls/gamepad-bridge.mjs';

/** Minimized bottom-center dock shell that expands on hover/focus/tap to reveal navigation, tour, world & music controls. */
export function createVisitControls(mount:HTMLElement,opened:()=>void=()=>{}){
 const help=mountHelpOverlay(mount);
 const settings=mountVisitSettings(mount);
 const gamepad=mountGamepadBridge({profile:'world'});
 const get=(id:string)=>document.getElementById(id)!;
 const opt=(id:string)=>document.getElementById(id);

 const shell=document.createElement('div');
 shell.id='bottom-dock-shell';
 shell.setAttribute('aria-label','Controls and navigation');

 const peek=document.createElement('div');
 peek.id='dock-peek';

 const toggle=document.createElement('button');
 toggle.id='dock-expand-toggle';
 toggle.type='button';
 toggle.setAttribute('aria-expanded','true');
 toggle.setAttribute('aria-controls','dock-expand-tray');
 toggle.innerHTML='<span id="dock-peek-label">Controls</span><span class="dock-chevron" aria-hidden="true">▾</span>';

 const tray=document.createElement('div');
 tray.id='dock-expand-tray';

 const dock=document.createElement('nav');dock.id='visit-dock';dock.setAttribute('aria-label','Explore the town');
 const more=document.createElement('button');more.id='dock-more';more.type='button';more.textContent='⋮';more.setAttribute('aria-label','More controls: guide, read, worlds, music & quality');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','visit-tools');

 const checkpointHud=get('checkpoint-hud');
 dock.append(checkpointHud,get('tour-play'),get('explore'));

 const jumpToggle=document.createElement('button');
 jumpToggle.id='district-jump-toggle';
 jumpToggle.type='button';
 jumpToggle.textContent='Districts';
 jumpToggle.title='Quick jump to districts (J)';
 jumpToggle.setAttribute('aria-expanded','false');
 jumpToggle.setAttribute('aria-controls','district-jump-bar');
 jumpToggle.setAttribute('aria-label','Quick jump to districts (shortcut J)');

 const jumpBar=document.createElement('div');
 jumpBar.id='district-jump-bar';
 jumpBar.hidden=true;
 jumpBar.setAttribute('role','navigation');
 jumpBar.setAttribute('aria-label','District quick jump');
 jumpToggle.onclick=()=>{
  const next=jumpBar.hidden;
  jumpBar.hidden=!next;
  jumpToggle.setAttribute('aria-expanded',String(next));
  jumpToggle.setAttribute('aria-pressed',String(next));
 };

 const dockRow=document.createElement('div');
 dockRow.id='dock-primary-row';
 dockRow.append(dock,jumpToggle,more);
 for(const id of ['exit-underworld','finish-journey','concert-player']){
  const el=opt(id);
  if(el)dockRow.append(el);
 }

 const introActions=mount.querySelector<HTMLElement>('.intro-actions');
 if(introActions)tray.append(introActions);
 tray.append(jumpBar,dockRow);

 for(const id of ['interact-chip','altar-objects','playroom-cd-chip']){
  const el=opt(id);
  if(el)peek.append(el);
 }
 peek.append(toggle);

 const panel=document.createElement('section');panel.id='visit-tools';panel.hidden=true;panel.setAttribute('aria-label','Visit controls');
 const heading=document.createElement('div');heading.className='visit-tools-heading';heading.append(get('place-name'));
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close visit controls');heading.append(close);

 const navStrip=document.createElement('div');
 navStrip.id='dock-nav-strip';
 navStrip.setAttribute('aria-label','Site navigation');
 for(const id of ['guide-button','read-button','menu-button','site-menu-button']){
  const el=opt(id);
  if(el&&!el.classList.contains('site-menu-floating'))navStrip.append(el);
 }

 const description=document.createElement('p');description.id='dock-description';
 const actions=document.createElement('div');actions.className='visit-context';actions.append(get('chapter-action'),get('hear-host'),get('other-world-button'));

 const navigation=document.createElement('div');navigation.className='visit-navigation';navigation.append(get('previous'),get('tour-speed').parentElement!,get('next'));

 const sound=document.createElement('div');sound.className='visit-sound';sound.setAttribute('role','group');sound.setAttribute('aria-label','Sound controls');
 const trackWrap=document.createElement('label');trackWrap.className='dock-select-row';trackWrap.htmlFor='dock-track';trackWrap.innerHTML='<span>Track</span>';
 trackWrap.append(get('dock-track'));
 const soundLib=get('sound-library')||Object.assign(document.createElement('button'),{id:'sound-library',type:'button',textContent:'Listening room'});
 if(!soundLib.hasAttribute('aria-haspopup'))soundLib.setAttribute('aria-haspopup','dialog');
 if(!soundLib.hasAttribute('aria-controls'))soundLib.setAttribute('aria-controls','drawer');
 if(!soundLib.hasAttribute('aria-label'))soundLib.setAttribute('aria-label','Listening room: volume and original music');
 sound.append(get('music-button'),trackWrap,soundLib);

 const tools=document.createElement('div');tools.className='visit-meta-grid';
 const chaptersBtn=document.createElement('button');chaptersBtn.id='dock-chapters';chaptersBtn.type='button';chaptersBtn.textContent='Chapters & Places';
 const qualityWrap=document.createElement('label');qualityWrap.className='dock-select-row';qualityWrap.htmlFor='dock-quality';qualityWrap.innerHTML='<span>Quality</span>';
 qualityWrap.append(get('dock-quality'));
 tools.append(chaptersBtn,get('present-button'),get('dock-motion'),qualityWrap,help.button,settings.element);

 const recording=document.createElement('details');recording.className='visit-recording';recording.innerHTML='<summary>Soundtrack &amp; extra music</summary>';
 const recRow=document.createElement('div');recRow.className='visit-rec-actions';
 recRow.append(get('concert-music'),get('film-music'));
 recording.append(recRow);

 panel.append(heading,navStrip,description,actions,navigation,sound,tools,recording,get('escort-tracker'));
 shell.append(get('touch-controls'),panel,tray,peek);
 mount.append(shell);

 /* Wayfinding: compass + district name in the peek, schematic map, steppers and keyboard
    hints in the tray, arrival card on the shell. It only reads state the tour publishes. */
 const wayfinder=mountWayfinding({mount,peek,tray,jumpBar,jumpToggle});
 /* HUD polish (Wave 3): keyboard-shortcuts panel, first-visit hint, shared keycaps. */
 const hud=mountHudPolish({mount,tray,row:dockRow});

 let open=false,expanded=true;
 shell.classList.add('is-expanded');
 function setExpanded(value:boolean){
  expanded=value;
  const shown=value||open;
  shell.classList.toggle('is-expanded',shown);
  shell.classList.toggle('is-collapsed',!shown);
  toggle.setAttribute('aria-expanded',String(shown));
  // When the tray is collapsed (and the visit panel is closed) its controls must be
  // keyboard-inert / non-tabbable, not just visually hidden.
  tray.toggleAttribute('inert',!shown);
  syncPeekLabel();
 }
 toggle.onclick=()=>{setExpanded(!expanded);};

 const syncPeekLabel=()=>{
  const label=opt('dock-peek-label');if(!label)return;
  const cp=opt('cp-label')?.textContent?.trim();
  const chapter=mount.getAttribute('data-chapter');
  const touring=mount.getAttribute('data-touring')==='true';
  const nextText=expanded||open?'Controls':(chapter==='threshold'&&!touring)?'Día de Muertos · Controls':(cp||'Controls');
  if(label.textContent!==nextText)label.textContent=nextText;
 };
 syncPeekLabel();
 const observer=new MutationObserver(syncPeekLabel);
 observer.observe(mount,{attributes:true,attributeFilter:['data-chapter','data-touring','data-mode']});
 const cpLabel=opt('cp-label');
 if(cpLabel)observer.observe(cpLabel,{childList:true,characterData:true,subtree:true});

 function setOpen(value:boolean,focus=false){
  open=value;gsap.killTweensOf(panel);more.setAttribute('aria-expanded',String(value));panel.hidden=!value;
  const shown=expanded||value;
  shell.classList.toggle('is-expanded',shown);
  shell.classList.toggle('is-collapsed',!shown);
  tray.toggleAttribute('inert',!shown);
  syncPeekLabel();
  if(value){
   opened();
   description.textContent=get('chapter-description').textContent;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.fromTo(panel,{opacity:0,y:8},{opacity:1,y:0,duration:.18,clearProps:'opacity,transform'});
   close.focus({preventScroll:true});
  }else{
   panel.style.removeProperty('opacity');panel.style.removeProperty('transform');
   if(focus)more.focus({preventScroll:true});
  }
 }
 more.onclick=()=>setOpen(!open);
 close.onclick=()=>setOpen(false,true);
 const onKey=(e:KeyboardEvent)=>{
  if(e.key==='Escape'&&open){e.stopImmediatePropagation();setOpen(false,true);return;}
  if(e.key==='Escape'&&!jumpBar.hidden){e.stopImmediatePropagation();jumpBar.hidden=true;jumpToggle.setAttribute('aria-expanded','false');jumpToggle.setAttribute('aria-pressed','false');jumpToggle.focus({preventScroll:true});}
 };
 const onPointerDown=(e:PointerEvent)=>{if(open&&!panel.contains(e.target as Node)&&!more.contains(e.target as Node))setOpen(false);};
 document.addEventListener('keydown',onKey,true);
 document.addEventListener('pointerdown',onPointerDown);
 return {
  close(){setOpen(false);},
  attachNavElement(el:HTMLElement){if(!el.classList.contains('site-menu-floating'))navStrip.append(el);},
  dispose(){observer.disconnect();document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onPointerDown);wayfinder.dispose();hud.dispose();help.dispose();settings.dispose();gamepad.dispose();}
 };
}
