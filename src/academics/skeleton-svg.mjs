import {bones} from './data.mjs';
/** A labelled front-view skeleton. Every bone is a `[data-bone]` group so the page can highlight it. */
const anchors={cranium:[200,36],mandible:[200,88],clavicle:[172,113],scapula:[250,142],sternum:[200,152],ribs:[166,172],humerus:[135,180],vertebrae:[200,244],radius:[112,282],ulna:[279,282],pelvis:[162,286],carpals:[103,327],phalanges:[301,362],femur:[174,370],patella:[228,437],tibia:[178,500],fibula:[235,500],tarsals:[174,568]};
const m=x=>400-x; // mirror across the midline
function limb(id,x1,y1,x2,y2,w=9){const k=w*.72;return `<g data-bone="${id}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/><circle cx="${x1}" cy="${y1}" r="${k}"/><circle cx="${x2}" cy="${y2}" r="${k}"/></g>`;}
const both=(id,x1,y1,x2,y2,w)=>limb(id,x1,y1,x2,y2,w)+limb(id,m(x1),y1,m(x2),y2,w);
function hand(x,y,dir){let s='';for(let i=0;i<5;i++){const dx=(i-2)*4.2*dir,len=i===0?16:26-Math.abs(i-2.5)*2;s+=`<line x1="${x+dx*.6}" y1="${y+8}" x2="${x+dx*1.5}" y2="${y+8+len*.45}" stroke-width="2.6"/>`;}return s;}
function fingers(x,y,dir){let s='';for(let i=0;i<5;i++){const dx=(i-2)*4.2*dir,len=i===0?16:26-Math.abs(i-2.5)*2;s+=`<line x1="${x+dx*1.5}" y1="${y+10+len*.45}" x2="${x+dx*1.9}" y2="${y+12+len}" stroke-width="2.4" stroke-dasharray="5 2.2"/>`;}return s;}
function foot(x,y,dir){let s='';for(let i=0;i<5;i++){const dx=dir*(4+i*4.4);s+=`<line x1="${x+dir*2+dx*.35}" y1="${y+6+i*.6}" x2="${x+dx*1.25}" y2="${y+20+i*.4}" stroke-width="2.6" stroke-dasharray="9 2 5 2"/>`;}return s;}
export function skeletonSVG({labels=true,interactive=true}={}){
 const ribs=[];for(let i=0;i<9;i++){const y=124+i*9.4,w=30+Math.sin((i+1)/9*Math.PI)*17+(i>6?-6:0);ribs.push(`<path d="M200 ${y} C${200-w*.6} ${y-5} ${200-w} ${y+4} ${200-w*.92} ${y+12} C${200-w*.8} ${y+18} ${200-w*.3} ${y+16} ${i<7?194:200-w*.35} ${y+(i<7?9:15)}" /><path d="M200 ${y} C${200+w*.6} ${y-5} ${200+w} ${y+4} ${200+w*.92} ${y+12} C${200+w*.8} ${y+18} ${200+w*.3} ${y+16} ${i<7?206:200+w*.35} ${y+(i<7?9:15)}" />`);}
 const spine=[];for(let y=96;y<272;y+=8.2)spine.push(`<rect x="${195-(y>200?1.5:0)}" y="${y}" width="${10+(y>200?3:0)}" height="6" rx="2"/>`);
 const body=`
 <g data-bone="scapula" class="sk-back"><path d="M150 118 L132 126 L146 172 L166 150 Z"/><path d="M250 118 L268 126 L254 172 L234 150 Z"/></g>
 <g data-bone="vertebrae" class="sk-fill">${spine.join('')}</g>
 <g data-bone="ribs" class="sk-line" stroke-width="3.4">${ribs.join('')}</g>
 <g data-bone="sternum" class="sk-fill"><path d="M192 120 h16 l-1 14 l-2 40 q-5 10 -10 0 l-2 -40 Z"/></g>
 <g data-bone="clavicle" class="sk-line" stroke-width="6"><path d="M193 118 Q172 108 146 116"/><path d="M207 118 Q228 108 254 116"/></g>
 <g data-bone="cranium" class="sk-fill"><path d="M200 8 C226 8 236 28 235 46 C234 58 228 64 224 68 L222 78 L178 78 L176 68 C172 64 166 58 165 46 C164 28 174 8 200 8 Z"/><ellipse class="sk-hole" cx="187" cy="48" rx="8.5" ry="9.5"/><ellipse class="sk-hole" cx="213" cy="48" rx="8.5" ry="9.5"/><path class="sk-hole" d="M200 60 l5 10 h-10 Z"/></g>
 <g data-bone="mandible" class="sk-fill"><path d="M176 76 L178 92 Q200 106 222 92 L224 76 L217 80 Q200 88 183 80 Z"/><path class="sk-teeth" d="M186 80 h28 M190 78 v6 M195 79 v6 M200 79 v6 M205 79 v6 M210 78 v6"/></g>
 <g data-bone="pelvis" class="sk-fill"><path d="M200 268 C176 262 150 270 152 290 C154 306 172 312 182 306 L190 292 L200 300 L210 292 L218 306 C228 312 246 306 248 290 C250 270 224 262 200 268 Z"/><ellipse class="sk-hole" cx="178" cy="292" rx="6" ry="7"/><ellipse class="sk-hole" cx="222" cy="292" rx="6" ry="7"/></g>
 <g class="sk-line">${both('humerus',146,122,128,232,9)}${both('radius',124,240,101,318,6)}${limb('ulna',132,240,111,320,5.4)}${limb('ulna',m(132),240,m(111),320,5.4)}
 ${both('femur',178,304,172,426,11)}${both('tibia',176,446,178,556,9)}${both('fibula',164,448,166,556,4.6)}</g>
 <g data-bone="patella" class="sk-fill"><ellipse cx="172" cy="437" rx="8" ry="9"/><ellipse cx="228" cy="437" rx="8" ry="9"/></g>
 <g data-bone="carpals" class="sk-fill"><ellipse cx="105" cy="327" rx="10" ry="6.5"/><ellipse cx="295" cy="327" rx="10" ry="6.5"/></g>
 <g class="sk-line" data-bone="carpals">${hand(105,326,-1)}${hand(295,326,1)}</g>
 <g class="sk-line" data-bone="phalanges">${fingers(105,326,-1)}${fingers(295,326,1)}</g>
 <g data-bone="tarsals" class="sk-fill"><ellipse cx="174" cy="568" rx="11" ry="8"/><ellipse cx="226" cy="568" rx="11" ry="8"/></g>
 <g class="sk-line" data-bone="phalanges">${foot(172,572,-1)}${foot(228,572,1)}</g>`;
 let lab='';
 if(labels){for(const side of ['l','r']){const list=bones.filter(b=>b.side===side).map(b=>({...b,a:anchors[b.id]})).sort((p,q)=>p.a[1]-q.a[1]);let last=-99;for(const b of list){const y=Math.max(b.a[1],last+30);last=y;const ax=b.a[0]+120,lx=side==='l'?158:482;lab+=`<g class="sk-label" data-bone-label="${b.id}"><path d="M${ax} ${b.a[1]} L${lx+(side==='l'?6:-6)} ${y}"/><circle cx="${ax}" cy="${b.a[1]}" r="2.6"/><text x="${lx}" y="${y-2}" text-anchor="${side==='l'?'end':'start'}">${b.name}</text><text class="sk-common" x="${lx}" y="${y+11}" text-anchor="${side==='l'?'end':'start'}">${b.common}</text></g>`;}}}
 return `<svg class="skeleton${interactive?' is-interactive':''}" viewBox="0 0 640 610" role="img" aria-label="Front view of the human skeleton with ${bones.length} labelled bones"><g transform="translate(120 4)">${body}</g>${lab}</svg>`;
}
