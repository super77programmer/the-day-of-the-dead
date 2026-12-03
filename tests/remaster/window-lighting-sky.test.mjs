/**
 * REMASTER R1 — Lighting / Window / Sky proof test.
 *
 * Runs the headless audit (tests/remaster/audit-window-lighting.mjs) and fails
 * the test on any defect in this set's bar: every window has lit glass, an
 * outside view/glow and curtains; every window contributes a light shaft merged
 * into one draw; ambient + hemisphere lights and fog are present; the sky dome
 * with moon is built; and every lighting preset (incl. Warm Hearth Glow)
 * materialises real lights. Also asserts no OWNED mesh blocks the camera at
 * both 1366x768 and 1920x1080.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const run=promisify(execFile);
const here=fileURLToPath(new URL('.',import.meta.url));
const audit=path.join(here,'audit-window-lighting.mjs');

function parseAudit(stdout){
  // The audit prints a "DEFECTS (N):" line or "DEFECTS: 0".
  const m=stdout.match(/DEFECTS(?:\s*\((\d+)\))?:\s*(\d+)/);
  const count=m?Number(m[2]):NaN;
  const defects=stdout.split('\n').filter(l=>l.trim().startsWith('- ')).map(l=>l.replace(/^\s*-\s*/,''));
  return {count,defects};
}

test('lighting/window/sky audit has zero defects for this set',async()=>{
  let out='';
  try{
    const result=await run(process.execPath,[audit],{maxBuffer:64*1024*1024});
    out=result.stdout;
  }catch(error){
    // The audit exits 1 when there are defects; capture its stdout.
    out=(error).stdout??'';
  }
  // Strip the data: URL noise that the source-loader emits.
  const clean=out.split('\n').filter(l=>!l.startsWith('data:')).join('\n');
  const {count:cleanCount,defects:cleanDefects}=parseAudit(clean);
  assert.equal(cleanCount,0,`expected 0 defects, got ${cleanCount}:\n${cleanDefects.join('\n')}`);
});

test('every window has lit glass, an outside view and curtains',async()=>{
  let out='';
  try{out=(await run(process.execPath,[audit])).stdout;}catch(e){out=(e).stdout??'';}
  const clean=out.split('\n').filter(l=>!l.startsWith('data:')).join('\n');
  assert.match(clean,/lit glass: 8\/8/,'all 8 windows must have lit emissive glass');
  assert.match(clean,/outside view: 8\/8/,'all 8 windows must have an outside view/glow');
  assert.match(clean,/curtain panels: \d+/,'windows must have curtain panels');
  assert.match(clean,/shafts: 8\/8/,'all 8 windows must contribute a light shaft');
});

test('window light shafts are merged into a single draw',async()=>{
  let out='';
  try{out=(await run(process.execPath,[audit])).stdout;}catch(e){out=(e).stdout??'';}
  const clean=out.split('\n').filter(l=>!l.startsWith('data:')).join('\n');
  assert.match(clean,/merged shaft field: 1 mesh/,'the window shaft field must be one merged mesh');
  assert.match(clean,/collecting 8 shafts/,'the merged field must collect all 8 window shafts');
});

test('ambient, hemisphere, fog and the sky dome are present',async()=>{
  let out='';
  try{out=(await run(process.execPath,[audit])).stdout;}catch(e){out=(e).stdout??'';}
  const clean=out.split('\n').filter(l=>!l.startsWith('data:')).join('\n');
  assert.match(clean,/ambient=true/,'an AmbientLight must be present');
  assert.match(clean,/hemisphere=true/,'a HemisphereLight must be present');
  assert.match(clean,/scene fog: present/,'scene fog must be present');
  assert.match(clean,/sky dome: present/,'the night sky dome must be present');
});

test('every lighting preset incl. Warm Hearth Glow materialises real lights',async()=>{
  let out='';
  try{out=(await run(process.execPath,[audit])).stdout;}catch(e){out=(e).stdout??'';}
  const clean=out.split('\n').filter(l=>!l.startsWith('data:')).join('\n');
  assert.match(clean,/presets applied: 5/,'all five presets must be applied');
  assert.match(clean,/warm-hearth-glow=3/,'Warm Hearth Glow must materialise 3 lights');
});
