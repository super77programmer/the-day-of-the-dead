import { clamp } from './data.js';

export const STATIONS = [
  {
    name: 'Ofrenda FM', genre: 'BOLERO', bpm: 91, wave: 'triangle', rhythm: 'bolero',
    bass: [45, 43, 41, 40, 45, 48, 41, 40],
    chords: [[57,60,64,71],[55,59,62,69],[53,57,60,64],[52,56,59,62],[57,60,64,71],[60,64,67,71],[53,57,60,69],[52,56,59,62]],
    melody: [[76,0,74,72,0,71,72,0],[74,0,71,0,67,0,69,0],[72,0,69,67,0,64,65,0],[71,0,68,0,64,0,0,0],[72,76,0,79,0,76,74,0],[76,0,79,0,83,0,81,0],[81,0,79,77,0,76,72,0],[71,0,68,0,64,0,68,0]],
  },
  {
    name: 'Cumbia Naranja', genre: 'CUMBIA', bpm: 110, wave: 'square', rhythm: 'cumbia',
    bass: [43, 43, 41, 46, 43, 43, 41, 38],
    chords: [[55,58,62],[55,58,62],[53,57,60],[58,62,65],[55,58,62],[55,58,62],[53,57,60],[50,54,57]],
    melody: [[74,0,77,0,79,77,74,0],[70,0,74,0,77,74,72,0],[72,0,77,0,81,79,77,0],[77,0,74,0,70,0,72,0],[74,0,77,0,79,81,82,0],[82,0,79,77,0,74,70,0],[72,0,77,0,81,84,81,0],[78,0,74,0,69,0,66,0]],
  },
  {
    name: 'Indigo AM', genre: 'AMBIENT', bpm: 75, wave: 'sine', rhythm: 'indigo',
    bass: [40, 43, 45, 47, 40, 43, 45, 47],
    chords: [[52,55,59,66],[55,59,62,69],[57,60,64,67],[59,62,66,69],[52,55,59,66],[55,59,62,69],[57,60,64,67],[59,62,66,69]],
    melody: [[78,0,0,71,0,74,0,0],[74,0,0,81,0,79,0,0],[76,0,0,72,0,67,0,0],[78,0,0,74,0,71,0,0],[79,0,0,78,0,71,0,0],[74,0,0,76,0,81,0,0],[79,0,0,76,0,72,0,0],[78,0,0,74,0,69,0,0]],
  },
];

