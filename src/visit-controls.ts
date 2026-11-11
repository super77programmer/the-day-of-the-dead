import {gsap} from 'gsap';

/** Slim edge-tucked tour bar on bottom-left plus a compact bottom-right ⋮ popover for music, tracks, chapters, notes & quality. */
export function createVisitControls(mount:HTMLElement,opened:()=>void=()=>{}){
 const get=(id:string)=>document.getElementById(id)!;
 const dock=document.createElement('nav');dock.id='visit-dock';dock.setAttribute('aria-label','Explore the town');
 const more=document.createElement('button');more.id='dock-more';more.type='button';more.textContent='⋮';more.setAttribute('aria-label','More controls: music, tracks, chapters & quality');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','visit-tools');

 const checkpointHud=get('checkpoint-hud');
 dock.append(checkpointHud,get('tour-play'),get('explore'));

 const panel=document.createElement('section');panel.id='visit-tools';panel.hidden=true;panel.setAttribute('aria-label','Visit controls');
 const heading=document.createElement('div');heading.className='visit-tools-heading';heading.append(get('place-name'));
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close visit controls');heading.append(close);

 const description=document.createElement('p');description.id='dock-description';
 const actions=document.createElement('div');actions.className='visit-context';actions.append(get('chapter-action'),get('hear-host'),get('other-world-button'));

 const navigation=document.createElement('div');navigation.className='visit-navigation';navigation.append(get('previous'),get('tour-speed').parentElement!,get('next'));

 const sound=document.createElement('div');sound.className='visit-sound';
 const trackWrap=document.createElement('label');trackWrap.className='dock-select-row';trackWrap.innerHTML='<span>Track</span>';
 trackWrap.append(get('dock-track'));
 sound.append(get('music-button'),trackWrap,get('sound-library')||Object.assign(document.createElement('button'),{id:'sound-library',type:'button',textContent:'Listening room'}));

 const tools=document.createElement('div');tools.className='visit-meta-grid';
 const chaptersBtn=document.createElement('button');chaptersBtn.id='dock-chapters';chaptersBtn.type='button';chaptersBtn.textContent='Chapters & Places';
 const qualityWrap=document.createElement('label');qualityWrap.className='dock-select-row';qualityWrap.innerHTML='<span>Quality</span>';
 qualityWrap.append(get('dock-quality'));
 tools.append(chaptersBtn,get('present-button'),get('dock-motion'),qualityWrap);

 const recording=document.createElement('details');recording.className='visit-recording';recording.innerHTML='<summary>Soundtrack &amp; extra music</summary>';
 const recRow=document.createElement('div');recRow.className='visit-rec-actions';
 recRow.append(get('concert-music'),get('film-music'));
 recording.append(recRow);

 panel.append(heading,description,actions,navigation,sound,tools,recording,get('escort-tracker'));
 mount.append(panel,dock,more);

 let open=false;
 function setOpen(value:boolean,focus=false){
  open=value;gsap.killTweensOf(panel);more.setAttribute('aria-expanded',String(value));panel.hidden=!value;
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
 dock.addEventListener('click',()=>{setOpen(false);});
 panel.addEventListener('click',event=>{if(event.target instanceof Element&&event.target.closest('#chapter-action,#hear-host,#previous,#next,#dock-chapters,#present-button'))setOpen(false);});
 more.onclick=()=>setOpen(!open);close.onclick=()=>setOpen(false,true);
 document.addEventListener('pointerdown',event=>{if(open&&event.target instanceof Node&&!panel.contains(event.target)&&!dock.contains(event.target)&&!more.contains(event.target))setOpen(false);});
 document.addEventListener('keydown',event=>{if(open&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();setOpen(false,true);}},true);
 const observer=new MutationObserver(()=>{description.textContent=get('chapter-description').textContent;});observer.observe(get('chapter-description'),{childList:true});
 return {close:()=>setOpen(false)};
}
