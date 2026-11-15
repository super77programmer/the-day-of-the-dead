import test from 'node:test';import assert from 'node:assert/strict';
import {classifyRenderer,contextAntialias,detectGraphicsBackend,probeGraphicsBackend} from '../src/world/graphics-capability.mjs';

test('known CPU rasterisers are identified as software',()=>{
 for(const name of [
  'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
  'Google SwiftShader','llvmpipe (LLVM 15.0.6, 256 bits)','softpipe',
  'Microsoft Basic Render Driver','Mesa OffScreen','Software Rasterizer',
 ])assert.equal(classifyRenderer(name),'software',name);
});

test('real GPUs stay hardware so multisampling is preserved',()=>{
 for(const name of [
  'ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)',
  'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'Adreno (TM) 730','Mali-G710','Apple GPU','Intel(R) UHD Graphics 620',
 ])assert.equal(classifyRenderer(name),'hardware',name);
});

test('a missing or blocked renderer string is unknown, never assumed software',()=>{
 for(const value of [undefined,null,'','   ',42])assert.equal(classifyRenderer(value),'unknown');
});

test('only a positively identified software backend disables multisampling',()=>{
 assert.equal(contextAntialias('software'),false);
 assert.equal(contextAntialias('hardware'),true);
 assert.equal(contextAntialias('unknown'),true);
});

test('the probe reads the unmasked renderer and always releases its context',()=>{
 let lost=0;const gl={getExtension:name=>name==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:name==='WEBGL_lose_context'?{loseContext(){lost++;}}:null,getParameter:()=>llvmpipe};
 const llvmpipe='llvmpipe (LLVM 15.0.6, 256 bits)';
 assert.equal(detectGraphicsBackend(()=>gl),'software');assert.equal(lost,1);
});

test('a privacy mode that blocks the extension keeps multisampling and still releases the context',()=>{
 let lost=0;const gl={getExtension:name=>name==='WEBGL_lose_context'?{loseContext(){lost++;}}:null,getParameter(){throw new Error('blocked');}};
 assert.equal(detectGraphicsBackend(()=>gl),'unknown');assert.equal(lost,1);
});

test('probe failures fall back to unknown instead of breaking world startup',()=>{
 assert.equal(detectGraphicsBackend(()=>undefined),'unknown');
 assert.equal(detectGraphicsBackend(()=>{throw new Error('no webgl');}),'unknown');
 assert.equal(probeGraphicsBackend(undefined),'unknown');
});

test('the probe asks for a cheap 1x1 context and falls back to WebGL 1',()=>{
 const requests=[];const gl={getExtension:()=>null,getParameter:()=>'Apple GPU'};
 const doc={createElement:()=>({width:0,height:0,getContext(type,attributes){requests.push({type,attributes,width:this.width,height:this.height});return type==='webgl'?gl:null;}})};
 assert.equal(probeGraphicsBackend(doc),'unknown');
 assert.deepEqual(requests.map(r=>r.type),['webgl2','webgl']);
 assert.equal(requests[0].attributes.antialias,false);assert.equal(requests[0].width,1);assert.equal(requests[0].height,1);
});
