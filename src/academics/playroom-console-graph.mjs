import {graphSegments} from '../learning-trail.mjs';

// The TV plot follows the same equations, not the printed chart’s label layout.
const routePoints=[[graphSegments[0].lo,graphSegments[0].at(graphSegments[0].lo)],...graphSegments.map(p=>[p.hi,p.at(p.hi)])];
const routeVertices=graphSegments.filter(p=>p.kind==='parabola').map(p=>{const x=(p.lo+p.hi)/2;return [x,p.at(x)];});
const CONSOLE_GRAPH={width:480,height:212,left:48,right:462,top:17,bottom:165,maxY:4.7};
const consoleStroke={line:'#ffc878',parabola:'#ff8fb9'};
export function bridgeConsolePoint(x,y){
 const {left,right,top,bottom,maxY}=CONSOLE_GRAPH;
 return [left+(right-left)*x/24,bottom-(bottom-top)*y/maxY];
}
export function routeConsoleSVG({label='Graph of the six connected functions from x = 0 to x = 24'}={}){
 const {width,height,left,right,top,bottom}=CONSOLE_GRAPH;
 const grid=[];
 for(let x=0;x<=24;x+=4){
  const [px]=bridgeConsolePoint(x,0);
  grid.push(`<line class="rg-grid" x1="${px}" y1="${top}" x2="${px}" y2="${bottom}"/><text class="rg-tick" x="${px}" y="${bottom+17}" text-anchor="middle">${x}</text>`);
 }
 for(let y=0;y<=4;y++){
  const [,py]=bridgeConsolePoint(0,y);
  grid.push(`<line class="rg-grid" x1="${left}" y1="${py}" x2="${right}" y2="${py}"/><text class="rg-tick" x="${left-8}" y="${py+4}" text-anchor="end">${y}</text>`);
 }
 const curves=graphSegments.map(piece=>{
  const steps=piece.kind==='parabola'?32:1;
  const points=Array.from({length:steps+1},(_,i)=>{const x=piece.lo+(piece.hi-piece.lo)*i/steps;return bridgeConsolePoint(x,piece.at(x)).map(n=>n.toFixed(2)).join(',');});
  return `<polyline class="rg-curve" data-piece="${piece.id}" points="${points.join(' ')}" fill="none" stroke="${consoleStroke[piece.kind]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
 }).join('');
 const joins=routePoints.map(([x,y])=>{const [px,py]=bridgeConsolePoint(x,y);return `<circle class="rg-dot" cx="${px}" cy="${py}" r="3"/>`;}).join('');
 const vertices=routeVertices.map(([x,y])=>{const [px,py]=bridgeConsolePoint(x,y);return `<path class="rg-vertex" data-vertex="${x},${y}" d="M${px} ${py-5} l5 5 -5 5 -5 -5 Z"/><text class="rg-point" x="${px}" y="${py-11}" text-anchor="middle">(${x}, ${y})</text>`;}).join('');
 const [mx,my]=bridgeConsolePoint(0,0);
 return `<svg class="route-graph route-graph-console" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}. Distance on x, height on y. Three lines, three parabolas, vertices at (6, 4), (14, 3), and (22, 4)."><g aria-hidden="true"><rect width="${width}" height="${height}" rx="12" class="rg-bg"/>${grid.join('')}<path d="M${left} ${top} V${bottom} H${right}" class="rg-axis" fill="none"/>${curves}${joins}${vertices}<text x="${(left+right)/2}" y="${height-11}" class="rg-label" text-anchor="middle">Distance (x)</text><text x="16" y="${(top+bottom)/2}" class="rg-label" text-anchor="middle" transform="rotate(-90 16 ${(top+bottom)/2})">Height (y)</text><circle id="playroom-tv-graph-marker" cx="${mx}" cy="${my}" r="7"/></g></svg>`;
}
