import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldCheckShaderErrors,configureShaderDiagnostics} from '../src/world/renderer-diagnostics.mjs';

test('keeps shader error diagnostics enabled for hardware and unknown backends, disabled only for software',()=>{
 assert.equal(shouldCheckShaderErrors('hardware'),true);
 assert.equal(shouldCheckShaderErrors('unknown'),true);
 assert.equal(shouldCheckShaderErrors('software'),false);
});

test('configureShaderDiagnostics updates renderer.debug.checkShaderErrors safely',()=>{
 const hw={debug:{checkShaderErrors:false}};
 assert.equal(configureShaderDiagnostics(hw,'hardware'),true);
 assert.equal(hw.debug.checkShaderErrors,true);

 const unk={debug:{checkShaderErrors:false}};
 assert.equal(configureShaderDiagnostics(unk,'unknown'),true);
 assert.equal(unk.debug.checkShaderErrors,true);

 const sw={debug:{checkShaderErrors:true}};
 assert.equal(configureShaderDiagnostics(sw,'software'),false);
 assert.equal(sw.debug.checkShaderErrors,false);

 assert.equal(configureShaderDiagnostics({},'software'),false);
});
