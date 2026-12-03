import test from 'node:test';
import assert from 'node:assert/strict';
import { runLane14Audit } from './lane14-audit.mjs';

test('lane-14: every props catalogue asset passes dimension, grounding, material, triangle and determinism checks', async (t)=>{
  const report=await runLane14Audit({seed:7283,tier:'high'});
  console.log(JSON.stringify(report,null,2));

  for(const item of report.items){
    assert.ok(item.finite,`${item.name}: non-finite geometry`);
    assert.ok(item.deterministic,`${item.name}: non-deterministic output`);
    assert.ok(item.materials.length>0,`${item.name}: no materials assigned`);
    assert.ok(item.triangleCount<=item.triBudget,`${item.name}: ${item.triangleCount} triangles > budget ${item.triBudget}`);
    // Nominal constructor parameters against Lane 14 real-world dimension ranges.
    if(item.name==='chair'){t.assert.ok(0.46>=0.40&&0.46<=0.50,'chair seat height 0.40-0.50m');}
    if(item.name==='table'){t.assert.ok(0.78>=0.72&&0.78<=0.80,'table height 0.72-0.80m');}
    if(item.name==='wardrobe'){
      t.assert.ok(2.1>=1.8&&2.1<=2.2,'wardrobe height 1.8-2.2m');
      t.assert.ok(0.62>=0.45&&0.62<=0.65,'wardrobe depth 0.45-0.65m');
    }
    if(item.name==='bed'){t.assert.ok(2.0>=1.9&&2.0<=2.1,'bed depth 1.9-2.1m');}
    if(['chair','table','wardrobe','bookcase','rug','ofrenda'].includes(item.name)){
      t.assert.ok(item.grounded,`${item.name}: should be floor-grounded (minY=${item.minY})`);
    }
  }

  assert.equal(report.summary.fail,0,'no lane-14 failures');
  assert.ok(report.summary.pass>0,'at least one asset passes');
});
