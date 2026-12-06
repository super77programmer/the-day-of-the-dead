import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';

const read=path=>readFileSync(new URL('../'+path, import.meta.url),'utf8');
const main=read('src/main.ts'),css=read('src/immersive-controls.css');
const {bindCinemaFilm}=await import(await sourceURL(resolve(import.meta.dirname,'../src/cinema-film.ts')));
const markup=main.match(/<div class="academic-cinema-player" id="cinema-french-player">[\s\S]+?<\/div>\s*<p data-film-status[^>]+><\/p>\s*<\/div>/)?.[0];

test('French controls sit outside the captioned video and sync with playback and seeking',async()=>{
 const doc = new JSDOM(markup);
 const previous = globalThis.document;
 globalThis.document = doc.window.document;
 try{
  const root=document.querySelector('#cinema-french-player');
  const video=root.querySelector('video'),bar=root.querySelector('[data-film-controls]');
  const play=bar.querySelector('[data-film-play]'),seek=bar.querySelector('[data-film-seek]');
  let paused=true;
  Object.defineProperty(video,'paused',{get:()=>paused});
  Object.defineProperty(video,'duration',{value:42.708});
  const emit=type=>video.dispatchEvent(new doc.window.Event(type));
  video.play=async()=>{paused=false;emit('play');};
  video.pause=()=>{paused=true;emit('pause');};
  bindCinemaFilm(root);
  assert.equal(video.controls,false);
  assert.equal(video.nextElementSibling,bar);
  assert.equal(bar.hidden,false);
  await play.onclick();
  assert.equal(play.textContent,'Pause');
  seek.value='10';seek.oninput();
  assert.equal(video.currentTime,10);
  emit('timeupdate');
  assert.equal(bar.querySelector('[data-film-clock]').value,'0:10 / 0:42');
  bar.querySelector('[data-film-mute]').click();
  assert.equal(video.muted,true);
  await play.onclick();
  assert.equal(play.textContent,'Play');
 }finally{globalThis.document=previous;doc.window.close();}
});

test('Data / Files uses a shared header and grid frame and preserves both pending filenames',()=>{
 const html=main.match(/<div id="data-files"[\s\S]*?<div id="world"/)?.[0];
 const doc=new JSDOM(html);
 try{
  assert.ok(doc.window.document.querySelector('.dfiles-frame > header .dfiles-title'));
  assert.ok(doc.window.document.querySelector('.dfiles-frame > .dfiles-shell'));
  assert.ok(doc.window.document.querySelector('.dfiles-header > #dfiles-close'));
 }finally{doc.window.close();}
 assert.match(css,/\.dfiles-shell\{width:100%;min-width:0/);
 assert.match(css,/body\[data-mode="data-files"\].*#site-menu-button/);
 for(const filename of ['class-video.mp4','english-chapters.pdf']){
  const line=main.split('\n').find(row=>row.includes(`pending:'${filename}'`));
  assert.match(line??'',/missing:true/);
 }
 assert.match(css,/#group-film-title,#group-film-pending\{color:#fff6e6\}/);
 assert.match(main,/id="build-id"[^>]*>\$\{buildStamp\}/);
 assert.match(main,/build\.textContent=buildStamp/);
});
