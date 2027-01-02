// Run with node game/scripts/tune-save-test.mjs. No browser save is touched.
import assert from 'node:assert/strict';
import {store} from '../src/store.js';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', {value: {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
}});

const fresh = store.loadSettings();
assert.deepEqual(fresh.tune, {});
fresh.tune.abs = 1;
store.saveSettings(fresh);
assert.deepEqual(store.loadSettings().tune, {abs: 1});

const old = {steeringTravel: 58, turnFactor: .34, brakeBias: 62};
const other = {car: 's13', quality: 'low', light: {exposure: .87}, zoom: .68};
store.saveSettings({...other, tune: old});
const migrated = store.loadSettings();
assert.deepEqual(migrated.tune, {});
assert.deepEqual(migrated.previousTune, old);
for (const key of Object.keys(other)) assert.deepEqual(migrated[key], other[key]);
assert.deepEqual(store.loadSettings(), migrated);

migrated.tune.steeringTravel = 55;
store.saveSettings(migrated);
assert.deepEqual(store.loadSettings().tune, {steeringTravel: 55});
migrated.tune = {};
store.saveSettings(migrated);
assert.deepEqual(store.loadSettings().tune, {});
assert.deepEqual(store.loadSettings().previousTune, old);
console.log('Passed fresh save, legacy tune migration, subsequent edits and reset.');
