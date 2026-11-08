import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

/** Reading animations exist only while the reading view is visible. */
export function createReadingMotion(root:HTMLElement){
 let context:gsap.Context|undefined,active=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function leave(){active=false;context?.revert();context=undefined;root.style.removeProperty('--read-progress');}
 function enter(){leave();active=true;
  if(!active||root.hidden)return;
  context=gsap.context(()=>{
   ScrollTrigger.create({id:'reading-progress',trigger:root,start:'top top',end:'bottom bottom',onUpdate:self=>root.style.setProperty('--read-progress',String(self.progress))});
   if(reduced.matches)return;
   gsap.from('.cg-hero-copy > h1,.cg-hero-lead,.cg-hero-actions,.cg-hero-aside',{y:24,opacity:0,duration:.85,stagger:.1,ease:'power3.out',clearProps:'opacity,transform'});
   root.querySelectorAll<HTMLElement>('.cg-chapter,.cg-offering-heading,.cg-remembrance').forEach(section=>{
    gsap.from(section,{y:24,opacity:0,duration:.7,ease:'power2.out',clearProps:'opacity,transform',scrollTrigger:{trigger:section,start:'top 94%',once:true}});
   });
  },root);
  ScrollTrigger.refresh();
 }
 root.addEventListener('click',event=>{if(!active||reduced.matches||!(event.target instanceof Element)||!event.target.closest('[data-culture-object]'))return;const panel=root.querySelector('.cg-object-panel:not([hidden])');if(panel)gsap.fromTo(panel,{opacity:.35,y:5},{opacity:1,y:0,duration:.25,clearProps:'opacity,transform',overwrite:true});});
 root.addEventListener('toggle',()=>{if(active)ScrollTrigger.refresh();},true);
 reduced.addEventListener('change',()=>{if(active)enter();});
 return {enter,leave};
}