const hz = midi => 440 * 2 ** ((midi - 69) / 12);
export class TaxiAudio {
  constructor() {
    this.ducked=false;this.station=0;this.radio=true;this.muted=false;this.active=false;
    this.steps=[0,0,0];this.nodes=[];this.lastTick=0;
  }
  start() {
    if(this.ctx)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try {
      const ctx=this.ctx=new Context();
      this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination);
      this.music=ctx.createGain();this.music.gain.value=.24;this.music.connect(this.master);
      this.effects=ctx.createGain();this.effects.gain.value=.48;this.effects.connect(this.master);
      this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const samples=this.noiseBuffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=440;filter.Q.value=.2;
      this.engineGain=ctx.createGain();this.engineGain.gain.value=.001;filter.connect(this.engineGain);this.engineGain.connect(this.effects);
      this.engineOsc=ctx.createOscillator();this.engineOsc.type='sawtooth';this.engineOsc.frequency.value=39;this.engineOsc.connect(filter);this.engineOsc.start();
      this.engineSub=ctx.createOscillator();this.engineSub.type='triangle';this.engineSub.frequency.value=28;this.engineSub.connect(filter);this.engineSub.start();
      this.engineFilter=filter;
      const tire=ctx.createBufferSource();tire.buffer=this.noiseBuffer;tire.loop=true;
      const tireFilter=ctx.createBiquadFilter();tireFilter.type='bandpass';tireFilter.frequency.value=1580;tireFilter.Q.value=1.25;
      this.tireGain=ctx.createGain();this.tireGain.gain.value=0;
      tire.connect(tireFilter);tireFilter.connect(this.tireGain);this.tireGain.connect(this.effects);tire.start();
      this.next=ctx.currentTime+.06;
    } catch { this.ctx=null; }
  }
  sync(active) {
    this.active=active;
    if(!this.ctx)return;
    const now=this.ctx.currentTime;
    this.master.gain.setTargetAtTime(active&&!this.muted?.64:0,now,.035);
    this.music.gain.setTargetAtTime(this.radio?(this.ducked?.068:.26):0,now,.09);
    if(active&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }
  select(index) {
    if(this.ctx) {
      for(const node of this.nodes) {
        try {node.stop(this.ctx.currentTime+.025);} catch {}
      }
      this.nodes=[];
      this.next=this.ctx.currentTime+.04;
    }
    this.station=index%STATIONS.length;
  }
  tone(midi, time, length, volume, type, bus=this.music, bend=0) {
    const ctx=this.ctx;
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz(midi),time);
    if(bend)osc.frequency.exponentialRampToValueAtTime(hz(midi+bend),time+length*.90);
    gain.gain.setValueAtTime(.001,time);
    gain.gain.exponentialRampToValueAtTime(Math.max(.002,volume),time+.012);
    gain.gain.exponentialRampToValueAtTime(.001,time+length);
    osc.connect(gain);gain.connect(bus);
    osc.start(time);osc.stop(time+length+.03);
    if(bus===this.music)this.nodes.push(osc);
    osc.onended=()=>{
      osc.disconnect();gain.disconnect();
      const index=this.nodes.indexOf(osc);
      if(index>=0)this.nodes.splice(index,1);
    };
  }
  noise(time,length,volume,freq,bus=this.effects) {
    const ctx=this.ctx;
    const src=ctx.createBufferSource(), amp=ctx.createGain(), filter=ctx.createBiquadFilter();
    src.buffer=this.noiseBuffer;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.67;
    amp.gain.setValueAtTime(Math.max(volume,.002),time);amp.gain.exponentialRampToValueAtTime(.001,time+length);
    src.connect(filter);filter.connect(amp);amp.connect(bus);
    src.start(time,Math.random());src.stop(time+length+.01);
    if(bus===this.music)this.nodes.push(src);
    src.onended=()=>{
      src.disconnect();filter.disconnect();amp.disconnect();
      const index=this.nodes.indexOf(src);
      if(index>=0)this.nodes.splice(index,1);
    };
  }
  duck(active) {
    this.ducked=active;
    if(this.ctx)this.music.gain.setTargetAtTime(this.radio?(active?.068:.26):0,this.ctx.currentTime,.09);
  }
  tick() {
    if(!this.ctx||!this.active)return;
    const now=this.ctx.currentTime;
    if(!this.radio||this.muted) {this.next=now+.055;return;}
    if(now-this.lastTick<.04)return;
    this.lastTick=now;
    this.next=Math.max(this.next,now+.018);
    const station=STATIONS[this.station], beat=60/station.bpm/2;
    while(this.next<now+.145) {
      const step=this.steps[this.station]++%64, measure=step>>3, eighth=step%8, time=this.next;
      const bass=station.bass[measure], chord=station.chords[measure], note=station.melody[measure][eighth];
      if(note) {
        this.tone(note,time,beat*(station.rhythm==='indigo'?3:1.12),station.wave==='square'?.062:.14,station.wave);
        if(station.wave!=='square')this.tone(note+12,time+.007,beat*.63,.032,'sine');
      }
      if(station.rhythm==='cumbia') {
        if(eighth%2===0)this.tone(bass+(eighth===4?7:0),time,beat*.75,.23,'triangle');
        if(eighth%2===1) chord.forEach((pitch,i)=>this.tone(pitch,time+.017*i,beat*.58,.06,'triangle'));
        if(eighth%4===0)this.tone(36,time,.14,.17,'sine',this.music,-15);
        this.noise(time,.048,eighth%2?.11:.047,3800,this.music);
      } else if(station.rhythm==='bolero') {
        if(eighth===0||eighth===4||eighth===7)this.tone(bass+(eighth===4?7:0),time,beat*1.56,.21,'triangle');
        if(eighth%2||eighth===2)this.tone(chord[eighth%chord.length],time,beat*1.36,.079,'triangle');
        if(eighth===2||eighth===6)this.noise(time,.084,.078,1450,this.music);
        if(eighth%2===1)this.noise(time,.042,.049,4700,this.music);
      } else {
        if(eighth===0) {
          this.tone(bass,time,beat*7,.20,'sine');
          chord.forEach((pitch,i)=>this.tone(pitch,time+.05*i,beat*(6+i*.25),.052,'triangle'));
        }
        if(eighth%4===0)this.tone(35,time,.15,.13,'sine',this.music,-14);
        if(eighth===4)this.noise(time,.13,.080,1140,this.music);
        if(eighth%2===1)this.noise(time,.055,.034,5500,this.music);
      }
      this.next+=beat;
    }
  }
  engine(player,slide) {
    if(!this.ctx||!this.active)return;
    const now=this.ctx.currentTime;
    const v=Math.abs(player.speed), gear=Math.min(5,Math.floor(v/8.7));
    const rpm=(v-gear*8.7)*6.95+37+gear*10;
    this.engineOsc.frequency.setTargetAtTime(rpm,now,.085);
    this.engineSub.frequency.setTargetAtTime(rpm*.52,now,.095);
    this.engineFilter.frequency.setTargetAtTime(210+rpm*3.6+(player.boosting?470:0),now,.085);
    this.engineGain.gain.setTargetAtTime(.048+clamp(v/34,0,1)*.103,now,.11);
    this.tireGain.gain.setTargetAtTime(slide?.18:clamp(v/34,0,1)*.036,now,.052);
  }
  effect(kind, amount=1) {
    if(!this.ctx)return;
    const t=this.ctx.currentTime+.005;
    if(kind==='horn') { this.tone(62,t,.34,.23,'triangle',this.effects);this.tone(65,t,.33,.17,'triangle',this.effects); }
    if(kind==='crash') { this.noise(t,.29,.28*amount+.13,850+amount*1250);this.tone(42,t,.20,.21*amount,'sine',this.effects,-14); }
    if(kind==='brake')this.noise(t,.36,.19*amount,1320);
    if(kind==='camera') { this.noise(t,.091,.19,3800);this.tone(84,t+.08,.12,.095,'square',this.effects); }
    if(kind==='dispatch') {
      this.tone(75,t,.078,.16*amount,'triangle',this.effects);
      this.tone(81,t+.084,.12,.19*amount,'triangle',this.effects);
    }
    if(kind==='reward') [74,78,81].forEach((pitch,i)=>this.tone(pitch,t+i*.072,.24,.19*amount+.018,'sine',this.effects));
  }
}
