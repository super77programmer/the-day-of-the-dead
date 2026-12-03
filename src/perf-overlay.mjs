/**
 * Developer performance overlay, enabled with `?perf=1`.
 *
 * It reports the whole composed frame (scene, shadow and bloom passes), because
 * the renderer's draw counter is reset once around the frame elsewhere. The
 * readout is cheap: text updates at 2 Hz and an optional bar graph redraws 120
 * frame times. Nothing here runs unless the URL asks for it.
 */
export function perfRequested(search){
 try{return new URLSearchParams(search||'').has('perf');}catch{return false;}
}

const BARS=120;
export function createPerfOverlay(doc=typeof document==='undefined'?undefined:document,{bars=BARS}={}){
 if(!doc?.createElement)return {enabled:false,frame(){},dispose(){}};
 const panel=doc.createElement('div');
 panel.className='world-perf';
 panel.setAttribute('role','status');
 panel.setAttribute('aria-live','off');
 panel.style.cssText='position:fixed;top:6px;left:6px;z-index:2147483600;font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e8f6ff;background:rgba(6,10,20,.8);padding:6px 9px;border-radius:6px;white-space:pre;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,.5)';
 const text=doc.createElement('div');
 const canvas=doc.createElement('canvas');
 canvas.width=bars;canvas.height=26;
 canvas.style.cssText='display:block;margin-top:4px;width:240px;height:26px;image-rendering:pixelated';
 panel.append(text,canvas);
 const graph=canvas.getContext?.('2d');
 if(!graph)canvas.style.display='none';
 (doc.body||doc.documentElement).append(panel);
 const samples=new Float32Array(bars);let at=0,filled=0;
 let elapsed=0,frames=0,worst=0,lastPaints=0;
 return {
  enabled:true,
  /** Call once per rendered frame with the composed frame delta in seconds. */
  frame(dt,info={}){
   if(!Number.isFinite(dt)||dt<=0)return;
   samples[at]=Math.min(.25,dt);at=(at+1)%bars;filled=Math.min(bars,filled+1);
   elapsed+=dt;frames++;worst=Math.max(worst,dt);
   if(elapsed<.5)return;
   const fps=frames/elapsed,mean=elapsed/frames*1000;
   text.textContent=[
    `${fps.toFixed(0)} fps · ${mean.toFixed(1)} ms (worst ${(worst*1000).toFixed(0)})`,
    `${info.calls??0} draws · ${((info.triangles??0)/1000).toFixed(0)}k tris`,
    `${info.geometries??0} geo · ${info.textures??0} tex · ${info.programs??0} prog`,
    `${info.preset??'adaptive'} preset · ${info.quality??'auto'} · tier ${info.tier??0} · ×${Number(info.ratio??1).toFixed(2)}`,
    `${info.width??0}×${info.height??0} · ${info.realm??'living'}${info.shaders?' · shaders '+info.shaders:''}${info.note?' · '+info.note:''}`,
   ].join('\n');
   elapsed=frames=0;worst=0;
   lastPaints++;
   if(graph&&filled){
    graph.clearRect(0,0,bars,canvas.height);
    const budget=1/Math.max(30,Number(info.fpsLimit)||60)/.8;
    for(let i=0;i<filled;i++){
     const t=samples[(at-bars+1+i+bars)%bars],h=Math.min(1,t/(budget*2));
     graph.fillStyle=t>budget?'#ff8563':t>budget*.75?'#ffd166':'#6fe3c2';
     graph.fillRect(i,canvas.height-Math.max(1,Math.round(h*canvas.height)),1,Math.max(1,Math.round(h*canvas.height)));
    }
    graph.fillStyle='rgba(255,255,255,.28)';
    graph.fillRect(0,canvas.height-Math.round(canvas.height/2),bars,1);
   }
  },
  dispose(){panel.remove();}
 };
}
