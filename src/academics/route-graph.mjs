import {graphSegments} from '../learning-trail.mjs';
/**
 * The six-function path, drawn straight from the functions the game itself walks.
 * Because the graph, the Read section and the game all read `graphSegments`, they cannot drift apart.
 */
export const routePoints=[[0,0],[4,2],[8,2],[12,1],[16,1],[20,2],[24,2]];
export const routeVertices=[[6,4],[14,3],[22,4]];
const COLORS={line:'#f2a23a',parabola:'#e8508a'};
export function routeGraphSVG({width=920,height=360,label='Graph of the six connected functions from x = 0 to x = 24'}={}){
 const pad={l:54,r:22,t:26,b:46},X=x=>pad.l+x/24*(width-pad.l-pad.r),Y=y=>height-pad.b-y/5*(height-pad.t-pad.b);
 const grid=[];for(let x=0;x<=24;x+=2)grid.push(`<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(5)}" class="rg-grid"/><text x="${X(x)}" y="${Y(0)+20}" class="rg-tick" text-anchor="middle">${x}</text>`);
 for(let y=0;y<=5;y++)grid.push(`<line x1="${X(0)}" y1="${Y(y)}" x2="${X(24)}" y2="${Y(y)}" class="rg-grid"/><text x="${X(0)-10}" y="${Y(y)+4}" class="rg-tick" text-anchor="end">${y}</text>`);
 const curves=graphSegments.map(s=>{const pts=[];const steps=s.kind==='parabola'?40:1;for(let i=0;i<=steps;i++){const x=s.lo+(s.hi-s.lo)*i/steps;pts.push(`${X(x).toFixed(1)},${Y(s.at(x)).toFixed(1)}`);}const mid=(s.lo+s.hi)/2;return `<polyline points="${pts.join(' ')}" fill="none" stroke="${COLORS[s.kind]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" data-piece="${s.id}"/><text x="${X(mid)}" y="${Y(s.at(mid))+(s.kind==='parabola'?-12:22)}" class="rg-piece" text-anchor="middle" fill="${COLORS[s.kind]}">f${s.id}</text>`;}).join('');
 const dots=routePoints.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="5" class="rg-dot"/><text x="${X(x)}" y="${Y(y)+(y<1.5?-12:20)}" class="rg-point" text-anchor="middle">(${x},${y})</text>`).join('');
 const vertices=routeVertices.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="3.5" class="rg-vertex"/><text x="${X(x)}" y="${Y(y)-26}" class="rg-point" text-anchor="middle">vertex (${x},${y})</text>`).join('');
 return `<svg class="route-graph" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}"><rect x="0" y="0" width="${width}" height="${height}" rx="14" class="rg-bg"/>${grid.join('')}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(24)}" y2="${Y(0)}" class="rg-axis"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(0)}" y2="${Y(5)}" class="rg-axis"/>${curves}${vertices}${dots}<text x="${X(12)}" y="${height-8}" class="rg-label" text-anchor="middle">x (model units)</text><text x="16" y="${Y(2.5)}" class="rg-label" text-anchor="middle" transform="rotate(-90 16 ${Y(2.5)})">y (model units)</text></svg>`;
}
/** Each function with its derivation, for Read, the printable sheet and tests. */
export const routeFunctions=[
 {id:1,kind:'line',through:[[0,0],[4,2]],equation:'y = 0.5x',domain:'0 ≤ x ≤ 4',range:'0 ≤ y ≤ 2',work:['Slope: m = (2 − 0) ÷ (4 − 0) = 0.5','The line passes through the origin, so b = 0','y = 0.5x']},
 {id:2,kind:'parabola',vertex:[6,4],through:[[4,2],[8,2]],equation:'y = −0.5(x − 6)² + 4',expanded:'y = −0.5x² + 6x − 14',domain:'4 ≤ x ≤ 8',range:'2 ≤ y ≤ 4',work:['Vertex form: y = a(x − 6)² + 4','Substitute (4, 2): 2 = a(4 − 6)² + 4 → 4a = −2 → a = −0.5','Check the far end: y(8) = −0.5(2)² + 4 = 2']},
 {id:3,kind:'line',through:[[8,2],[12,1]],equation:'y = −0.25x + 4',domain:'8 ≤ x ≤ 12',range:'1 ≤ y ≤ 2',work:['Slope: m = (1 − 2) ÷ (12 − 8) = −0.25','Substitute (8, 2): 2 = −0.25(8) + b → b = 4','y = −0.25x + 4']},
 {id:4,kind:'parabola',vertex:[14,3],through:[[12,1],[16,1]],equation:'y = −0.5(x − 14)² + 3',expanded:'y = −0.5x² + 14x − 95',domain:'12 ≤ x ≤ 16',range:'1 ≤ y ≤ 3',work:['Vertex form: y = a(x − 14)² + 3','Substitute (12, 1): 1 = a(12 − 14)² + 3 → 4a = −2 → a = −0.5','Check the far end: y(16) = −0.5(2)² + 3 = 1']},
 {id:5,kind:'line',through:[[16,1],[20,2]],equation:'y = 0.25x − 3',domain:'16 ≤ x ≤ 20',range:'1 ≤ y ≤ 2',work:['Slope: m = (2 − 1) ÷ (20 − 16) = 0.25','Substitute (16, 1): 1 = 0.25(16) + b → b = −3','y = 0.25x − 3']},
 {id:6,kind:'parabola',vertex:[22,4],through:[[20,2],[24,2]],equation:'y = −0.5(x − 22)² + 4',expanded:'y = −0.5x² + 22x − 238',domain:'20 ≤ x ≤ 24',range:'2 ≤ y ≤ 4',work:['Vertex form: y = a(x − 22)² + 4','Substitute (20, 2): 2 = a(20 − 22)² + 4 → 4a = −2 → a = −0.5','Check the goal: y(24) = −0.5(2)² + 4 = 2']},
];
