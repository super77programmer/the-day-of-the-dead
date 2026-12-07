import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {routeGraphSVG,routeVertices} from '../src/academics/route-graph.mjs';
import {bridgeConsolePoint,routeConsoleSVG} from '../src/academics/playroom-console-graph.mjs';
import {graphSegments} from '../src/learning-trail.mjs';

test('TV plot preserves the six function traces and three vertices inside one named SVG',()=>{
 const {window}=new JSDOM(routeConsoleSVG()),{document}=window;
 const svg=document.querySelector('svg[role=img]');
 assert.equal(svg.getAttribute('viewBox'),'0 0 480 212');
 assert.match(svg.getAttribute('aria-label'),/Distance on x, height on y/);
 const plot=svg.querySelector('g[aria-hidden=true]');
 assert.deepEqual([...plot.querySelectorAll('.rg-label')].map(x=>x.textContent),['Distance (x)','Height (y)']);
 assert.deepEqual([...plot.querySelectorAll('[data-vertex]')].map(x=>x.dataset.vertex),routeVertices.map(v=>v.join(',')));
 const pieces=[...plot.querySelectorAll('polyline[data-piece]')];
 assert.equal(pieces.length,6);
 for(const [i,piece] of graphSegments.entries()){
  const coords=pieces[i].getAttribute('points').split(' ');
  const target=x=>bridgeConsolePoint(x,piece.at(x)).map(n=>n.toFixed(2)).join(',');
  assert.equal(coords[0],target(piece.lo));assert.equal(coords.at(-1),target(piece.hi));
  if(piece.kind==='parabola')assert.equal(coords[Math.floor(coords.length/2)],target((piece.lo+piece.hi)/2));
 }
 assert.equal(document.querySelector('#playroom-tv-graph-marker').getAttribute('cx'),'48');
 assert.equal(document.querySelector('#playroom-tv-graph-marker').getAttribute('cy'),'165');
 assert.match(routeGraphSVG(),/vertex \(6,4\)/,'print and reading keep their detailed graph');
 window.close();
});
