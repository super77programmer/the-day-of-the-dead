import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createProjectAdventure} from '../src/project-games.mjs';
import {sourceURL} from './helpers/source-loader.mjs';
const {createFieldQuestions}=await import(await sourceURL(new URL('../src/field-questions.ts',import.meta.url).pathname));
test('a discovered question keeps the camera in place, saves an independent subject and releases movement on Escape',()=>{
 const dom=new JSDOM('<main></main>',{url:'https://example.test'});
 for(const key of ['document','HTMLElement','Element','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','HTMLFormElement','KeyboardEvent','Event','FormData'])globalThis[key]=dom.window[key];
 const model=createProjectAdventure(dom.window.localStorage);let blocked=false,inspections=0;
 const field=createFieldQuestions({mount:document.querySelector('main'),storage:dom.window.localStorage,model,world:()=>({setInteractionBlocked:v=>blocked=v}),prepare(){},inspect(){inspections++;},show(){},announce(){}});
 assert.equal(model.active,false);field.update({id:'anatomy',name:'Skeleton'},false);
 document.getElementById('field-discovery').click();assert.equal(field.active,true);assert.equal(blocked,true);assert.deepEqual(field.found,['anatomy']);
 document.querySelector('[data-field-check]').click();assert.equal(model.round('anatomy'),1);assert.equal(model.round('story'),0);assert.equal(inspections,0);
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(field.active,false);assert.equal(blocked,false);dom.window.close();
});
