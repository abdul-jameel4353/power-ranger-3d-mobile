import test from 'node:test';
import assert from 'node:assert/strict';
import { getDojoWalkHeight, moveOnDojo } from '../src/world/dojoTraversal.js';

function walk(position, dx, dz, steps) {
  let next = position;
  for (let i = 0; i < steps; i++) next = moveOnDojo(next.x, next.z, dx, dz);
  return next;
}

test('front staircase climbs to the porch and the doorway leads into the interior', () => {
  const porch = walk({ x: 0, z: -13.8 }, 0, -0.12, 28);
  assert.ok(porch.z <= -16.65);
  assert.ok(getDojoWalkHeight(porch.x, porch.z) >= 1.5);

  const interior = walk(porch, 0, -0.12, 30);
  assert.ok(interior.z < -19);
  assert.ok(Math.abs(interior.x) < 0.2);
  assert.ok(getDojoWalkHeight(interior.x, interior.z) >= 1.5);
});

test('the dojo facade and side walls stop the player', () => {
  const side = walk({ x: 3, z: -20 }, 0.12, 0, 30);
  assert.ok(side.x < 3.45, `side wall was crossed at x=${side.x}`);

  const facade = walk({ x: 2.1, z: -17.2 }, 0, -0.14, 25);
  assert.ok(facade.z > -18.2, `closed facade was crossed at z=${facade.z}`);
});

test('the raised porch cannot be entered at ground level beside the stairs', () => {
  const outside = walk({ x: 3, z: -13.8 }, 0, -0.14, 30);
  assert.ok(outside.z > -16.5, `player bypassed the stairs at z=${outside.z}`);
  assert.equal(getDojoWalkHeight(outside.x, outside.z), 0);
});

test('the dojo side staircase also climbs onto the raised platform', () => {
  const porch = walk({ x: 8, z: -22.4 }, -0.12, 0, 30);
  assert.ok(porch.x < 4.75);
  assert.ok(getDojoWalkHeight(porch.x, porch.z) >= 1.5);
});
