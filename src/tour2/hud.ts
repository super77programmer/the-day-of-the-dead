/**
 * R35 HUD — the desktop-first overlay for the cinematic arrival and guided tour.
 *
 * Pure DOM: one root element with a caption lower-third (arrival shots), an objective
 * panel (current stop + objective), a guide speech bubble, stop dots and a completion
 * card. Designed for 1366×768 and 1920×1080; panels anchor to fixed offsets and never
 * block pointer input. Bilingual by design: the English line leads, the Spanish line
 * sits under it, mirroring the experience's lettering.
 */

export type Tour2Caption={en:string;es:string};

export type Tour2Hud={
  root:HTMLElement;
  setHidden(value:boolean):void;
  setShot(caption:Tour2Caption|null,alpha:number):void;
  setStop(stop:{title:Tour2Caption;objective:Tour2Caption},number:number,total:number):void;
  setObjectiveState(state:'hidden'|'pending'|'done'):void;
  setGuideLine(line:Tour2Caption|null):void;
  setDots(index:number,total:number):void;
  showComplete(value:boolean):void;
  dispose():void;
};

const STYLE_ID='tour2-hud-style';

const css=`
.tour2-hud{position:absolute;inset:0;pointer-events:none;font-family:inherit;color:#f6ead2;z-index:30;}
.tour2-hud[hidden]{display:none;}
.tour2-caption{position:absolute;left:0;right:0;bottom:56px;text-align:center;opacity:0;transition:none;}
.tour2-caption .en{font-size:30px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 14px rgba(10,6,16,.85);}
.tour2-caption .es{font-size:17px;font-weight:400;opacity:.86;margin-top:6px;font-style:italic;text-shadow:0 2px 10px rgba(10,6,16,.85);}
.tour2-objective{position:absolute;top:24px;left:24px;width:330px;background:rgba(16,10,22,.72);border:1px solid rgba(240,189,99,.4);border-radius:10px;padding:14px 16px 12px;backdrop-filter:blur(3px);}
.tour2-objective[hidden]{display:none;}
.tour2-objective .stop-label{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#f0bd63;}
.tour2-objective .title-en{font-size:19px;font-weight:600;margin-top:4px;}
.tour2-objective .title-es{font-size:13px;opacity:.8;font-style:italic;}
.tour2-objective .objective-en{font-size:15px;margin-top:10px;line-height:1.35;}
.tour2-objective .objective-es{font-size:12.5px;opacity:.78;margin-top:4px;line-height:1.3;font-style:italic;}
.tour2-objective .done-mark{display:none;margin-top:10px;color:#8fd9a8;font-size:13px;letter-spacing:.06em;}
.tour2-objective.is-done .done-mark{display:block;}
.tour2-objective.is-done .objective-en,.tour2-objective.is-done .objective-es{opacity:.45;}
.tour2-guide{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);max-width:560px;background:rgba(16,10,22,.78);border:1px solid rgba(246,234,210,.28);border-radius:12px;padding:12px 18px;text-align:center;}
.tour2-guide[hidden]{display:none;}
.tour2-guide .speaker{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#f0bd63;}
.tour2-guide .line-en{font-size:16px;margin-top:4px;line-height:1.35;}
.tour2-guide .line-es{font-size:12.5px;opacity:.75;margin-top:3px;font-style:italic;line-height:1.3;}
.tour2-dots{position:absolute;top:28px;right:28px;display:flex;gap:7px;align-items:center;}
.tour2-dots .dot{width:9px;height:9px;border-radius:50%;background:rgba(246,234,210,.28);border:1px solid rgba(246,234,210,.4);}
.tour2-dots .dot.current{background:#f0bd63;border-color:#f0bd63;box-shadow:0 0 8px rgba(240,189,99,.8);}
.tour2-dots .dot.done{background:rgba(143,217,168,.75);border-color:rgba(143,217,168,.9);}
.tour2-complete{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;background:rgba(16,10,22,.82);border:1px solid rgba(240,189,99,.5);border-radius:14px;padding:28px 44px;}
.tour2-complete[hidden]{display:none;}
.tour2-complete .en{font-size:26px;font-weight:600;color:#f0bd63;}
.tour2-complete .es{font-size:16px;opacity:.85;margin-top:8px;font-style:italic;}
.tour2-complete .note{font-size:13px;opacity:.7;margin-top:14px;}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag:K,className:string,parent:HTMLElement){
  const node=document.createElement(tag);node.className=className;parent.appendChild(node);return node;
}

export function buildTour2Hud(host:HTMLElement):Tour2Hud{
  if(typeof document==='undefined')throw new Error('tour2 HUD requires a DOM host');
  if(!document.getElementById(STYLE_ID)){
    const style=document.createElement('style');style.id=STYLE_ID;style.textContent=css;document.head.appendChild(style);
  }
  const root=el('div','tour2-hud',host);root.hidden=true;
  const caption=el('div','tour2-caption',root);
  const captionEl=caption;
  const captionEn=el('div','en',caption),captionEs=el('div','es',caption);
  const objective=el('div','tour2-objective',root);objective.hidden=true;
  const stopLabel=el('div','stop-label',objective);
  const titleEn=el('div','title-en',objective),titleEs=el('div','title-es',objective);
  const objectiveEn=el('div','objective-en',objective),objectiveEs=el('div','objective-es',objective);
  const doneMark=el('div','done-mark',objective);doneMark.textContent='✓ Objective complete · Objetivo cumplido';
  const guide=el('div','tour2-guide',root);guide.hidden=true;
  const speaker=el('div','speaker',guide);speaker.textContent='Marisol · la guía';
  const guideEn=el('div','line-en',guide),guideEs=el('div','line-es',guide);
  const dots=el('div','tour2-dots',root);
  const complete=el('div','tour2-complete',root);complete.hidden=true;
  const completeEn=el('div','en',complete);completeEn.textContent='The tour is complete · El recorrido está completo';
  const completeEs=el('div','es',complete);completeEs.textContent='Every door stays open — keep wandering, or send one more light.';
  const completeNote=el('div','note',complete);completeNote.textContent='Free roam remains available. · El libre recorrido sigue disponible.';

  let dotNodes:HTMLElement[]=[];
  const buildDots=(total:number)=>{
    dots.replaceChildren();
    dotNodes=[];
    for(let i=0;i<total;i++)dotNodes.push(el('span','dot',dots));
  };

  return {
    root,
    setHidden(value:boolean){root.hidden=value;},
    setShot(caption,alpha){
      if(!caption){captionEn.parentElement!.style.opacity='0';return;}
      captionEn.textContent=caption.en;captionEs.textContent=caption.es;
      captionEl.style.opacity=String(Math.max(0,Math.min(1,alpha)));
    },
    setStop(stop,number,total){
      objective.hidden=false;
      stopLabel.textContent=`Stop ${number} of ${total} · Parada ${number} de ${total}`;
      titleEn.textContent=stop.title.en;titleEs.textContent=stop.title.es;
      objectiveEn.textContent=stop.objective.en;objectiveEs.textContent=stop.objective.es;
      objective.classList.remove('is-done');
      if(dotNodes.length!==total)buildDots(total);
    },
    setObjectiveState(state){
      objective.classList.toggle('is-done',state==='done');
      objective.hidden=state==='hidden';
    },
    setGuideLine(line){
      if(!line){guide.hidden=true;return;}
      guide.hidden=false;
      guideEn.textContent=line.en;guideEs.textContent=line.es;
    },
    setDots(index,total){
      if(dotNodes.length!==total)buildDots(total);
      dotNodes.forEach((node,i)=>{
        node.classList.toggle('current',i===index);
        node.classList.toggle('done',i<index);
      });
    },
    showComplete(value){complete.hidden=!value;},
    dispose(){
      root.remove();
      document.getElementById(STYLE_ID)?.remove();
    },
  };
}
