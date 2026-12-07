/** Short performance for the seated scenic route. The standalone opera keeps its full score. */
export const SCENIC_OPERA_SECONDS = 40;
export const SCENIC_BEAT_SECONDS = .625;
const cues = [
  {beat:0, name:'The house settles', dance:'aria'},
  {beat:4, name:'The curtain rises', dance:'entrada'},
  {beat:8, name:'The dancers enter', dance:'entrada'},
  {beat:20, name:'The singer carries the melody', dance:'aria'},
  {beat:32, name:'Guitar and piano answer', dance:'zapateado'},
  {beat:44, name:'The whole company joins', dance:'finale'},
  {beat:56, name:'The company bows', dance:'finale'},
  {beat:60, name:'The curtain falls', dance:'aria'},
];

const ease = n => {const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};

export function scenicOperaAt(seconds, reducedMotion=false) {
  const time=Math.max(0,Math.min(SCENIC_OPERA_SECONDS,Number.isFinite(seconds)?seconds:0));
  const pulse=time/SCENIC_BEAT_SECONDS;
  const beat=Math.floor(pulse);
  const cue=cues.findLast(entry=>entry.beat<=beat);
  return {time,beat,cue,bow:ease((pulse-56)/2)*ease((60-pulse)/2),curtain:reducedMotion?1:ease((pulse-4)/4)*ease((64-pulse)/4),done:time===SCENIC_OPERA_SECONDS};
}

// Original four-bar theme. The household, plaza and stage all quote these notes.
const melody = [74,null,77,76,74,null,69,null,72,74,77,null,76,72,74,null];
const bass = [50,45,48,50];

export function scenicMelodyAt(beat, arrangement) {
  if(!Number.isInteger(beat)||beat<0||beat>=64)return [];
  const part=beat%melody.length, lead=melody[part];
  const voice=arrangement==='house'?'guitar':beat>=20&&beat<32?'song':beat>=32&&beat<44?'piano':'guitar';
  const notes=lead===null?[]:[{midi:lead,voice}];
  if(arrangement!=='house'&&beat%4===0)notes.push({midi:bass[Math.floor(part/4)],voice:'guitar'});
  return notes;
}
