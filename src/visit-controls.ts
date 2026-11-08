import {gsap} from 'gsap';

/** One small dock; secondary controls only appear when requested. */
export function createVisitControls(mount:HTMLElement,opened:()=>void=()=>{}){
 const get=(id:string)=>document.getElementById(id)!;
 const dock=document.createElement('nav');dock.id='visit-dock';dock.setAttribute('aria-label','Explore the town');
 const more=document.createElement('button');more.id='dock-more';more.textContent='•••';more.setAttribute('aria-label','More visit controls');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','visit-tools');
 const map=document.createElement('button');map.id='town-map';map.textContent='Map';map.setAttribute('aria-label','Open the town map');
 dock.append(get('tour-play'),get('explore'),map,more);
 const panel=document.createElement('section');panel.id='visit-tools';panel.hidden=true;panel.setAttribute('aria-label','Visit controls');
 const heading=document.createElement('div');heading.className='visit-tools-heading';heading.append(get('place-name'));
 const close=document.createElement('button');close.textContent='×';close.setAttribute('aria-label','Close visit controls');heading.append(close);
 const description=document.createElement('p');description.id='dock-description';
 const actions=document.createElement('div');actions.className='visit-context';actions.append(get('chapter-action'),get('hear-host'));
 const navigation=document.createElement('div');navigation.className='visit-navigation';navigation.append(get('previous'),get('tour-speed').parentElement!,get('next'));
 const sound=document.createElement('div');sound.className='visit-sound';sound.append(get('music-button'));
 const library=document.createElement('button');library.id='sound-library';library.textContent='Choose music';sound.append(library);
 const tourChoice=document.createElement('label');tourChoice.className='visit-tour-choice';tourChoice.innerHTML='Tour route <select id="tour-route"><option value="full">Full town · 31 stops</option><option value="highlights">Highlights · 8 landmarks</option></select>';
 const startTour=document.createElement('button');startTour.id='start-selected-tour';startTour.className='primary-button';startTour.textContent='Start selected tour';
 const tourSummary=document.createElement('p');tourSummary.id='tour-summary';tourSummary.textContent='Full town: a continuous walk through all 31 destinations.';tourSummary.setAttribute('role','status');
 const sensitivity=document.createElement('label');sensitivity.className='visit-look-sensitivity';sensitivity.innerHTML='Look sensitivity <input id="look-sensitivity" type="range" min="0.5" max="1.5" step="0.1" value="1" aria-label="Look sensitivity">';
 const tasks=document.createElement('button');tasks.id='project-requirements';tasks.className='text-link';tasks.textContent='Project tasks & files →';
 const backup=document.createElement('button');backup.id='journey-backup';backup.className='text-link';backup.textContent='Save & restore journey →';
 panel.append(heading,description,tasks,backup,actions,tourChoice,tourSummary,startTour,navigation,sensitivity,sound);
 const recording=document.createElement('details');recording.className='visit-recording';recording.innerHTML='<summary>Your previous recording</summary>';recording.append(get('film-music'));panel.append(recording);
 mount.append(panel,dock);
 let open=false;
 function setOpen(value:boolean,focus=false){open=value;gsap.killTweensOf(panel);more.setAttribute('aria-expanded',String(value));panel.hidden=!value;
  if(value){opened();description.textContent=get('chapter-description').textContent;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.fromTo(panel,{opacity:0,y:8},{opacity:1,y:0,duration:.2,clearProps:'opacity,transform'});close.focus({preventScroll:true});}
  else {panel.style.removeProperty('opacity');panel.style.removeProperty('transform');if(focus)more.focus({preventScroll:true});}
 }
 dock.addEventListener('click',event=>{if(event.target instanceof Element&&event.target.closest('button')!==more)setOpen(false);});
 panel.addEventListener('click',event=>{if(event.target instanceof Element&&event.target.closest('#chapter-action,#hear-host,#previous,#next'))setOpen(false);});
 more.onclick=()=>setOpen(!open);close.onclick=()=>setOpen(false,true);
 document.addEventListener('pointerdown',event=>{if(open&&event.target instanceof Node&&!panel.contains(event.target)&&!dock.contains(event.target))setOpen(false);});
 document.addEventListener('keydown',event=>{if(open&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();setOpen(false,true);}},true);
 const observer=new MutationObserver(()=>{description.textContent=get('chapter-description').textContent;});observer.observe(get('chapter-description'),{childList:true});
 return {close:()=>setOpen(false)};
}
