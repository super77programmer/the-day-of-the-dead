import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {sourceURL} from './helpers/source-loader.mjs';import {nearbyShopkeeper} from '../src/world/npc-proximity.mjs';import {afterlifeDistricts} from '../src/world/afterlife-layout.mjs';
test('talk prompts require a nearby shopkeeper on the same floor inside the shop',()=>{for(const d of afterlifeDistricts){assert.equal(nearbyShopkeeper({x:d.x,y:83.75,z:d.z}),d.id);assert.equal(nearbyShopkeeper({x:d.x-2.95,y:83.75,z:d.z-2.85}),d.id);assert.equal(nearbyShopkeeper({x:d.x-4.3,y:83.75,z:d.z-2.85}),undefined);assert.equal(nearbyShopkeeper({x:d.x-2.95,y:1.75,z:d.z-2.85}),undefined);assert.notEqual(nearbyShopkeeper({x:d.x,y:83.75,z:d.z+8}),d.id);}});
test('quiet visit controls keep primary actions accessible and move world travel into the menu',async()=>{const dom=new JSDOM('<main id="app"></main>',{pretendToBeVisual:true});const win=dom.window;for(const k of ['window','document','Element','HTMLElement','Node','MutationObserver','getComputedStyle'])globalThis[k]=k==='window'?win:k==='document'?win.document:k==='getComputedStyle'?win.getComputedStyle.bind(win):win[k];globalThis.matchMedia=()=>({matches:true});win.matchMedia=globalThis.matchMedia;globalThis.requestAnimationFrame=fn=>setTimeout(fn,0);globalThis.cancelAnimationFrame=clearTimeout;
 const ids=['escort-tracker','checkpoint-hud','tour-play','explore','other-world-button','place-name','chapter-action','hear-host','previous','next','music-button','dock-track','sound-library','present-button','dock-motion','dock-quality','concert-music','film-music','chapter-description'];document.querySelector('main').innerHTML=ids.map(id=>`<button id="${id}">${id}</button>`).join('')+'<label><select id="tour-speed"></select></label>';
 const {createVisitControls}=await import(await sourceURL(new URL('../src/visit-controls.ts',import.meta.url).pathname)),controls=createVisitControls(document.querySelector('main'));
 assert.ok(document.querySelector('#bottom-dock-shell #dock-peek'));
 assert.ok(document.querySelector('#bottom-dock-shell #dock-expand-tray #visit-dock'));
 const nav=document.createElement('button');nav.id='site-menu-button';controls.attachNavElement(nav);
 assert.equal(nav.parentElement?.id,'dock-nav-strip');
 assert.deepEqual([...document.querySelector('#visit-dock').children].map(o=>o.id),['checkpoint-hud','tour-play','explore']);assert.ok(document.querySelector('#visit-tools #other-world-button'));assert.ok(document.querySelector('#visit-tools #escort-tracker'));document.querySelector('#dock-more').click();assert.equal(document.querySelector('#visit-tools').hidden,false);assert.equal(document.querySelector('#dock-more').getAttribute('aria-expanded'),'true');document.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(document.querySelector('#visit-tools').hidden,true);assert.equal(document.activeElement.id,'dock-more');controls.close();dom.window.close();});

test('story-room quiz is removed while PS5 game and 10x opera house remain wired',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {operaFloor}=await import('../src/world/opera-layout.mjs');
 const mainTs=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 const studyUiTs=await readFile(new URL('../src/world-study-ui.ts',import.meta.url),'utf8');
 const projectTs=await readFile(new URL('../src/project-adventure.ts',import.meta.url),'utf8');
 const area=(operaFloor[1]-operaFloor[0])*(operaFloor[3]-operaFloor[2]);
 assert.ok(area>=8228,`10x opera main hall area (${area} m²) >= 10× prior 822.8 m²`);
 assert.ok(!mainTs.includes('id="project-hud"')&&!mainTs.includes('id="study-game"')&&!mainTs.includes('openStudyKeepsake'));
 assert.ok(!projectTs.includes('study-quiz')&&!projectTs.includes('project-hud'));
 assert.ok(mainTs.includes('/game.html')&&mainTs.includes('createWorldStudyUI')&&studyUiTs.includes("panel.id='world-study'"));
});
