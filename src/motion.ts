import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {createSkullPortal,type SkullPortal} from './skull';
import {portalFrame} from './portal-frames.mjs';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ignoreMobileResize:true});
type Exhibit={setStoryProgress:(p:number)=>void};
export type MotionController={attach:(kind:'altar'|'map',exhibit:Exhibit)=>void;setMotion:(moving:boolean)=>void;offeringChanged:()=>void;candleLit:()=>void;candleCleared:()=>void;dispose:()=>void};

export function createMotion():MotionController{
  const intro=document.querySelector<HTMLElement>('#portal-intro')!;
  const stage=document.querySelector<HTMLElement>('.portal-stage')!;
  const host=document.querySelector<HTMLElement>('#skull-scene')!;
  const world=document.querySelector<HTMLElement>('.site-experience')!;
  const hint=document.querySelector<HTMLElement>('.portal-hint')!;
  const phrase=document.querySelector<HTMLElement>('.portal-phrase')!;
  const skip=document.querySelector<HTMLAnchorElement>('#skip-entrance')!;
  const bar=document.querySelector<HTMLElement>('.portal-progress span')!;
  const media=gsap.matchMedia();const exhibits=new Map<string,Exhibit>();const exhibitProgress=new Map<string,number>();
  let skull:SkullPortal|null=null;let ambient=true;let disposed=false;let skippedAt:number|null=null;
  const progress={value:0};
  const draw=()=>{if(skippedAt!==null&&scrollY<skippedAt-80)skippedAt=null;const skipped=skippedAt!==null;const f=portalFrame(progress.value,innerWidth/innerHeight);skull?.setProgress(progress.value);stage.style.opacity=String(skipped?0:f.opacity);stage.style.pointerEvents=skipped||progress.value>.985?'none':'auto';hint.style.opacity=String(f.hintOpacity);skip.style.opacity=String(f.hintOpacity);skip.tabIndex=progress.value>.2?-1:0;skip.style.pointerEvents=progress.value>.2?'none':'auto';phrase.style.opacity=String(Math.max(0,Math.min((progress.value-.16)/.1,1,(.57-progress.value)/.1)));phrase.style.transform=`translateY(${(1-Math.min(1,(progress.value-.16)/.1))*15}px)`;bar.style.transform=`scaleX(${progress.value})`;intro.dataset.phase=skipped?'reveal':f.phase;};
  function tick(time:number){skull?.tick(time);}
  function skipEntrance(event?:Event){event?.preventDefault();const heading=document.querySelector<HTMLElement>('#hero-title')!;const target=world.getBoundingClientRect().top+scrollY;window.scrollTo({top:target,behavior:'instant'});skippedAt=target;progress.value=1;draw();heading.focus({preventScroll:true});}
  skip.addEventListener('click',skipEntrance);
  function updateExhibit(kind:string,value:number){exhibitProgress.set(kind,value);exhibits.get(kind)?.setStoryProgress(value);}
  const lead=document.querySelector<HTMLElement>('.story-copy .lead')!;
  const leadText=lead.textContent!;lead.replaceChildren(...leadText.split(' ').flatMap((word,i)=>{const span=document.createElement('span');span.className='story-word';span.textContent=word;return i?[document.createTextNode(' '),span]:[span];}));

  media.add({reduce:'(prefers-reduced-motion: reduce)',desktop:'(min-width: 900px)',all:'all'},context=>{
    const {reduce,desktop}=context.conditions!;
    const directEntry=!!location.hash&&location.hash!=='#portal-intro';
    const no3d=new URLSearchParams(location.search).has('no3d');
    document.documentElement.classList.toggle('static-experience',Boolean(reduce||no3d||directEntry));
    let galleryFocus:((event:FocusEvent)=>void)|undefined;
    let portalCreated=false;
    if(!reduce&&!no3d&&!directEntry){
      skull=createSkullPortal(host);
      if(skull){
        portalCreated=true;skull.setMotion(ambient);gsap.ticker.add(tick);
        gsap.to(progress,{value:1,ease:'none',onUpdate:draw,scrollTrigger:{id:'skull-portal',trigger:intro,start:'top top',end:'bottom bottom',scrub:.65,invalidateOnRefresh:true,onRefresh:draw}});
        draw();
      }else document.documentElement.classList.add('static-experience');
    }
    if(!reduce){
      const hero=document.querySelector<HTMLElement>('.hero')!;
      const heroTimeline=gsap.timeline({scrollTrigger:{trigger:hero,start:'top 88%',end:'top 12%',scrub:.7}});
      heroTimeline.from('.hero-copy h1',{clipPath:'inset(0 0 100% 0)',yPercent:18,ease:'power2.out',duration:1},0)
        .from('.hero-intro',{clipPath:'inset(0 0 100% 0)',duration:.7},.2)
        .from('.hero-art',{xPercent:7,rotationY:-7,transformPerspective:1200,duration:1,ease:'power2.out'},0);
      gsap.to({value:0},{value:1,ease:'none',onUpdate:function(){updateExhibit('altar',this.targets()[0].value);},scrollTrigger:{trigger:hero,start:'top bottom',end:'bottom top',scrub:.8}});
      gsap.from('.story-word',{opacity:.22,ease:'none',stagger:.12,scrollTrigger:{trigger:lead,start:'top 88%',end:'bottom 42%',scrub:.45}});
      gsap.from('.story h2',{clipPath:'inset(0 0 0 100%)',ease:'power2.out',duration:1,scrollTrigger:{trigger:'.story h2',start:'top 85%',toggleActions:'play none none reverse'}});
      gsap.from('.offering-mark',{rotation:-50,scale:.6,ease:'power2.out',duration:1,scrollTrigger:{trigger:'.ofrenda',start:'top 70%',toggleActions:'play none none reverse'}});
      if(desktop){
        const section=document.querySelector<HTMLElement>('.traditions')!;const gallery=document.querySelector<HTMLElement>('.gallery')!;section.classList.add('cinematic-gallery');
        const distance=()=>{const style=getComputedStyle(section);return Math.max(0,gallery.scrollWidth-(section.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)));};
        const horizontal=gsap.to(gallery,{x:()=>-distance(),ease:'none',scrollTrigger:{id:'traditions-panorama',trigger:section,start:'top top',end:()=>`+=${Math.max(distance(),innerHeight*.85)}`,pin:true,scrub:.75,invalidateOnRefresh:true,anticipatePin:1}});
        galleryFocus=event=>{const card=(event.target as HTMLElement).closest<HTMLElement>('.story-card');if(!card||!card.matches(':focus-visible'))return;const rect=card.getBoundingClientRect();if(rect.left>=0&&rect.right<=innerWidth)return;const trigger=horizontal.scrollTrigger!;const ratio=Math.min(1,Math.max(0,card.offsetLeft/distance()));window.scrollTo({top:trigger.start+ratio*(trigger.end-trigger.start),behavior:'instant'});};
        gallery.addEventListener('focusin',galleryFocus);
      }
      gsap.to({value:0},{value:1,ease:'none',onUpdate:function(){updateExhibit('map',this.targets()[0].value);},scrollTrigger:{trigger:'.places',start:'top 95%',end:'bottom 20%',scrub:.8}});
      gsap.from('.activity-row',{clipPath:'inset(0 100% 0 0)',duration:.8,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:'.activity-list',start:'top 88%',toggleActions:'play none none reverse'}});
      gsap.from('.memory-visual',{y:60,rotation:-7,scale:.85,ease:'none',scrollTrigger:{trigger:'.remember',start:'top 90%',end:'top 25%',scrub:1}});
    }
    const refresh=()=>{if(disposed)return;ScrollTrigger.refresh();if(directEntry){const target=document.getElementById(location.hash.slice(1));target?.scrollIntoView({behavior:'instant'});}};
    void document.fonts.ready.then(refresh);requestAnimationFrame(refresh);
    return()=>{
      if(portalCreated){gsap.ticker.remove(tick);skull?.dispose();skull=null;}
      if(galleryFocus)document.querySelector('.gallery')?.removeEventListener('focusin',galleryFocus as EventListener);
      document.querySelector('.traditions')?.classList.remove('cinematic-gallery');
      stage.style.removeProperty('opacity');stage.style.removeProperty('pointer-events');
      document.documentElement.classList.add('static-experience');
      updateExhibit('altar',.5);updateExhibit('map',.5);
    };
  });
  const unavailable=()=>{skull?.dispose();skull=null;document.documentElement.classList.add('static-experience');ScrollTrigger.getById('skull-portal')?.kill();ScrollTrigger.refresh();};host.addEventListener('portal-unavailable',unavailable);
  return {
    attach(kind,exhibit){exhibits.set(kind,exhibit);exhibit.setStoryProgress(exhibitProgress.get(kind)??0);},
    setMotion(value){ambient=value;skull?.setMotion(value);},
    offeringChanged(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;gsap.fromTo('.offering-story h3,.offering-story p',{opacity:.2,y:12},{opacity:1,y:0,duration:.45,stagger:.045,ease:'power2.out',overwrite:true});gsap.fromTo('.offering-mark',{rotation:-30},{rotation:0,duration:.6,ease:'power2.out',overwrite:true});},
    candleLit(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;gsap.fromTo('.candle-flame',{scale:.35,opacity:0},{scale:1,opacity:1,duration:.8,ease:'power2.out',overwrite:true});gsap.fromTo('.memory-status',{opacity:0,y:8},{opacity:1,y:0,duration:.5,ease:'power2.out',overwrite:true});},
    candleCleared(){gsap.killTweensOf('.candle-flame');gsap.set('.candle-flame',{clearProps:'opacity,transform'});},
    dispose(){if(disposed)return;disposed=true;media.revert();gsap.ticker.remove(tick);skull?.dispose();skip.removeEventListener('click',skipEntrance);host.removeEventListener('portal-unavailable',unavailable);}
  };
}
