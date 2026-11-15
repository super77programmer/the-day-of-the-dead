import test from 'node:test';import assert from 'node:assert/strict';import {createRendererWithDiagnostics} from '../src/world/renderer-diagnostics.mjs';
class Canvas extends EventTarget{error(message){const event=new Event('webglcontextcreationerror');event.statusMessage=message;this.dispatchEvent(event);}}
test('successful renderer keeps the supplied canvas and removes the temporary error listener',()=>{
 const canvas=new Canvas(),renderer={};let calls=0;const original=canvas.removeEventListener.bind(canvas);canvas.removeEventListener=(...args)=>{calls++;original(...args);};
 assert.equal(createRendererWithDiagnostics(canvas,c=>{assert.equal(c,canvas);return renderer;}),renderer);assert.equal(calls,1);
});
test('a context failure exposes the browser reason while retaining the original error',()=>{
 const original=new Error('Error creating WebGL context.');
 assert.throws(()=>createRendererWithDiagnostics(new Canvas(),canvas=>{canvas.error('WebGL is disabled');canvas.error('WebGL is disabled');throw original;}),error=>error.cause===original&&error.message==='Error creating WebGL context.\nBrowser graphics: WebGL is disabled');
});
test('a failure without browser detail preserves the original error',()=>{
 const original=new Error('No context');assert.throws(()=>createRendererWithDiagnostics(new Canvas(),()=>{throw original;}),error=>error===original);
});
