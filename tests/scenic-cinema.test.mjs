import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';
import {SCENIC_OPERA_SECONDS,scenicMelodyAt,scenicOperaAt} from '../src/world/scenic-opera.mjs';
import {afterlifeSpiritPose,scenicEscortReturn} from '../src/world/afterlife-layout.mjs';

test('the scenic opera opens and closes on its 40-second score and quotes the household melody',()=>{
 assert.equal(SCENIC_OPERA_SECONDS,40);
 assert.equal(scenicOperaAt(0).curtain,0);
 assert.equal(scenicOperaAt(3.75).curtain,.5);
 assert.equal(scenicOperaAt(5).curtain,1);
 assert.match(scenicOperaAt(12.5).cue.name,/singer/);
 assert.match(scenicOperaAt(20).cue.name,/Guitar and piano/);
 assert.match(scenicOperaAt(35).cue.name,/bows/);
 assert.equal(scenicOperaAt(38.75).curtain,.5);
 assert.equal(scenicOperaAt(40).done,true);
 assert.equal(scenicOperaAt(40).curtain,0);
 assert.equal(scenicOperaAt(0,true).curtain,1);
 for(let beat=0;beat<16;beat++){
  const theme=scenicMelodyAt(beat,'house');
  if(theme.length)assert.equal(scenicMelodyAt(beat+16,'opera')[0].midi,theme[0].midi);
 }
 assert.deepEqual(scenicMelodyAt(64,'opera'),[]);
 const returnPose=afterlifeSpiritPose(scenicEscortReturn).position;
 assert.ok(returnPose[1]<86&&returnPose[2]>-120,'sightseeing returns outside the opera before the escort');
});

test('the cinema reuses captioned interviews and revokes local group assets when switching or closing',async()=>{
 const path=fileURLToPath(new URL('../src/project-cinema.ts',import.meta.url));
 const {projectCinemaHTML,bindProjectCinema}=await import(await sourceURL(path));
 const {window}=new JSDOM(projectCinemaHTML());
 const screen=[];
 const made=[],revoked=[];
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=file=>{made.push(file.name);return 'blob:local-film';};
 URL.revokeObjectURL=url=>revoked.push(url);
 try{
  window.HTMLMediaElement.prototype.load=function(){};
  window.HTMLMediaElement.prototype.pause=function(){};
  window.HTMLMediaElement.prototype.play=async function(){};
  const root=window.document.body,player=root.querySelector('video');
  const close=bindProjectCinema(root,video=>screen.push(video));
  const choice=id=>root.querySelector(`[data-language-film="${id}"]`).click();
  choice('fr');
  assert.equal(player.querySelector('source').getAttribute('src'),'/project/interviews/fr.mp4');
  assert.equal(player.querySelector('track').getAttribute('src'),'/project/interviews/fr.vtt');
  assert.equal(screen.at(-1),player);
  choice('group');
  assert.equal(screen.at(-1),null);
  assert.equal(player.hidden,true);
  const input=root.querySelector('#group-film-file');
  const file=new window.File(['film'], 'group.mp4',{type:'video/mp4'});
  Object.defineProperty(input,'files',{value:[file]});
  input.dispatchEvent(new window.Event('change'));
  assert.deepEqual(made,['group.mp4']);
  assert.equal(player.getAttribute('src'),'blob:local-film');
  choice('de');
  assert.deepEqual(revoked,['blob:local-film']);
  assert.equal(player.querySelector('track').getAttribute('src'),'/project/interviews/de.vtt');
  close();
  assert.equal(screen.at(-1),null);
  assert.equal(player.hidden,true);
  assert.equal(player.children.length,0);
 }finally{
  URL.createObjectURL=create;URL.revokeObjectURL=revoke;window.close();
 }
});

test('every Task Sheet 3 French sentence is captioned over audible recorded speech',async()=>{
 const folder=new URL('../public/project/interviews/',import.meta.url);
 const source=JSON.parse(await readFile(new URL('../src/language-interviews.json',import.meta.url),'utf8')).fr;
 const captions=await readFile(new URL('fr.vtt',folder),'utf8');
 const rows=captions.trim().split(/\n\s*\n/).slice(1).map(row=>row.split('\n'));
 const normalized=s=>s.trim().replace(/\s+/gu,' ');
 const script=source.turns.map(turn=>turn.text).join(' ');
 assert.equal(source.turns.length,8);
 assert.equal([...script.matchAll(/[.!?](?=\s|$)/g)].length,10);
 assert.equal(normalized(rows.map(row=>row.slice(1).join(' ')).join(' ')),normalized(script));
 assert.match(script,/Bonjour.*Montréal.*Pourquoi.*j’entends de la musique.*Au revoir/u);
 const rate=8000;
 const audio=spawnSync('ffmpeg',['-v','error','-i',fileURLToPath(new URL('fr.mp4',folder)),'-map','0:a','-ac','1','-ar',String(rate),'-f','s16le','-']);
 assert.equal(audio.status,0,audio.stderr.toString());
 const seconds=t=>t.split(':').reduce((total,n)=>total*60+Number(n),0);
 for(const [timing] of rows){
  const [start,end]=timing.split(' --> ').map(seconds);
  let active=0;
  for(let i=Math.floor(start*rate)*2;i<Math.floor(end*rate)*2;i+=2){
   if(Math.abs(audio.stdout.readInt16LE(i))>300)active++;
  }
  assert.ok(active>rate*.15,`audible PCM found in cue ${timing}`);
 }
});
