import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextVersion } from './next-version.mjs';

test('menaikkan patch dari rilis tertinggi, bukan urutan huruf', () => {
  assert.equal(nextVersion('1.0.0', ['v1.0.0']), '1.0.1');
  assert.equal(nextVersion('1.0.0', ['v1.0.9', 'v1.0.10', 'v1.0.2']), '1.0.11');
});

test('versi app.json dipakai bila lebih tinggi atau belum ada rilis', () => {
  assert.equal(nextVersion('1.1.0', ['v1.0.7']), '1.1.0');
  assert.equal(nextVersion('1.0.0', []), '1.0.0');
  assert.equal(nextVersion('1.1.0', ['v1.1.0', 'v1.0.7']), '1.1.1');
});

test('mengabaikan tag lain dan menolak versi yang salah bentuk', () => {
  assert.equal(nextVersion('1.0.0', ['v1.0.0', 'v2-beta', 'vcoba']), '1.0.1');
  assert.throws(() => nextVersion('1.0', []));
});
