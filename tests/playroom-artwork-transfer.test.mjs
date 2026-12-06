import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const home=read('src/world/upper-home.ts').toString();
const board=read('src/world/learning-objects.ts').toString();
const files=read('src/main.ts').toString();

test('3D Playroom loads smaller lossless covers and disc while downloads keep their original PNGs',()=>{
 for(const [id,width,height] of [['cd-front',1417,1417],['cd-back',1772,1394],['game-disc',1417,1417]]){
  const url='/textures/playroom/'+id+'.webp', original='/project/'+id+'.png';
  const webp=read('public'+url), png=read('public'+original);
  assert.equal(webp.toString('ascii',8,12),'WEBP');
  assert.equal(webp.toString('ascii',12,16),'VP8L');
  assert.equal(webp[20],0x2f);
  const dimensions=webp.readUInt32LE(21);
  assert.deepEqual([(dimensions&0x3fff)+1,((dimensions>>>14)&0x3fff)+1],[width,height]);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
  assert.ok(webp.length<png.length);
  assert.ok(home.includes(url)&&!home.includes(original));
  if(id!=='game-disc')assert.ok(board.includes(url));
  assert.ok(files.includes(original));
 }
});
