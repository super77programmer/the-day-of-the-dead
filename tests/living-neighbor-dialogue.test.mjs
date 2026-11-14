import test from 'node:test';import assert from 'node:assert/strict';
import {nearbyLivingNeighbor} from '../src/world/living-neighbor-dialogue.mjs';
const visitor={x:0,y:1.75,z:0},people=[{id:'west-1',x:1,z:0,height:1.7},{id:'west-2',x:2,z:0,height:1.7}];
test('nearby conversations select a nearby resident without crossing a wall or floor',()=>{
 const first=nearbyLivingNeighbor(visitor,people,[]);assert.equal(first.id,'west-1');assert.ok(first.question&&first.answer);
 assert.equal(nearbyLivingNeighbor({...visitor,y:5.05},people,[]),null);
 assert.equal(nearbyLivingNeighbor(visitor,people,[{minX:.4,maxX:.6,minY:0,maxY:3,minZ:-3,maxZ:3}]),null);
 assert.equal(nearbyLivingNeighbor(visitor,people,[],.5),null);
 assert.deepEqual(nearbyLivingNeighbor(visitor,people,[]),first);
});
test('upstairs household conversations use their own floor and activity',()=>{
 const people=[{id:'card-player',x:1,z:0,floor:3.3,height:1.25,eyeY:4.4,role:'cards'}];
 assert.equal(nearbyLivingNeighbor(visitor,people,[]),null);
 const upstairs={x:0,y:5.05,z:0},hello=nearbyLivingNeighbor(upstairs,people,[]);
 assert.equal(hello.id,'card-player');assert.match(hello.answer,/cards/);
 assert.equal(nearbyLivingNeighbor(upstairs,people,[{minX:.4,maxX:.6,minY:3.3,maxY:6,minZ:-3,maxZ:3}]),null);
});
