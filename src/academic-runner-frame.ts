import {createRunnerTourGate,readRunnerSummary} from './runner-tour-gate.mjs';

const channel='path-runner/v1';

export function mountAcademicRunnerFrame(
  mount:HTMLElement,
  url:URL,
  opts:{complete:()=>void;close:()=>void},
) {
  const controls=document.createElement('div');
  controls.className='academic-runner-controls';
  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  function button(label:string,action:()=>void){
    const b=document.createElement('button');
    b.type='button';b.className='hub-btn';b.textContent=label;b.onclick=action;
    controls.append(b);
    return b;
  }

  let frame:HTMLIFrameElement|undefined;
  let lock:ReturnType<typeof createRunnerTourGate>|undefined;
  let loadTimer:number|undefined;
  let token='', supportsWatch=false, finished=false, closed=false, assisted=false, handedOff=false;
  const close=button('Return to Playroom',opts.close);
  const retry=button('Reload runner',()=>start());
  const watch=button('Watch the solution run',()=>{
    if(!supportsWatch||!lock?.beginWatch())return;
    frame?.contentWindow?.postMessage({channel,token,type:'watch-start'},url.origin);
    status.textContent='Watching the solution…';
    watch.hidden=true;
  });
  const next=button('Continue tour',()=>{
    if(!finished||closed||handedOff)return;
    handedOff=true;
    next.disabled=true;
    opts.complete();
  });
  next.classList.add('is-primary');
  controls.prepend(status);
  mount.replaceChildren(controls);

  function start(){
    finished=false;assisted=false;supportsWatch=false;handedOff=false;next.disabled=false;
    watch.hidden=true;next.hidden=true;retry.hidden=true;
    lock?.dispose();
    frame?.remove();
    window.clearTimeout(loadTimer);
    const nextFrame=document.createElement('iframe');
    frame=nextFrame;
    // Both ends must be project-owned and same origin. Do not accept external
    // frames or attempt to validate a callback from the game's global scope.
    frame.title='Path of Remembrance: 3D maths runner';
    frame.setAttribute('allow','fullscreen');
    frame.setAttribute('referrerpolicy','same-origin');
    frame.className='academic-runner-frame';
    status.textContent='Opening the 3D maths runner…';
    token=crypto.randomUUID();
    const target=new URL(url);
    target.searchParams.set('tourToken',token);
    frame.src=target.toString();
    frame.onload=()=>{
      if(closed||frame!==nextFrame||finished)return;
      retry.hidden=false;
      status.textContent='Runner page loaded. Start the first level to continue.';
    };
    mount.append(frame);
    lock=createRunnerTourGate({
      origin:url.origin,
      source:frame.contentWindow,
      token,
      now:()=>performance.now(),
      onComplete:(result:{assisted:boolean})=>{
        assisted=result.assisted;
        finished=true;watch.hidden=true;retry.hidden=true;next.hidden=false;
        status.textContent=assisted?'Solution watched. Continue the tour when ready.':'Six levels complete. Continue the tour when ready.';
        next.focus({preventScroll:true});
      },
    });
    loadTimer=window.setTimeout(()=>{
      if(closed||finished)return;
      retry.hidden=false;
      status.textContent='No signal from the runner yet. Try Start in the game, reload, or return to the Playroom.';
    },8000);
  }

  function updateWatch(){
    watch.hidden=!supportsWatch||!lock?.state().canWatch;
  }
  function onMessage(event:MessageEvent){
    const current=frame?.contentWindow;
    if(closed||!current||event.origin!==url.origin||event.source!==current)return;
    const data=event.data;
    if(!data||typeof data!=='object')return;
    if(data.channel===channel&&data.token===token&&data.type==='ready'){
      window.clearTimeout(loadTimer);
      supportsWatch=data.supportsWatch===true;
      status.textContent='Play the six maths levels to continue the tour.';
      updateWatch();
      return;
    }
    if(lock?.receive(event)){
      if(data.type==='started'){
        window.clearTimeout(loadTimer);
        status.textContent=`Playing level ${data.level} of 6.`;
      }
      if(data.type==='level-finished'&&!finished)status.textContent=`Level ${data.level} of 6 complete.`;
      updateWatch();
    }
    const summary=readRunnerSummary(event,{origin:url.origin,source:current,done:finished&&!assisted});
    if(summary)status.textContent=`Six levels complete in ${Math.round(summary.seconds)} seconds, with ${summary.retries} retries. Continue the tour when ready.`;
  }
  window.addEventListener('message',onMessage);
  const interval=window.setInterval(updateWatch,500);
  start();
  close.focus({preventScroll:true});
  return {dispose(){
    closed=true;lock?.dispose();window.clearTimeout(loadTimer);window.clearInterval(interval);
    window.removeEventListener('message',onMessage);frame?.remove();
  }};
}
