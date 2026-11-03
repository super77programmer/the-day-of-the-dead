import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './style.css';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ScrollToPlugin} from 'gsap/ScrollToPlugin';
import {Observer} from 'gsap/Observer';
import {offerings,regions,activities} from './content';
import {readMemory,saveMemory,clearMemory} from './memories.mjs';
import {chapterAt,journeyPose,stops,adjacentStop} from './world/journey.mjs';
import {createRouteMeasure,advanceTravel,scrollIntent,TRAVEL} from './world/travel.mjs';
import {checkpoints} from './world/checkpoints';
import {hostStories} from './host-stories';
import {createHostStoryUI} from './host-story-ui';
import {documentedEventsHTML} from './documented-events';
import type {World} from './world/runtime';
gsap.registerPlugin(ScrollTrigger,ScrollToPlugin,Observer);
const icon=(name:string)=>{
  const paths:Record<string,string>={arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',book:'<path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',flower:'<path d="M12 9c-5-8-11-1-5 3-9 3-3 11 2 5 1 9 10 6 7 0 8 1 9-8 1-8 3-8-5-11-5 0Z"/><circle cx="12" cy="13" r="2"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'};
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??paths.flower}</svg>`;
};
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<a class="skip-link" href="#reading-title">Skip to the reading view</a>
<div id="world" class="world" aria-hidden="true"></div><div class="world-shade" aria-hidden="true"></div>
<div id="journey-rail" aria-hidden="true"></div>
<div id="experience" data-chapter="threshold">
 <header class="world-header"><a class="wordmark" href="#threshold" aria-label="Día de Muertos, return to the entrance">${icon('flower')}<span>Día de<br>Muertos</span></a><nav aria-label="Experience controls"><button id="read-button" class="quiet-button">${icon('book')}<span>Read</span></button><button id="menu-button" class="quiet-button">${icon('menu')}<span>Journey</span></button></nav></header>
 <section class="chapter-caption" aria-live="polite" aria-atomic="true"><h1 id="chapter-title">Follow the light.</h1><p id="chapter-description"></p><button id="chapter-action" class="text-link" hidden></button><button id="hear-host" class="text-link" hidden aria-controls="host-story">Hear the host ${icon('book')}</button></section>
 <p class="sr-only" lang="en">Welcome to the Day of the Dead. <span lang="es">Bienvenidos al Día de Muertos.</span></p>
 <div id="hotspots" class="hotspots"></div>
 <div class="journey-footer"><button id="previous" class="round-button" aria-label="Previous place">${icon('back')}</button><div class="journey-position"><span id="place-name">The threshold</span><div class="journey-stops" aria-label="Places in the journey">${stops.map(s=>`<button data-stop="${s.id}" aria-label="Go to ${s.name}" title="${s.name}"${s.id==='threshold'?' aria-current="step"':''}><span></span></button>`).join('')}</div></div><button id="next" class="round-button" aria-label="Enter the neighborhood">${icon('arrow')}</button></div>
 <div class="movement-tools"><button id="explore" class="quiet-button" hidden>${icon('compass')}<span>Explore here</span></button><span id="movement-hint">Scroll to follow the light</span></div>
 <div id="touch-controls" hidden aria-label="Walking controls"><button data-walk="left" aria-label="Turn left">${icon('back')}</button><div><button data-walk="forward" aria-label="Walk forward">${icon('arrow')}</button><button data-walk="back" aria-label="Walk backward">${icon('back')}</button></div><button data-walk="right" aria-label="Turn right">${icon('arrow')}</button></div>
 <div class="intro-actions"><button id="skip-intro" class="text-link">Enter the neighborhood ${icon('arrow')}</button></div>
 <button id="finish-journey" class="primary-button" hidden>Release a lantern & finish ${icon('arrow')}</button>
 <button id="skip-finale" class="quiet-button" hidden>Skip to the farewell ${icon('arrow')}</button>
 <section id="farewell" hidden aria-labelledby="farewell-title" tabindex="-1"><h2 id="farewell-title">Thank you for sharing this journey.</h2><p class="sr-only" lang="es">Gracias por acompañarnos.</p><p>Carry the light of those you love with you.</p><div><button id="farewell-replay" class="primary-button">Begin again ${icon('arrow')}</button><button id="farewell-garden" class="text-link">Return to the memorial</button></div></section>
</div>
<div id="loading" role="status"><span></span>Preparing a place for you…</div>
<div id="world-error" hidden role="status"><p></p><button id="error-read">Continue in the reading view</button><button id="reload">Reload 3D</button></div>
<main id="reading" hidden>
 <header class="reading-header"><a class="wordmark" href="#reading-title">${icon('flower')}<span>Día de<br>Muertos</span></a><button id="return-world" class="quiet-button">Enter the 3D journey ${icon('arrow')}</button></header>
 <section class="reading-intro"><h1 id="reading-title" tabindex="-1">Love, carried<br><em>forward.</em></h1><p>Día de Muertos makes a place for those we love. With flowers, food, candlelight, and stories, remembrance becomes an act of welcome.</p><p>The celebration is especially associated with November 1 and 2. Practices vary among families, communities, and regions. Joy and grief can share the same table.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Explore the tradition with UNESCO ${icon('arrow')}</a></section>
 <figure class="reading-art"><img src="/assets/traditions-triptych.png" alt="Original illustrative still lifes of marigolds and candles, a decorated sugar skull, and pan de muerto" loading="lazy"><figcaption>Flowers to welcome. Color to celebrate. Food to remember. Original illustrative artwork.</figcaption></figure>
 <section class="reading-section"><h2>A home made<br>of memories.</h2><div><p>An ofrenda is an offering, arranged with care for the people being remembered. There is no single universal altar: its objects carry family memories and local traditions.</p><dl class="offering-list">${offerings.map(o=>`<div><dt>${o.name}</dt><dd>${o.text}</dd></div>`).join('')}</dl><p class="source-note">Cultural context: <a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH</a>. The home's framed Catrina is supplied illustrative art, rather than a documentary family photograph.</p></div></section>
 <section class="reading-section"><h2>Many places.<br>Many ways to remember.</h2><div>${regions.map(r=>`<article class="regional-story"><h3>${r.name}</h3><p class="place">${r.place}</p><p>${r.text}</p><a href="${r.source}" target="_blank" rel="noreferrer">Read the cultural source ${icon('arrow')}</a></article>`).join('')}<p>Public processions and contemporary spectacles are one expression of the season. Family observances and private remembrance remain at its heart. Ask before photographing people, altars, or cemetery observances.</p></div></section>
 <section class="reading-section"><h2>Beyond this<br>neighborhood.</h2><div>${documentedEventsHTML()}</div></section>
 <section class="reading-section" id="reading-events"><h2>Come together.</h2><div><p>Ideas for the semester project. These are illustrative classroom activities; no public event booking or organizer-confirmed schedule is advertised.</p><div class="event-filters" aria-label="Activity filters">${['All','Create','Discover','Remember'].map((f,i)=>`<button data-filter="${f}" aria-pressed="${i===0}">${f}</button>`).join('')}</div><div id="reading-activities">${activities.map(a=>`<article class="activity" data-category="${a.category}"><div><h3>${a.name}</h3><span>${a.date} · ${a.duration} · Example activity</span></div><p>${a.text}</p></article>`).join('')}</div></div></section>
 <section class="reading-memory"><h2>A small light.<br>An endless love.</h2><p>Leave an optional dedication with a candle at the final memorial. It stays in this browser, on this device.</p><button id="reading-candle" class="primary-button">Light a remembrance candle ${icon('arrow')}</button></section>
 <footer class="reading-footer"><p>A neighborhood of remembrance. An original imagined environment for The Day of the Dead semester project; it does not reconstruct a particular Mexican town.</p><button class="text-link" id="reading-sources">Sources & artwork ${icon('arrow')}</button></footer>
</main>
<dialog id="drawer" aria-labelledby="drawer-title"><button class="drawer-close round-button" aria-label="Close details">${icon('close')}</button><div id="drawer-content"></div></dialog>
<dialog id="checkpoint" aria-labelledby="checkpoint-title"><button id="checkpoint-close" class="round-button" aria-label="Close this story">${icon('close')}</button><div id="checkpoint-content"></div></dialog>
<div id="lantern-message" hidden role="status"></div><p id="announcement" class="sr-only" role="status"></p>`;
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const dialog=$<HTMLDialogElement>('#drawer'),content=$('#drawer-content'),experience=$('#experience'),rail=$('#journey-rail'),reading=$('#reading');
const checkpoint=$<HTMLDialogElement>('#checkpoint'),seenCheckpoints=new Set<string>();let checkpointDelay:gsap.core.Tween|undefined,wordMotion:gsap.core.Timeline|undefined;
let world:World|undefined,progress=0,readingReturnProgress=0,currentChapter='threshold',exploring=false,readingMode=false,ambient=true,quality='balanced',returnFocus:HTMLElement|null=null;
let ending=false;
const route=createRouteMeasure(journeyPose);let travel={distance:0,velocity:0},desiredDistance=0,inputObserver:Observer|undefined,arrival:(()=>void)|undefined;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storage:Storage|null=null;try{storage=localStorage;}catch{}
let memory=readMemory(storage),audioContext:AudioContext|undefined,audioGain:GainNode|undefined,sound=false;
const hostUI=createHostStoryUI({mount:experience,prepare:()=>{stopTravel();checkpointDelay?.kill();seenCheckpoints.add(currentChapter);},speaking:(id,active)=>world?.setHostSpeech(id,active),closed:()=>{document.body.classList.remove('host-story-open');($('#hear-host').hidden?$('#menu-button'):$('#hear-host')).focus({preventScroll:true});}});
function cancelHostStory(){hostUI.cancel();document.body.classList.remove('host-story-open');}
function showHostStory(id:string){if(checkpoint.open)checkpoint.close();hostUI.show(id);document.body.classList.add('host-story-open');}
const captions:Record<string,{title:string;description:string;action?:string}>={
 threshold:{title:'Follow the light.',description:''},
 street:{title:'Every memory\nfinds its way home.',description:'In Mexico, Día de Muertos welcomes the memory of loved ones with flowers, food, and candlelight. November 1 and 2 are days to remember, together.',action:'Step into the home'},
 home:{title:'A place at\nthe table, always.',description:'Families arrange ofrendas: offerings for those they remember. A favorite food, a portrait, water, and flowers make that welcome personal.',action:'Discover the offerings'},
 family:{title:'There is room\nfor everyone.',description:'A meal, a story, a familiar laugh. In this imagined home, remembrance brings the family together around the table.',action:'Look around the family home'},
 playroom:{title:'Small joys,\nshared.',description:'Upstairs, two children share a game while the family gathers below. This imagined home makes room for everyday life alongside remembrance.',action:'Look around the playroom'},
 overlook:{title:'A home full\nof life.',description:'Look down toward the family table, then follow the stairs back to the celebration. The people and rooms are original scenes created for this experience.',action:'Look around the landing'},
 celebration:{title:'Stay a little.\nCelebrate together.',description:'Follow the warm lights into a courtyard filled with food, dancing, and company. A gathering imagined for our neighborhood.',action:'Explore the courtyard'},
 plazuela:{title:'The life\nof the square.',description:'Under the covered shops, bread is shared and flowers are gathered. Neighbors meet by the fountain while a family prepares its courtyard for the evening.',action:'Explore the square'},
 'everyday-street':{title:'A place\ncalled home.',description:'Tiled roofs, warm windows, parked cars, and a bicycle: the celebration belongs to a neighborhood where everyday life continues. Follow the street back toward the gathering.',action:'Walk along the street'},
 crossing:{title:'Follow the marigolds.',description:'Across the water, another part of the neighborhood glows with lanterns. This imagined crossing follows the flower-lined paths of our journey.',action:'Explore the crossing'},
 market:{title:'An evening of color.',description:'Flowers, bread, handmade objects, and conversation fill this imagined market. Look up: warm windows and roof terraces carry the neighborhood into the night.',action:'Explore the market'},
 workshop:{title:'Made with care.',description:'Step inside a home where paper flowers and decorations are taking shape. This imagined workshop shows neighbors preparing the welcome together.',action:'Look around the workshop'},
 kitchen:{title:'A taste of home.',description:'Bread, cookware, and a shared table fill this family kitchen. Food can carry memories of people we love; this home is an original imagined scene.',action:'Explore the kitchen'},
 preparation:{title:'Room for our memories.',description:'A family arranges a portrait, flowers, and a garland. Every home has its own way of making space for remembrance.',action:'Look around this home'},
 avenue:{title:'A neighborhood, alive.',description:'Children play, neighbors talk, and families prepare flowers. Everyday life fills these imagined streets on the way to the cemetery.',action:'Explore the neighborhood'},
 cemetery:{title:'A light for every memory.',description:'Families in many communities visit cemeteries, decorating graves with flowers, candles, and offerings. Follow the open paths to look closely.',action:'Walk among the flowers'},
 graves:{title:'Love stays with us.',description:'Flowers, food, and candlelight can make remembrance personal. These fictional graves imagine the care families bring to their loved ones; customs vary across communities.',action:'Explore the cemetery'},
 plaza:{title:'Life fills\nthe streets.',description:'Music, dancing, and contemporary parades make room for joy. Intimate family observances are just as important; every community celebrates in its own way.',action:'Open the community board'},
 garden:{title:'One last light.',description:'The journey ends here, beside the cemetery. Leave a name with a candle, take a quiet moment, then follow a lantern into the sky.',action:'Light a remembrance candle'},
};
function announce(text:string){$('#announcement').textContent=text;}
function checkpointStory(id:string){
 cancelHostStory();
 const story=checkpoints[id];if(!story||ending||readingMode||exploring||dialog.open||checkpoint.open||world?.isReleasing)return;
 seenCheckpoints.add(id);stopTravel();world?.setPaused(true);
 $('#checkpoint-content').innerHTML=`<h2 id="checkpoint-title" aria-live="polite"></h2><p class="checkpoint-translation">${story.english}</p><p class="checkpoint-story">${story.text}</p><a class="checkpoint-source" href="${story.source}" target="_blank" rel="noreferrer">Explore the cultural source ${icon('arrow')}</a><div class="checkpoint-actions">${id==='garden'?`<button id="checkpoint-candle" class="primary-button">Light a remembrance candle ${icon('flower')}</button>`:`<button id="checkpoint-look" class="primary-button">Look around here ${icon('compass')}</button>`}<button id="checkpoint-continue" class="text-link">${id==='garden'?'Release a lantern & finish':'Continue the journey'} ${icon('arrow')}</button></div>`;
 document.body.classList.add('checkpoint-open');checkpoint.showModal();
 const title=$('#checkpoint-title');
 const words=(text:string)=>{title.replaceChildren(...text.split(' ').map(word=>{const span=document.createElement('span');span.className='morph-word';span.textContent=word+' ';return span;}));};
 words(reduced.matches?story.spanish:story.english);title.lang=reduced.matches?'es':'en';
 if(!reduced.matches){wordMotion=gsap.timeline().to(title.children,{opacity:0,y:-5,rotationX:20,filter:'blur(3px)',duration:.65,stagger:.04,ease:'power2.in',delay:2.8,onComplete:()=>{words(story.spanish);title.lang='es';gsap.fromTo(title.children,{opacity:0,y:6,rotationX:-20,filter:'blur(3px)'},{opacity:1,y:0,rotationX:0,filter:'blur(0px)',duration:.9,stagger:.04,ease:'power3.out'});}});}
}
function scheduleCheckpoint(){
 checkpointDelay?.kill();if(hostUI.open)return;const stop=stops.find(s=>s.id===currentChapter);
 if(!stop||stop.id==='threshold'||seenCheckpoints.has(stop.id)||Math.abs(progress-stop.progress)>.004)return;
 const delay=Math.max(.9,(stop.id==='street'?10:7)-(world?.textAge??0));
 checkpointDelay=gsap.delayedCall(delay,()=>{if(Math.abs(progress-stop.progress)<.004)checkpointStory(stop.id);});
}
function syncChapter(force=false){
 const chapter=chapterAt(progress);if(chapter.id===currentChapter&&!force)return;currentChapter=chapter.id;
 cancelHostStory();$('#hear-host').hidden=!hostStories[chapter.id];
 const copy=captions[chapter.id];experience.dataset.chapter=chapter.id;$('#chapter-title').textContent=copy.title;$('#chapter-description').textContent=copy.description;$('#chapter-action').textContent=copy.action??'';$('#chapter-action').hidden=!copy.action;$('#place-name').textContent=chapter.name;
 $('.world-header .wordmark').tabIndex=chapter.id==='threshold'?-1:0;
 $('#previous').toggleAttribute('disabled',chapter.id==='threshold');$('#next').setAttribute('aria-label',chapter.id==='garden'?'Release a lantern and finish':'Next place');$('#explore').hidden=chapter.id==='threshold';$('#finish-journey').hidden=chapter.id!=='garden'||ending;
 document.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{if(b.dataset.stop===chapter.id){b.setAttribute('aria-current','step');const strip=b.parentElement;if(strip&&strip.scrollWidth>strip.clientWidth){strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;}}else b.removeAttribute('aria-current');});
 if(ambient&&!reduced.matches)gsap.fromTo('.chapter-caption',{opacity:.25,y:12},{opacity:1,y:0,duration:.55,ease:'power3.out',overwrite:true});
}
function setExplore(value:boolean){
 cancelHostStory();
 if(value&&progress<.215)jumpTo('street',false);stopTravel();exploring=value;experience.dataset.mode=value?'explore':'guided';world?.setMode(value?'explore':'guided');if(value)inputObserver?.disable();else if(!readingMode)inputObserver?.enable();
 $('#explore').innerHTML=`${icon(value?'arrow':'compass')}<span>${value?'Return to the journey':'Explore here'}</span>`;$('#movement-hint').textContent=value?'WASD to walk · drag to look · Esc to return':'Scroll to keep walking';$('#touch-controls').hidden=!value;document.body.classList.toggle('exploring',value);
}
function scrollForDistance(distance:number){return distance/route.length*(rail.offsetHeight-innerHeight);}
function stopTravel(){
 gsap.killTweensOf(window);arrival=undefined;desiredDistance=travel.distance;travel.velocity=0;
 if(!readingMode){window.scrollTo(0,scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);narrative.distance=travel.distance;ScrollTrigger.update();}
}
function placeAt(value:number){
 progress=value;travel={distance:route.distanceAt(value),velocity:0};desiredDistance=narrative.distance=travel.distance;window.scrollTo(0,scrollForDistance(travel.distance));timeline?.progress(travel.distance/route.length,true);world?.setProgress(value);syncChapter(true);ScrollTrigger.update();scheduleCheckpoint();
 $('#world').dataset.travelDistance=travel.distance.toFixed(2);$('#world').dataset.travelSpeed='0.00';
}
function advanceJourney(_time:number,deltaMS:number){
 if(!world||ending||readingMode||exploring||dialog.open||checkpoint.open||document.hidden)return;
 const previous=travel.distance;travel=advanceTravel(travel,desiredDistance,deltaMS/1000);
 if(Math.abs(travel.distance-previous)>.000001){if(hostUI.open)cancelHostStory();progress=route.progressAt(travel.distance);world.setProgress(progress);syncChapter();scheduleCheckpoint();$('#world').dataset.travelDistance=travel.distance.toFixed(2);$('#world').dataset.travelSpeed=Math.abs(travel.velocity).toFixed(2);}
 if(arrival&&Math.abs(travel.distance-desiredDistance)<.002&&Math.abs(travel.velocity)<.02){const complete=arrival;arrival=undefined;complete();}
}
function jumpTo(id:string,animate=true,onComplete?:()=>void,direct=false){
 cancelHostStory();
 if(ending)exitEnding();
 const stop=stops.find(s=>s.id===id)??stops[1];if(exploring)setExplore(false);stopTravel();
 if(direct&&!reduced.matches){gsap.to('#world',{opacity:0,duration:.35,onComplete:()=>{placeAt(stop.progress);gsap.to('#world',{opacity:1,duration:.7,ease:'power2.out'});onComplete?.();}});return;}
 if(animate&&!reduced.matches){arrival=onComplete;const distance=route.distanceAt(stop.progress);gsap.to(window,{scrollTo:{y:scrollForDistance(distance),autoKill:true},duration:Math.max(2.5,Math.abs(distance-travel.distance)/TRAVEL.guidedSpeed),ease:'none'});}
 else{placeAt(stop.progress);onComplete?.();}
}
function toggleRead(value:boolean,focus=true){
 cancelHostStory();
 if(ending)exitEnding();
 if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);gsap.killTweensOf(window);world?.setPaused(value);$('#world-error').hidden=true;
 if(value){stopTravel();readingReturnProgress=progress;readingMode=true;inputObserver?.disable();timeline?.scrollTrigger?.disable(false);reading.hidden=false;experience.hidden=true;rail.hidden=true;document.body.classList.add('reading-mode');history.replaceState(null,'','#read');window.scrollTo(0,0);if(focus)$('#reading-title').focus();}
 else{reading.hidden=true;rail.hidden=false;experience.hidden=false;document.body.classList.remove('reading-mode');history.replaceState(null,'',location.pathname);readingMode=false;timeline?.scrollTrigger?.enable(false,false);timeline?.scrollTrigger?.refresh();placeAt(readingReturnProgress);inputObserver?.enable();if(focus)$('#menu-button').focus();}
}
function showDrawer(html:string){
 cancelHostStory();
 if(ending)exitEnding();
 if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(!dialog.open)returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;stopTravel();content.innerHTML=html;world?.setPaused(true);if(!dialog.open)dialog.showModal();document.body.classList.add('details-open');
 if(ambient&&!reduced.matches)gsap.fromTo(dialog,{x:32,opacity:.4},{x:0,opacity:1,duration:.3,ease:'power3.out',clearProps:'transform,opacity'});
}
const heading=(title:string,body:string)=>`<h2 id="drawer-title">${title}</h2>${body}`;
function openDetail(id:string){
 if(id.startsWith('host-')){showHostStory(id.slice(5));return;}
 if(id==='about'){showDrawer(heading('What is Día de Muertos?',`<p class="detail-lead">A welcome for the people we carry with us.</p><p>Día de Muertos, the Day of the Dead, is a living Mexican celebration of remembrance. In many communities, loved ones who have died are welcomed home through offerings, family gatherings, and visits to graves.</p><p>November 1 and 2 are especially important, though local calendars and customs differ. The celebration brings together Indigenous traditions and Catholic feast days; it continues to change through community and family life.</p><h3>Why all the color?</h3><p>Marigolds can mark a fragrant path home. Candlelight offers guidance. Favorite foods and portraits make remembrance personal. Calaveras, or skulls, bring craft, humor, and affection into a subject that also holds real grief.</p><h3>And the parade?</h3><p>Music, dance, and large contemporary parades are public expressions of the season. The heart of the tradition also lives in quiet homes, family stories, and local observances. This imagined neighborhood makes space for both.</p><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">Read UNESCO's cultural account ${icon('arrow')}</a>`));return;}
 const offering=offerings.find(o=>o.id===id);
 if(offering){showDrawer(heading(offering.name,`<p class="detail-lead">${offering.subtitle}</p><p>${offering.text}</p><p class="source-note">Objects and their meanings vary among families and communities.</p><div class="offering-switches">${offerings.map(o=>`<button data-offering="${o.id}" aria-pressed="${o.id===id}">${o.name}</button>`).join('')}</div>`));return;}
 if(id==='remember'){showMemory();return;}
 if(id==='events'){showDrawer(heading('Real places. Living traditions.',`${documentedEventsHTML()}<h3>Try it in the semester project</h3><p>These classroom activities are illustrative, with suggested project days.</p>${activities.map(a=>`<article class="board-activity"><h3>${a.name}</h3><span>${a.date} · ${a.duration}</span><p>${a.text}</p></article>`).join('')}`));return;}
 if(id==='regions'){showDrawer(heading('Many ways to remember.',`<p>One celebration, many local expressions. This imagined neighborhood brings you into the subject; it does not stand for every community.</p>${regions.map(r=>`<article class="regional-story"><h3>${r.name}</h3><p class="place">${r.place}</p><p>${r.text}</p><a href="${r.source}" target="_blank" rel="noreferrer">Cultural source ${icon('arrow')}</a></article>`).join('')}`));return;}
 if(id==='sources')showDrawer(heading('Made with remembrance.',`<p>An original, imagined neighborhood for The Day of the Dead semester project. The 3D models and environment are authored for the website.</p><h3>Cultural sources</h3><ul class="source-list"><li><a href="https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054" target="_blank" rel="noreferrer">UNESCO · Indigenous festivity dedicated to the dead</a></li><li><a href="https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos" target="_blank" rel="noreferrer">INAH · The origin of Día de Muertos</a></li><li><a href="https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos" target="_blank" rel="noreferrer">Secretaría de Cultura</a></li><li><a href="https://www.inali.gob.mx/detalle/2018-10-31-18-10-36" target="_blank" rel="noreferrer">INALI · Community traditions</a></li></ul><h3>Art & sound</h3><p>The framed Catrina illustration comes from the reference archive supplied for this project. Its original creator and license were not provided. It is illustrative artwork, not a documentary family portrait. The reading triptych is original AI-generated project artwork. Architecture, people, paper patterns, and optional synthesized ambience were created for this site. The plaster and paving maps use CC0 materials from <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a>. The six English host stories use original AI narration generated with HeyGen; Spanish transcripts are available.</p>`));
}
function showMemory(){
 showDrawer(heading('A light for someone you love.',`<p class="detail-lead">At the final memorial</p><p>Leave a dedication, or simply light a candle. It stays only in this browser, on this device.</p><form id="memory-form"><label for="dedication">Who are you remembering? <span>(optional)</span></label><input id="dedication" name="dedication" maxlength="120" placeholder="A name, a memory, a little love" autocomplete="off"><button class="primary-button" type="submit">${memory?'Renew this light':'Light the candle'} ${icon('arrow')}</button></form><div id="memory-saved"${memory?'':' hidden'}><p class="saved-label">A candle is glowing for</p><p class="saved-dedication"></p><button id="clear-memory" class="text-link">Clear this dedication</button></div><p id="memory-status" role="status"></p>`));
 if(memory){$('.saved-dedication').textContent=memory.dedication;$<HTMLInputElement>('#dedication').value=memory.dedication;}
}
function openMenu(){
 showDrawer(heading('Make yourself at home.',`<button id="menu-about" class="text-link">What is Día de Muertos? ${icon('arrow')}</button><p class="source-note">Choose a place to visit directly. Use the arrows to walk the full route.</p><nav class="chapter-menu" aria-label="Jump to a place">${stops.map(s=>`<button data-jump="${s.id}">${s.name} ${icon('arrow')}</button>`).join('')}</nav><div class="settings"><h3>Your visit</h3><button id="motion-toggle" class="setting-row" aria-pressed="${ambient}"><span>Ambient motion</span><span>${ambient?'On':'Off'}</span></button><button id="sound-toggle" class="setting-row" aria-pressed="${sound}"><span>Ambient sound</span><span>${sound?'On':'Off'}</span></button><label class="setting-row" for="quality"><span>3D quality</span><select id="quality"><option value="balanced">Balanced</option><option value="high">Candle glow</option><option value="low">Lighter</option></select></label><p class="source-note">Explore: WASD to walk, arrows to move or turn, drag to look. On touch screens, use the walking buttons. Escape returns to the guided journey.</p><button id="menu-reading" class="text-link">Open the complete reading view ${icon('book')}</button><button id="menu-sources" class="text-link">Sources & artwork ${icon('arrow')}</button></div>`));
 $<HTMLSelectElement>('#quality').value=quality;
 const qualityStatus=document.createElement('p');qualityStatus.id='quality-status';qualityStatus.className='source-note';qualityStatus.setAttribute('role','status');qualityStatus.hidden=true;$('#quality').closest('label')!.after(qualityStatus);
}
function toggleSound(){
 sound=!sound;
 if(sound&&!audioContext){audioContext=new AudioContext();audioGain=audioContext.createGain();audioGain.gain.value=0;const buffer=audioContext.createBuffer(1,audioContext.sampleRate*4,audioContext.sampleRate),samples=buffer.getChannelData(0);let last=0;for(let i=0;i<samples.length;i++){last=(last+(Math.random()*2-1)*.025)/1.025;samples[i]=last;}const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;source.connect(filter).connect(audioGain).connect(audioContext.destination);source.start();}
 if(sound)void audioContext?.resume();audioGain?.gain.setTargetAtTime(sound?.19:0,audioContext?.currentTime??0,.6);const b=$('#sound-toggle');b.setAttribute('aria-pressed',String(sound));b.lastElementChild!.textContent=sound?'On':'Off';
}
$('#read-button').onclick=()=>toggleRead(true);$('#return-world').onclick=()=>toggleRead(false);$('.skip-link').onclick=e=>{e.preventDefault();toggleRead(true);};
$('#hear-host').onclick=()=>showHostStory(currentChapter);
$('#menu-button').onclick=openMenu;$('#reading-sources').onclick=()=>openDetail('sources');$('#reading-candle').onclick=()=>openDetail('remember');$('#skip-intro').onclick=()=>jumpTo('street');$('#explore').onclick=()=>setExplore(!exploring);
$('.world-header .wordmark').onclick=e=>{e.preventDefault();jumpTo('threshold',true,undefined,true);};
$('#next').onclick=()=>{if(currentChapter==='garden')finishJourney();else jumpTo(adjacentStop(progress,1).id);};
$('#previous').onclick=()=>jumpTo(adjacentStop(progress,-1).id);
$('#chapter-action').onclick=()=>{if(currentChapter==='street')jumpTo('home');else if(['family','playroom','overlook','celebration','plazuela','everyday-street','crossing','market','workshop','kitchen','preparation','avenue','cemetery','graves'].includes(currentChapter))setExplore(true);else openDetail(currentChapter==='home'?'flowers':currentChapter==='plaza'?'events':'remember');};
document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach(b=>b.onclick=()=>jumpTo(b.dataset.stop!));
$('.drawer-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});
dialog.addEventListener('close',()=>{document.body.classList.remove('details-open');world?.setPaused(readingMode||checkpoint.open||dialog.open);if(returnFocus?.getClientRects().length)returnFocus.focus({preventScroll:true});else $('#menu-button').focus({preventScroll:true});});
$('#checkpoint-close').onclick=()=>checkpoint.close();
checkpoint.addEventListener('close',()=>{wordMotion?.kill();document.body.classList.remove('checkpoint-open');world?.setPaused(readingMode||dialog.open);$('#menu-button').focus({preventScroll:true});});
$('#checkpoint-content').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;checkpoint.close();if(b.id==='checkpoint-candle')showMemory();else if(b.id==='checkpoint-look')setExplore(true);else if(b.id==='checkpoint-continue'){if(currentChapter==='garden')finishJourney();else{const i=stops.findIndex(s=>s.id===currentChapter);jumpTo(stops[i+1].id);}}});
function exitEnding(){ending=false;document.body.classList.remove('ending-mode');experience.classList.remove('ending');$('#farewell').hidden=true;$('#skip-finale').hidden=true;world?.cancelFinale();if(!readingMode&&!exploring)inputObserver?.enable();syncChapter(true);}
function finishJourney(){
 cancelHostStory();
 if(ending||!world)return;if(dialog.open)dialog.close();if(checkpoint.open)checkpoint.close();checkpointDelay?.kill();if(exploring)setExplore(false);stopTravel();seenCheckpoints.add('garden');placeAt(1);world.setPaused(false);ending=true;inputObserver?.disable();document.body.classList.add('ending-mode');experience.classList.add('ending');$('#finish-journey').hidden=true;$('#skip-finale').hidden=!ambient||reduced.matches;
 world.startFinale(memory?.dedication??'',()=>{$('#skip-finale').hidden=true;$('#farewell').hidden=false;gsap.fromTo('#farewell',{opacity:0},{opacity:1,duration:reduced.matches?0:1.4,ease:'power2.out'});$('#farewell').focus({preventScroll:true});});
}
$('#finish-journey').onclick=finishJourney;$('#skip-finale').onclick=()=>world?.skipFinale();$('#farewell-replay').onclick=()=>jumpTo('threshold',true,undefined,true);$('#farewell-garden').onclick=()=>jumpTo('garden',true,undefined,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&exploring)setExplore(false);});
content.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
 if(b.dataset.jump){dialog.close();if(readingMode)toggleRead(false,false);jumpTo(b.dataset.jump,true,undefined,true);}
 else if(b.dataset.offering){openDetail(b.dataset.offering);content.querySelector<HTMLButtonElement>(`[data-offering="${b.dataset.offering}"]`)?.focus();}
 else if(b.id==='menu-reading')toggleRead(true);
 else if(b.id==='menu-sources'){openDetail('sources');}
 else if(b.id==='menu-about'){openDetail('about');}
 else if(b.id==='motion-toggle'){ambient=!ambient;world?.setMotion(ambient);b.setAttribute('aria-pressed',String(ambient));b.lastElementChild!.textContent=ambient?'On':'Off';}
 else if(b.id==='sound-toggle')toggleSound();
 else if(b.id==='clear-memory'){const cleared=clearMemory(storage);memory=null;world?.setMemory(false);$('#memory-saved').hidden=true;$<HTMLInputElement>('#dedication').value='';$('#memory-status').textContent=cleared?'The dedication has been cleared.':'The light is cleared for this visit. Browser storage could not be changed.';$<HTMLButtonElement>('#memory-form button').firstChild!.textContent='Light the candle ';announce('The candle has been cleared.');}
});
content.addEventListener('change',e=>{const el=e.target as HTMLSelectElement;if(el.id==='quality'){quality=el.value;$('#quality-status').hidden=true;world?.setQuality(quality);}});
content.addEventListener('submit',e=>{
 if((e.target as HTMLElement).id!=='memory-form')return;e.preventDefault();const result=saveMemory(storage,$<HTMLInputElement>('#dedication').value);memory=result.memory;world?.setMemory(true);$('#memory-saved').hidden=false;$('.saved-dedication').textContent=memory.dedication;$('#memory-status').textContent=result.saved?'Your candle is glowing at the final memorial.':'Your candle is glowing for this visit. This browser could not save it.';announce('Your remembrance candle is lit.');
 if(!readingMode){dialog.close();if(currentChapter==='garden')finishJourney();else jumpTo('garden',true,finishJourney,true);}
 else if(!reduced.matches)gsap.fromTo('#memory-saved',{opacity:.2,y:8},{opacity:1,y:0,duration:.6,ease:'power3.out'});
});
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));document.querySelectorAll<HTMLElement>('.activity').forEach(el=>el.hidden=b.dataset.filter!=='All'&&el.dataset.category!==b.dataset.filter);});
document.querySelectorAll<HTMLButtonElement>('[data-walk]').forEach(b=>{const stop=()=>world?.setTouch(0,0);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);const d=b.dataset.walk;world?.setTouch(d==='forward'?1:d==='back'?-1:0,d==='left'?1:d==='right'?-1:0);};b.onpointerup=stop;b.onpointercancel=stop;b.onlostpointercapture=stop;});
$('#error-read').onclick=()=>toggleRead(true);$('#reload').onclick=()=>location.reload();
function worldError(message:string){$('#loading').hidden=true;$('#world-error p').textContent=message;$('#world-error').hidden=false;}
syncChapter(true);
const narrative={distance:0};let timeline:gsap.core.Timeline|undefined;
async function start(){
 try{
  if(new URLSearchParams(location.search).has('no3d')){toggleRead(true,false);$('#loading').hidden=true;$<HTMLButtonElement>('#return-world').disabled=true;$('#return-world').textContent='3D is disabled for this visit';return;}
  await document.fonts.ready;const {createWorld}=await import('./world/runtime');world=createWorld($('#world'),worldError,message=>{quality='balanced';const select=document.querySelector<HTMLSelectElement>('#quality');if(select)select.value='balanced';const status=document.querySelector<HTMLElement>('#quality-status');if(status){status.textContent=message;status.hidden=false;}announce(message);});world.setMemory(!!memory);world.setMotion(!reduced.matches);ambient=!reduced.matches;await world.ready;$('#loading').hidden=true;
  const hotspotButtons=world.hotspots.map(h=>{const button=document.createElement('button');button.className='world-hotspot';button.dataset.object=h.id;button.innerHTML=`<span class="hotspot-dot"></span><span>${h.label}</span>`;button.onclick=()=>openDetail(h.id);button.hidden=true;$('#hotspots').append(button);return {h,button};});
  world.onExploreInput(()=>{if(hostUI.open)cancelHostStory();});
  world.onFrame(()=>{experience.classList.toggle('lantern-playing',world!.isReleasing);for(const {h,button} of hotspotButtons){const pt=world!.project(h.position);const shown=!readingMode&&!dialog.open&&!world!.isReleasing&&progress>.23&&pt.visible&&pt.distance<9&&(currentChapter===h.chapter||exploring);button.hidden=!shown;if(shown){button.style.left=`${pt.x}px`;button.style.top=`${pt.y}px`;}}});
  const sizeRail=()=>{rail.style.height=`${Math.max(32000,route.length*TRAVEL.pixelsPerMeter)+innerHeight}px`;};sizeRail();
  timeline=gsap.timeline({scrollTrigger:{trigger:rail,start:'top top',end:'bottom bottom',scrub:true},onUpdate:()=>{if(ending||exploring||readingMode||dialog.open||checkpoint.open)return;desiredDistance=narrative.distance;}});
  timeline.fromTo(narrative,{distance:0},{distance:route.length,duration:1,ease:'none',immediateRender:true},0);stops.forEach(s=>timeline!.addLabel(s.id,route.distanceAt(s.progress)/route.length));
  inputObserver=Observer.create({target:window,type:'wheel,touch',preventDefault:true,allowClicks:true,lockAxis:true,ignore:'dialog,#reading,#host-story,input,textarea,select,.journey-stops',onChangeY:self=>{
    if(ending||readingMode||exploring||dialog.open||checkpoint.open)return;if(hostUI.open)cancelHostStory();const delta=self.event.type==='wheel'?self.deltaY:-self.deltaY;if(progress>.9995&&delta>0){finishJourney();return;}gsap.killTweensOf(window);arrival=undefined;
    desiredDistance=Math.max(0,Math.min(route.length,scrollIntent(travel.distance,desiredDistance,delta)));window.scrollTo(0,scrollForDistance(desiredDistance));ScrollTrigger.update();
  }});
  gsap.ticker.add(advanceJourney);
  window.addEventListener('resize',()=>{if(readingMode)return;const desired=desiredDistance;sizeRail();ScrollTrigger.refresh();window.scrollTo(0,scrollForDistance(desired));ScrollTrigger.update();});
  if(reduced.matches||location.hash==='#read')toggleRead(true,false);else{window.scrollTo(0,0);ScrollTrigger.refresh();}
 }catch(error){console.error('3D initialization failed',error);toggleRead(true,false);worldError('The 3D neighborhood could not open on this device. The complete reading view is ready.');$<HTMLButtonElement>('#return-world').disabled=true;$('#return-world').textContent='3D unavailable on this device';}
}
void start();
reduced.addEventListener('change',e=>{ambient=!e.matches;world?.setMotion(ambient);if(e.matches)toggleRead(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelHostStory();audioGain?.gain.setTargetAtTime(0,audioContext?.currentTime??0,.2);}else if(sound)audioGain?.gain.setTargetAtTime(.19,audioContext?.currentTime??0,.6);});
window.addEventListener('pagehide',e=>{cancelHostStory();if(e.persisted)return;inputObserver?.kill();gsap.ticker.remove(advanceJourney);timeline?.scrollTrigger?.kill();timeline?.kill();world?.dispose();void audioContext?.close();});
