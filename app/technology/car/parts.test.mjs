import test from 'node:test';
import assert from 'node:assert/strict';
import {parts,tour,spread,flapAngle,internal,bodywork} from './parts.ts';
test('all twenty component identifiers and positions are valid',()=>{
  assert.equal(parts.length,20);
  assert.equal(new Set(parts.map(part=>part.id)).size,20);
  for(const part of parts)assert.ok(part.position.every(Number.isFinite));
  for(const id of [...tour,...internal,...bodywork])assert.ok(parts.some(part=>part.id===id));
});
test('exploded view preserves lateral direction and resets to zero',()=>{
  assert.ok(spread([.6,.4,2],1)[0]>0);
  assert.ok(spread([-.6,.4,-2],1)[2]<0);
  assert.ok(spread([-.6,.4,-2],0).every(n=>n===0));
});
test('straight mode reduces displayed flap incidence',()=>assert.ok(flapAngle(true)<flapAngle(false)));
