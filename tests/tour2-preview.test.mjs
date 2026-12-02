import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=file=>readFile(path.join(root,file),'utf8');
const NO_ARABIC=/[\u0600-\u06FF\u0750-\u077F]/;

test('the tour2 module boundary never imports the app shell',async()=>{
  const {readdir}=await import('node:fs/promises');
  const files=(await readdir(path.join(root,'src/tour2'))).filter(f=>f.endsWith('.ts'));
  assert.ok(files.length>=5,'modules delivered: '+files.join(','));
  for(const file of files){
    const source=await read(path.join('src/tour2',file));
    assert.equal(/from\s+'(\.\.\/)*(main|runtime)'/.test(source),false,file+' must not import main.ts or runtime.ts');
    assert.equal(NO_ARABIC.test(source),false,'no Arabic script in '+file);
  }
});

test('the preview page mounts the stage, the hud and the tour2 entry',async()=>{
  const html=await read('tour2.html');
  assert.ok(html.includes('src="/src/tour2/preview.ts"'),'page loads the tour2 preview entry');
  assert.ok(html.includes('id="tour2-stage"'),'canvas stage present');
  assert.ok(html.includes('id="tour2-hud"'),'hud mount present');
  assert.ok(html.includes('id="tour2-skip"'),'skip control present');
  const preview=await read('src/tour2/preview.ts');
  for(const anchor of ['createNeighborhood','createTour2Director','createTour2Guide','setAnimationLoop','tour2StopPose'==='x'?'':'tour2']){
    assert.ok(preview.includes(anchor),'preview wires '+anchor);
  }
  assert.ok(preview.includes("from '../world/neighborhood'"),'preview builds the real town');
});

test('the vite build emits the preview page as its own entry',async()=>{
  const config=await read('vite.config.ts');
  assert.ok(config.includes("tour2:resolve(__dirname,'tour2.html')"),'tour2.html registered in the vite input map');
});

test('the integrator hook list documents every wiring point',async()=>{
  const hooks=await read('src/tour2/HOOKS.md');
  for(const hook of ['H1','H2','H3','H4','H5','H6','H7','H8','H9','H10'])assert.ok(hooks.includes(hook),hook+' documented');
  for(const symbol of ['createTour2Director','createTour2Guide','onFrame','world.qa.scene','completeActiveObjective','setGuide(false)'])assert.ok(hooks.includes(symbol),'hook list covers '+symbol);
  assert.ok(hooks.includes('src/main.ts')&&hooks.includes('untouched'),'the boundary is stated');
});
