import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildStage } from '../src/world/stages3d.js';

function installCanvasStub() {
  const gradient = { addColorStop() {} };
  const context = new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: () => ({ width: 1 })
  }, {
    get(target, key) {
      if (key in target) return target[key];
      return () => {};
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 512, getContext: () => context })
  };
}

test('the City plaza uses the bright mobile reference style with an instanced tree line', () => {
  installCanvasStub();
  const city = buildStage('city');
  const sky = city.getObjectByName('city_daylight_sky');
  const trees = city.getObjectByName('city_tree_trunks');
  const canopy = city.getObjectByName('city_tree_canopies');
  const floor = city.children.find((object) => (
    object.isMesh && object.geometry?.type === 'CircleGeometry' && object.geometry.parameters.radius === 40
  ));
  const texturedBuildings = [];
  city.traverse((object) => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.some((material) => material?.map)) texturedBuildings.push(object);
  });

  assert.ok(sky?.isMesh, 'the plaza should include its baked blue-sky dome');
  assert.equal(sky.geometry.parameters.radius, 148);
  assert.ok(trees?.isInstancedMesh && canopy?.isInstancedMesh, 'the skyline trees should be instanced');
  assert.equal(trees.count, 18);
  assert.ok(floor?.material.roughness >= 0.8, 'the plaza floor should be light, matte paving');
  assert.ok(texturedBuildings.length >= 16, 'the skyline should have textured building facades');
});

test('the connected world has one distant sky dome and reuses the City skyline', () => {
  installCanvasStub();
  const world = buildStage('world');
  const sky = world.getObjectByName('city_daylight_sky');
  const cityDistrict = world.getObjectByName('stage_city');

  assert.ok(sky?.isMesh, 'the connected map should share the daylight sky look');
  assert.equal(sky.geometry.parameters.radius, 230);
  assert.ok(cityDistrict, 'the City district should remain in the connected map');
  assert.equal(cityDistrict.getObjectByName('city_daylight_sky'), undefined, 'avoid drawing a second overlapping sky dome');
});
