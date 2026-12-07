import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import ts from 'typescript';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeFraming,afterlifeStoryArc,afterlifeStoryFunction} from '../src/afterlife-framing.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {createAfterlifeJourney} from '../src/afterlife-journey.mjs';

test('the city map explains each destination through its role in the remembrance story',async()=>{
 const dom=new JSDOM('<main></main>'),document=dom.window.document;
 const source=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 const parsed=ts.createSourceFile('main.ts',source,ts.ScriptTarget.Latest,true);
 const declaration=parsed.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='openAfterlifeMap');
 const code=ts.transpileModule(declaration.getText(parsed),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 const visits=[],labels=Object.fromEntries(afterlifePlaces.map(place=>[place.id,place.name]));
 const environment={afterlifeFraming,afterlifeStoryArc,afterlifeStoryFunction,document,underworldOrder:afterlifePlaces.map(p=>p.id),underworldLabels:labels,underworldDest:'terrace',dialog:{close(){}},enterOtherWorld:id=>visits.push(id),showDrawer:html=>document.querySelector('main').innerHTML=html};
 new Function(...Object.keys(environment),code+';openAfterlifeMap();')(...Object.values(environment));
 const map=document.querySelector('main');
 assert.ok(map.textContent.includes(afterlifeFraming.label));
 assert.ok(map.textContent.includes(afterlifeFraming.short));
 assert.ok(map.textContent.includes(afterlifeFraming.theatre));
 assert.equal(map.querySelectorAll('ol li').length,5);
 const buttons=[...map.querySelectorAll('[data-afterlife-map]')];assert.equal(buttons.length,afterlifePlaces.length);
 buttons.forEach((button,i)=>{assert.ok(button.querySelector('small').textContent.length>25);assert.equal(afterlifePlaces[i].storyFunction,afterlifeStoryFunction(button.dataset.afterlifeMap));button.click();});
 assert.deepEqual(visits,afterlifePlaces.map(p=>p.id));
 dom.window.close();
});

test('the first-stop fiction label stays visible even when the mobile story text is collapsed',async()=>{
 const previousDocument=globalThis.document,previousMatchMedia=globalThis.matchMedia;
 const dom=new JSDOM('<main></main>');globalThis.document=dom.window.document;globalThis.matchMedia=()=>({matches:false});
 try{
  const {createAfterlifeJourneyUI}=await import(await sourceURL(new URL('../src/afterlife-journey-ui.ts',import.meta.url).pathname));
  const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model:createAfterlifeJourney(null),visit(){},near:()=>true,changed(){},returnHome(){}});
  ui.start(true);
  const label=document.querySelector('[data-story-setting]');assert.ok(label.textContent.includes(afterlifeFraming.label));
  assert.equal(label.closest('details'),null);assert.equal(document.querySelector('.afterlife-story-text').open,false);
  assert.ok(document.querySelector('.afterlife-story-text').textContent.includes(afterlifeFraming.clothing));
 }finally{dom.window.close();globalThis.document=previousDocument;globalThis.matchMedia=previousMatchMedia;}
});
