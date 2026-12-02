import {KEY_MAP} from './key-map.mjs';

type HelpHandle={button:HTMLButtonElement;dispose:()=>void};
const visible=(selector:string)=>{const el=document.querySelector<HTMLElement>(selector);return !!el&&!el.hidden&&getComputedStyle(el).display!=='none';};

export function mountHelpOverlay(mount:HTMLElement,profile:'world'|'rally'='world'):HelpHandle {
 const overlay=document.createElement('section');overlay.id='help-overlay';overlay.hidden=true;
 overlay.className='controls-help-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','help-title');
 const card=document.createElement('div');card.className='controls-help-card';
 const heading=document.createElement('div');heading.className='controls-help-heading';
 const title=document.createElement('h2');title.id='help-title';title.textContent='Controls & shortcuts';
 const close=document.createElement('button');close.type='button';close.className='controls-close';close.textContent='×';close.setAttribute('aria-label','Close controls help');heading.append(title,close);
 const content=document.createElement('div');content.className='controls-help-content';
 const activeProfile=()=>profile==='rally'?'rally':mount.dataset.mode==='explore'?'freeRoam':'academicTour';
 const render=()=>{
  content.replaceChildren();
  const primary=activeProfile();
  const groups=primary==='rally'
   ? [['Keyboard',KEY_MAP.rally],['Gamepad',KEY_MAP.gamepad]] as const
   : [['Keyboard & mouse',KEY_MAP[primary]],['Gamepad',KEY_MAP.gamepad]] as const;
  for(const [label,items] of groups){const group=document.createElement('section');const h=document.createElement('h3');h.textContent=label;group.append(h);const list=document.createElement('dl');for(const [key,action] of items){const dt=document.createElement('dt');dt.textContent=key;const dd=document.createElement('dd');dd.textContent=action;list.append(dt,dd);}group.append(list);content.append(group);}
 };
 card.append(heading,content);overlay.append(card);
 render();
 const button=document.createElement('button');button.id='help-button';button.type='button';button.className='quiet-button help-button';button.textContent='Help';button.setAttribute('aria-label','Show keyboard, mouse and gamepad controls');button.setAttribute('aria-keyshortcuts','H');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','help-overlay');
 const closeOverlay=(restore=true)=>{overlay.hidden=true;if(restore)button.focus({preventScroll:true});};
 const open=()=>{render();overlay.hidden=false;close.focus({preventScroll:true});};
 const onKey=(event:KeyboardEvent)=>{
  if(event.key==='Tab'&&!overlay.hidden){
   const focusable=[...overlay.querySelectorAll<HTMLElement>('button:not([disabled]),select:not([disabled]),input:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')];
   if(!focusable.length){event.preventDefault();return;}
   const first=focusable[0],last=focusable[focusable.length-1],active=document.activeElement;
   if(event.shiftKey&&active===first){event.preventDefault();last.focus({preventScroll:true});}
   else if(!event.shiftKey&&active===last){event.preventDefault();first.focus({preventScroll:true});}
   else if(!overlay.contains(active)){event.preventDefault();first.focus({preventScroll:true});}
   return;
  }
  if(event.key==='Escape'&&!overlay.hidden){event.preventDefault();event.stopImmediatePropagation();closeOverlay();return;}
  if(!overlay.hidden){
   if(event.key.toLowerCase()==='h'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    const focused=document.activeElement as HTMLElement|null;
    if(!focused?.closest('input,textarea,select,[contenteditable]')){event.preventDefault();event.stopImmediatePropagation();closeOverlay();return;}
   }
   event.stopImmediatePropagation();return;
  }
  if(event.key.toLowerCase()!=='h'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
  const active=document.activeElement as HTMLElement|null;
  if(active?.closest('input,textarea,select,dialog,#visit-tools,[contenteditable]'))return;
  if(document.body.classList.contains('site-menu-open')||document.body.classList.contains('hub-open'))return;
  if(visible('#night-of-memories-root')||visible('#mode-chooser')||visible('#reading')||visible('#adventure-studio'))return;
  if(document.querySelector('dialog[open]'))return;
  event.preventDefault();if(overlay.hidden)open();else closeOverlay();
 };
 button.addEventListener('click',open);close.addEventListener('click',()=>closeOverlay());
 overlay.addEventListener('click',event=>{if(event.target===overlay)closeOverlay();});
 document.addEventListener('keydown',onKey,true);
 mount.append(overlay);
 return {button,dispose(){document.removeEventListener('keydown',onKey,true);button.removeEventListener('click',open);overlay.remove();button.remove();}};
}
