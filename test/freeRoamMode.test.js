import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

function methodBody(name, nextName) {
  const start = source.indexOf(`  ${name}(`);
  assert.notEqual(start, -1, `${name} should exist`);
  const end = source.indexOf(`  ${nextName}(`, start + 1);
  assert.notEqual(end, -1, `${nextName} should follow ${name}`);
  return source.slice(start, end);
}

test('wave entry points clear old enemies but cannot create or restore any', () => {
  const spawnWave = methodBody('_spawnWave', '_createEnemyInstance');
  const createEnemy = methodBody('_createEnemyInstance', '_findNearestEnemy');
  const resume = methodBody('_resumeSavedGame', '_resetGameplayCamera');
  assert.doesNotMatch(spawnWave, /_createEnemyInstance|createEnemyRig/);
  assert.match(createEnemy, /return null/);
  assert.doesNotMatch(createEnemy, /createEnemyRig|enemies\.push/);
  assert.doesNotMatch(resume, /_restoreEnemyStates/);
});

test('manual wave spawning is hidden and enemy defeat never schedules another wave', () => {
  assert.match(html, /id="btn-next-wave"[^>]*hidden[^>]*disabled/);
  assert.doesNotMatch(source, /getElementById\('btn-next-wave'\)\.addEventListener/);
  const defeated = methodBody('_handleEnemyDefeated', '_spawnSlashArc');
  assert.doesNotMatch(defeated, /_spawnWave|_pendingWaveTimeout|setTimeout/);
  assert.match(html, /id="hud-wave-num">FREE ROAM/);
});
