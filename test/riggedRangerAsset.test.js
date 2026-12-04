import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { createNinjaRunPose, applyNinjaRunPose } from '../src/world/ninjaRunPose.js';
import { createRangerSwordProp } from '../src/world/models3d.js';
import { startRagdollPhysics, stepRagdollPhysics } from '../src/world/ragdollPhysics.js';

// The asset embeds a texture. These minimal browser globals let Three.js parse its GLB in Node.
globalThis.self ??= globalThis;
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });

test('the Red Ranger GLB contains a skinned mesh and the five selected clips', async () => {
  const bytes = await readFile(new URL('../public/red-ranger-rigged.glb', import.meta.url));
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const skinnedMeshes = [];
  gltf.scene.traverse((object) => {
    if (object.isSkinnedMesh) skinnedMeshes.push(object);
  });

  assert.equal(skinnedMeshes.length, 1);
  assert.equal(skinnedMeshes[0].skeleton.bones.length, 57);
  assert.ok(skinnedMeshes[0].geometry.getAttribute('skinWeight'));
  assert.deepEqual(gltf.animations.map((clip) => clip.name), ['Idle', 'Walk', 'Run', 'Jump', 'Attack']);

  const runtimeModel = cloneSkeleton(gltf.scene);
  const animatedBone = runtimeModel.getObjectByName('DEF-spine001');
  assert.ok(animatedBone, 'the Walk clip should resolve its animated spine bone');
  const initialRotation = animatedBone.quaternion.clone();
  const mixer = new THREE.AnimationMixer(runtimeModel);
  const walk = mixer.clipAction(gltf.animations.find((clip) => clip.name === 'Walk'));
  walk.play();
  for (let frame = 0; frame < 20; frame++) mixer.update(1 / 30);
  assert.ok(initialRotation.angleTo(animatedBone.quaternion) > 0.001, 'Walk should animate the cloned skeleton');
});

test('the Red Ranger ninja run keeps both arms behind while preserving the leg cycle', async () => {
  const bytes = await readFile(new URL('../public/red-ranger-rigged.glb', import.meta.url));
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const runClip = gltf.animations.find((clip) => clip.name === 'Run');
  const pose = createNinjaRunPose(runClip);
  assert.ok(pose, 'the Run clip should contain the arm tracks used for the ninja pose');

  const model = cloneSkeleton(gltf.scene);
  const rightHandBone = model.getObjectByName('DEF-handR');
  model.updateMatrixWorld(true);
  const sword = createRangerSwordProp({ glowHex: 0xff2222 });
  const handWorldRotation = rightHandBone.getWorldQuaternion(new THREE.Quaternion());
  const modelWorldRotation = model.getWorldQuaternion(new THREE.Quaternion());
  const swordForwardRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  sword.quaternion.copy(handWorldRotation.invert().multiply(modelWorldRotation.multiply(swordForwardRotation)));
  rightHandBone.add(sword);

  const mixer = new THREE.AnimationMixer(model);
  const run = mixer.clipAction(runClip);
  run.play();
  for (const time of [0, 0.15, 0.3, 0.45, 0.6, 0.74]) {
    mixer.setTime(time);
    const spine = model.getObjectByName('DEF-spine');
    const runSpineRotation = spine.quaternion.clone();
    applyNinjaRunPose(model, pose, 1);
    model.updateMatrixWorld(true);

    const leftHand = model.getObjectByName('DEF-handL').getWorldPosition(new THREE.Vector3());
    const rightHand = rightHandBone.getWorldPosition(new THREE.Vector3());
    const swordTip = sword.getObjectByName('rigged_red_sword_tip').getWorldPosition(new THREE.Vector3());
    const swordDirection = swordTip.sub(rightHand).normalize();
    assert.ok(leftHand.z < -0.04, `left hand should trail clearly behind at ${time.toFixed(2)}s`);
    assert.ok(rightHand.z < -0.04, `right hand should trail clearly behind at ${time.toFixed(2)}s`);
    assert.ok(swordDirection.z < -0.99, `sword should point behind at ${time.toFixed(2)}s`);
    assert.ok(runSpineRotation.angleTo(spine.quaternion) > 0.06, 'torso should lean forward during the ninja run');
  }
});

test('the skinned Red Ranger rig receives ragdoll motion and recovers automatically', async () => {
  const bytes = await readFile(new URL('../public/red-ranger-rigged.glb', import.meta.url));
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
  const rig = cloneSkeleton(gltf.scene);
  rig.userData.riggedRanger = true;
  const spine = rig.getObjectByName('DEF-spine001');
  const initialRotation = spine.quaternion.clone();
  const state = startRagdollPhysics(rig, { x: 1, z: 0, strength: 0.9 });
  assert.ok(state.joints.some((joint) => joint.name === 'DEF-spine001'));
  assert.ok(state.joints.some((joint) => joint.name === 'DEF-handR'));

  let active = stepRagdollPhysics(rig, state, 1 / 30);
  assert.ok(initialRotation.angleTo(spine.quaternion) > 0.001);
  for (let frame = 0; frame < 220 && active; frame++) {
    active = stepRagdollPhysics(rig, state, 1 / 60);
  }
  assert.equal(active, false);
});
