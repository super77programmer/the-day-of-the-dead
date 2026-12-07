import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const body=name=>{const at=main.indexOf('function '+name+'(');assert.ok(at>=0,name+' exists');return main.slice(at,main.indexOf('\n}',at));};

test('the music-led route keeps the memory stop and the scenic route crosses automatically',()=>{
 const advance=body('advanceMusicTour');
 assert.match(advance,/if\(frame.phase!=='living'\)\{\s*finishGuidedLivingTour\(\);\s*return;/);
 assert.doesNotMatch(advance,/startScoreCrossing|setAfterlifeTour/);
 assert.match(body('finishGuidedLivingTour'),/placeAt\(1\);\s*theatreCrossingPending=true;\s*finishJourney\(\);/);
 assert.match(body('advanceJourney'),/beginEditionScenic\('living',[\s\S]*?theatreCrossingPending=false;beginCrossing\(\)/);
 assert.match(body('finishJourney'),/showMemory\(true\)/);
 assert.match(body('beginCrossing'),/world!\.startFinale/);
 assert.match(main,/\$\('#skip-finale'\)\.onclick=skipCrossing;/);
 const skip=body('skipCrossing');
 assert.match(skip,/detachMusicTour\(\);world\.cancelFinale\(\);enterOtherWorld\('terrace'\);syncWorldSoundtrack\(true\)/);
 assert.match(skip,/world\.skipFinale\(\)/);
 assert.match(body('detachMusicTour'),/\$\('#skip-finale'\)\.hidden=true/);
});

test('Escape cancels an active crossing before any other Escape behaviour except a study',()=>{
 const handler=main.slice(main.indexOf("if(e.key==='Escape'"));
 assert.ok(handler.indexOf('crossingActive())cancelCrossing()')<handler.indexOf('world?.exploringUnderworld)returnToLivingWorld()'));
 const cancel=body('cancelCrossing');
 for(const step of ['world.cancelFinale()','exitEnding()','placeAt(1)','syncWorldSoundtrack(false)','inputObserver?.enable()','announce('])assert.ok(cancel.includes(step),step);
});
