import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyRenderer,contextAntialias,detectGraphicsBackend,probeGraphicsBackend} from '../src/world/graphics-capability.mjs';

test('known CPU rasterisers are classified as software',()=>{
 for(const name of ['SwiftShader','llvmpipe (LLVM 15.0.6, 256 bits)','softpipe','Microsoft Basic Render Driver','Mesa OffScreen','Software Rasterizer'])
  assert.equal(classifyRenderer(name),'software',name);
});

test('common physical GPU renderer strings remain hardware',()=>{
 for(const name of ['ANGLE Metal Renderer: Apple M1 Pro','NVIDIA GeForce RTX 3060','Adreno (TM) 730','Mali-G710','Apple GPU','Intel UHD Graphics 620'])
  assert.equal(classifyRenderer(name),'hardware',name);
});

test('empty or inaccessible renderer details remain unknown',()=>{
 for(const value of [undefined,null,'','  ',42])assert.equal(classifyRenderer(value),'unknown');
});

test('multisampling changes only for positively identified software backends',()=>{
 assert.equal(contextAntialias('software'),false);
 assert.equal(contextAntialias('hardware'),true);
 assert.equal(contextAntialias('unknown'),true);
});

test('the renderer probe reads the unmasked name and releases its context',()=>{
 let lost=0;
 const gl={
  getExtension:name=>name==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:name==='WEBGL_lose_context'?{loseContext(){lost++;}}:null,
  getParameter:()=> 'llvmpipe (LLVM 15.0.6, 256 bits)',
 };
 assert.equal(detectGraphicsBackend(()=>gl),'software');assert.equal(lost,1);
});

test('privacy restrictions keep multisampling and still release the temporary context',()=>{
 let lost=0;
 const gl={getExtension:name=>name==='WEBGL_lose_context'?{loseContext(){lost++;}}:null,getParameter(){throw new Error('blocked');}};
 assert.equal(detectGraphicsBackend(()=>gl),'unknown');assert.equal(lost,1);
});

test('failed or unavailable probes fall back to unknown without blocking startup',()=>{
 assert.equal(detectGraphicsBackend(()=>undefined),'unknown');
 assert.equal(detectGraphicsBackend(()=>{throw new Error('no WebGL');}),'unknown');
 assert.equal(probeGraphicsBackend(undefined),'unknown');
});

test('the probe requests a tiny unmultisampled context and falls back to WebGL 1',()=>{
 const requests=[];
 const gl={getExtension:()=>null,getParameter:()=> 'Apple GPU'};
 const doc={createElement:()=>({width:0,height:0,getContext(type,attributes){requests.push({type,attributes,width:this.width,height:this.height});return type==='webgl'?gl:null;}})};
 assert.equal(probeGraphicsBackend(doc),'unknown');
 assert.deepEqual(requests.map(r=>r.type),['webgl2','webgl']);
 assert.equal(requests[0].attributes.antialias,false);assert.equal(requests[0].width,1);assert.equal(requests[0].height,1);
});

test('shader info logs stay enabled everywhere except a known software rasteriser',async()=>{
 const {shaderDiagnostics}=await import('../src/world/graphics-capability.mjs');
 assert.equal(shaderDiagnostics('hardware'),true,'real GPUs keep full shader diagnostics');
 assert.equal(shaderDiagnostics('unknown'),true,'an unidentified backend is never degraded');
 assert.equal(shaderDiagnostics('software'),false,'only a CPU rasteriser skips the blocking log fetch');
});
