import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isResetConfirmed, RESET_CONFIRMATION, resetSuccessMessage } from './reset';

test('konfirmasi reset data harus RESET persis setelah dipangkas spasi', () => {
  assert.equal(RESET_CONFIRMATION, 'RESET');
  assert.equal(isResetConfirmed('RESET'), true);
  assert.equal(isResetConfirmed('  RESET  '), true);
  assert.equal(isResetConfirmed('reset'), false);
  assert.equal(isResetConfirmed('Reset'), false);
  assert.equal(isResetConfirmed('RESE'), false);
  assert.equal(isResetConfirmed('RESET!'), false);
  assert.equal(isResetConfirmed(''), false);
});

test('pesan sukses reset menjelaskan ruang pasangan yang diakhiri', () => {
  assert.equal(
    resetSuccessMessage({ unlinkedSpaceName: null }),
    'Data berhasil direset ke Rp 0. Akunmu tetap aktif.',
  );
  assert.equal(
    resetSuccessMessage({ unlinkedSpaceName: 'Rumah' }),
    'Data direset ke Rp 0. Ruang "Rumah" juga diakhiri.',
  );
});
