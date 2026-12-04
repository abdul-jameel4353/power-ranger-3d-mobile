import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  getBlockedMoveImpact,
  startRagdollPhysics,
  stepRagdollPhysics
} from '../src/world/ragdollPhysics.js';

function makeRangerRig() {
  const root = new THREE.Group();
  const parts = {};
  for (const name of [
    'hips', 'torso', 'headGroup', 'leftArmPivot', 'rightArmPivot',
    'leftLegPivot', 'rightLegPivot', 'weaponGroup'
  ]) {
    parts[name] = new THREE.Group();
    root.add(parts[name]);
  }
  root.userData.parts = parts;
  return root;
}

test('blocked movement only counts as a collision when most of the step is stopped', () => {
  assert.equal(getBlockedMoveImpact(1, 0, 0.8, 0), null);
  assert.deepEqual(getBlockedMoveImpact(0, 1, 0, 0), {
    x: 0,
    z: 1,
    strength: 1
  });
});

test('ragdoll articulates the rig and automatically completes its recovery window', () => {
  const rig = makeRangerRig();
  const initialArm = rig.userData.parts.leftArmPivot.quaternion.clone();
  const state = startRagdollPhysics(rig, { x: 0, z: 1, strength: 0.9 });
  assert.ok(state);
  assert.equal(state.joints.length, 8);

  let active = stepRagdollPhysics(rig, state, 1 / 30);
  assert.ok(initialArm.angleTo(rig.userData.parts.leftArmPivot.quaternion) > 0.001);
  for (let frame = 0; frame < 220 && active; frame++) {
    active = stepRagdollPhysics(rig, state, 1 / 60);
  }

  assert.equal(active, false);
  assert.ok(state.elapsed >= state.duration);
});

test('falls descend toward their floor before the ragdoll auto-recovers', () => {
  const rig = makeRangerRig();
  rig.position.y = 2;
  const state = startRagdollPhysics(rig, {
    x: 1,
    z: 0,
    strength: 1,
    fallHeight: 2,
    floorY: 0
  });
  assert.equal(state.basePosition.y, 0);

  stepRagdollPhysics(rig, state, 0.05);
  assert.ok(rig.position.y < 2);
  assert.ok(rig.position.y > 0);

  let active = true;
  for (let frame = 0; frame < 220 && active; frame++) {
    active = stepRagdollPhysics(rig, state, 1 / 60);
  }
  assert.equal(active, false);
  assert.equal(state.fallHeight, 0);
});
