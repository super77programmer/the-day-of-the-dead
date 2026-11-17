import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const body=name=>{const at=main.indexOf('function '+name+'(');assert.ok(at>=0,name+' exists');return main.slice(at,main.indexOf('\n}',at));};

test('the soundtrack crosses seamlessly into the Afterlife and the crossing keeps its skip action',()=>{
 assert.match(body('advanceMusicTour'),/startScoreCrossing/);
 assert.match(body('advanceMusicTour'),/setScoreCrossing/);
 assert.match(body('advanceMusicTour'),/setAfterlifeTour/);
 assert.match(body('finishJourney'),/showMemory\(true\)/);
 assert.match(body('beginCrossing'),/world!\.startFinale/);
 assert.match(main,/\$\('#skip-finale'\)\.onclick=skipCrossing;/);
 const skip=body('skipCrossing');
 assert.match(skip,/detachMusicTour\(\);world\.cancelFinale\(\);afterlifeStoryUI\.start\(true\);syncWorldSoundtrack\(true\)/);
 assert.match(skip,/world\.skipFinale\(\)/);
 assert.match(body('detachMusicTour'),/\$\('#skip-finale'\)\.hidden=true/);
});

test('Escape cancels an active crossing before any other Escape behaviour except a study',()=>{
 const handler=main.slice(main.indexOf("if(e.key==='Escape'"));
 assert.ok(handler.indexOf('crossingActive())cancelCrossing()')<handler.indexOf('world?.exploringUnderworld)exitUnderworldExplore()'));
 const cancel=body('cancelCrossing');
 for(const step of ['world.cancelFinale()','exitEnding()','afterlifeStoryUI.close()','placeAt(1)','syncWorldSoundtrack(false)','inputObserver?.enable()','announce('])assert.ok(cancel.includes(step),step);
});
