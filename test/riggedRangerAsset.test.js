import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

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

  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  assert.ok(bounds.getSize(new THREE.Vector3()).y > 0.9);
  assert.ok(Math.abs(bounds.min.y) < 0.01);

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
