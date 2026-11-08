import test from 'node:test';import assert from 'node:assert/strict';
import {musicTracks,buildMusicScore,youtubePlaylistId} from '../src/music-scores.mjs';
test('six distinct original compositions have complete bars and finite bounded event schedules',()=>{
 assert.equal(musicTracks.length,6);assert.equal(new Set(musicTracks.map(t=>JSON.stringify(t.bars))).size,6);
 for(const track of musicTracks){assert.equal(track.bars.length,16);assert.equal(track.harmony.length,16);for(const bar of track.bars)assert.equal(bar.reduce((sum,n)=>sum+n[1],0),3);
 const{score,period}=buildMusicScore(track.id);assert.ok(period>25&&period<50);assert.ok(score.length<300);let time=-1;
 for(const event of score){assert.ok(Number.isFinite(event.time)&&event.time>=time&&event.time<period);assert.ok(event.duration>0&&Number.isFinite(event.duration));assert.ok(event.level>0&&event.level<=.33);assert.ok(event.note>=40&&event.note<=84);time=event.time;}
 }
 assert.deepEqual(buildMusicScore('unknown'),buildMusicScore(musicTracks[0].id));
});
test('playlist playback permits HTTPS YouTube IDs without accepting other origins or markup',()=>{
 const id='PL1234567890abcd_-';for(const host of ['www.youtube.com','music.youtube.com','m.youtube.com','youtube.com'])assert.equal(youtubePlaylistId(`https://${host}/playlist?list=${id}`),id);
 for(const value of ['javascript:alert(1)','https://evil.test/playlist?list='+id,'https://youtube.com.evil.test/?list='+id,'http://youtube.com/?list='+id,'https://user@youtube.com/?list='+id,'https://youtube.com:444/?list='+id,'https://youtube.com/?list=short','https://youtube.com/?list=%22%3E%3Cscript%3E','not a URL'])assert.equal(youtubePlaylistId(value),null);
});
