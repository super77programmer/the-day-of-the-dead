import '@fontsource/fraunces/latin-500.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import {createConcertPlayer} from './concert-player';
import {createCityAudio} from './city-audio';
import {closeSharedAudio} from './audio-manager';
import {musicTracks} from './music-scores.mjs';

const statusEl=document.querySelector<HTMLElement>('#status')!;
const scoreList=document.querySelector<HTMLElement>('#score-list');
const volumeSlider=document.querySelector<HTMLInputElement>('#score-volume');
const stopAllBtn=document.querySelector<HTMLButtonElement>('#stop-all-audio');
const concertButtons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-track]'));

let activeScoreId:string|null=null;
let concertActive=false;
const cityAudio=createCityAudio();

function syncPlayingBadge(){
 document.body.dataset.playing=String(concertActive||activeScoreId!==null);
}

function stopScore(){
 if(!activeScoreId)return;
 activeScoreId=null;
 void cityAudio.setEnabled(false);
 scoreList?.querySelectorAll<HTMLButtonElement>('[data-score-id]').forEach(btn=>{
  btn.setAttribute('aria-pressed','false');
  const badge=btn.querySelector('.lr-badge');
  if(badge)badge.textContent=btn.dataset.bpm||'Play';
 });
 syncPlayingBadge();
}

const player=createConcertPlayer({
 mount:document.querySelector<HTMLElement>('#player')!,
 track:index=>{
  concertActive=index!==null&&index>=0;
  concertButtons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.track)===index)));
  syncPlayingBadge();
 },
 clock:()=>{},
 status:message=>{statusEl.textContent=message;},
 ended:()=>{
  concertActive=false;
  concertButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
  statusEl.textContent='Both recordings complete.';
  syncPlayingBadge();
 },
});

concertButtons.forEach(b=>{
 b.onclick=()=>{
  stopScore();
  concertActive=true;
  syncPlayingBadge();
  player.play(Number(b.dataset.track),true);
 };
});

if(scoreList){
 scoreList.innerHTML=musicTracks.map((t,idx)=>`<button class="lr-track-btn" type="button" data-score-id="${t.id}" data-bpm="${t.bpm} BPM" aria-pressed="false"><span><span class="lr-track-title">0${idx+1} · ${t.title}</span><span class="lr-track-meta">${t.subtitle}</span></span><span class="lr-badge">${t.bpm} BPM</span></button>`).join('');
 scoreList.addEventListener('click',ev=>{
  const btn=ev.target instanceof Element?ev.target.closest<HTMLButtonElement>('[data-score-id]'):null;
  if(!btn)return;
  const id=btn.dataset.scoreId!;
  if(activeScoreId===id){
   stopScore();
   statusEl.textContent='Procedural suite paused. Choose a recording or suite to resume.';
   return;
  }
  player.stop();
  concertActive=false;
  concertButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
  activeScoreId=id;
  cityAudio.selectTrack(id);
  void cityAudio.enable().then(()=>{
   cityAudio.update({position:[-19.5,1.75,-31.2],paused:false,ducked:false,quiet:false});
  });
  scoreList.querySelectorAll<HTMLButtonElement>('[data-score-id]').forEach(el=>{
   const on=el.dataset.scoreId===id;
   el.setAttribute('aria-pressed',String(on));
   const badge=el.querySelector('.lr-badge');
   if(badge)badge.textContent=on?'Playing':(el.dataset.bpm||'Play');
  });
  const meta=musicTracks.find(t=>t.id===id);
  statusEl.textContent=`Playing original suite: ${meta?.title??id} (${meta?.subtitle??''}).`;
  syncPlayingBadge();
 });
}

if(volumeSlider){
 volumeSlider.value=String(Math.round(cityAudio.volume*100));
 volumeSlider.oninput=()=>{
  cityAudio.setVolume(Number(volumeSlider.value)/100);
 };
}

if(stopAllBtn){
 stopAllBtn.onclick=()=>{
  stopScore();
  player.stop();
  concertActive=false;
  concertButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
  statusEl.textContent='Audio stopped. Choose a recording or original score suite to begin.';
  syncPlayingBadge();
 };
}

window.addEventListener('pagehide',event=>{
 stopScore();
 if(event.persisted){
  player.stop();
  concertActive=false;
  concertButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
  statusEl.textContent='Choose a recording or original score suite to begin.';
  syncPlayingBadge();
 }else{
  player.dispose();
  cityAudio.dispose();
  closeSharedAudio();
 }
});
