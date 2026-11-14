import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {disableWorldDestinations,restoreDrawerFocus} from '../src/world-entry-ui.mjs';
test('failed 3D disables all place destinations while reading and music remain usable',()=>{
 const {document}=new JSDOM('<main><button data-jump="home"></button><button data-underworld-place="terrace"></button><button data-night-place="market"></button><button id="menu-other-world"></button><select id="quality"></select><button id="menu-reading"></button><button id="menu-music"></button></main>').window;
 disableWorldDestinations(document,'3D unavailable');
 for(const id of ['[data-jump]','[data-underworld-place]','[data-night-place]','#menu-other-world','#quality'])assert.equal(document.querySelector(id).disabled,true);
 for(const id of ['#menu-reading','#menu-music'])assert.equal(document.querySelector(id).disabled,false);
});
test('drawer closure restores visible opener or the site menu when its original menu item is hidden',()=>{
 const {document}=new JSDOM('<button id="site-menu-button">Menu</button><nav hidden><button id="opener">Places</button></nav><button id="visible">Other opener</button>').window;
 for(const b of document.querySelectorAll('button'))b.getClientRects=()=>[{}];
 restoreDrawerFocus(document.getElementById('opener'),document);assert.equal(document.activeElement.id,'site-menu-button');
 restoreDrawerFocus(document.getElementById('visible'),document);assert.equal(document.activeElement.id,'visible');
});
