import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeBalance, listPeople } from './people';
import { canEdit, settleAction } from './settlement';
import type { FriendsResponse, Transaction } from './types';

const loan = (more: Partial<Transaction>): Transaction =>
  ({ id: 't', type: 'DEBT', amount: 100, userId: 'aku', debtStatus: 'UNPAID', counterpartyUserId: null, counterpartyName: 'Budi', linkedTransactionId: null, coupleSpaceId: null, ...more }) as Transaction;
const paired = (more: Partial<Transaction>) => loan({ counterpartyUserId: 'budi', linkedTransactionId: 'pasangannya', ...more });

test('langkah pelunasan', () => {
  assert.equal(settleAction(loan({}), 'aku', null)?.mode, 'SETTLE_EXTERNAL');
  assert.equal(settleAction(paired({}), 'aku', null)?.mode, 'MARK_PAID');
  assert.equal(settleAction(paired({ debtStatus: 'PENDING_CONFIRMATION' }), 'aku', null), null);
  assert.equal(settleAction(paired({ type: 'RECEIVABLE' }), 'aku', null), null);
  assert.deepEqual(settleAction(paired({ type: 'RECEIVABLE', debtStatus: 'PENDING_CONFIRMATION' }), 'aku', null)?.canReject, true);
  assert.equal(settleAction(loan({ counterpartyUserId: 'sari', coupleSpaceId: 'lama' }), 'aku', 'baru')?.mode, 'SETTLE_EXTERNAL');
  assert.equal(settleAction(loan({ debtStatus: 'SETTLED' }), 'aku', null), null);
  assert.equal(settleAction(loan({ userId: 'orang lain' }), 'aku', null), null);
});

test('catatan yang terhubung ke orang lain tidak bisa diubah', () => {
  assert.ok(canEdit(loan({}), 'aku'));
  assert.ok(!canEdit(paired({}), 'aku'));
  assert.ok(!canEdit(loan({}), 'orang lain'));
});

test('ringkasan hutang per orang', () => {
  assert.equal(describeBalance([]), 'Tidak ada hutang');
  assert.match(describeBalance([loan({})]), /^Kamu perlu bayar/);
  assert.match(describeBalance([loan({ type: 'RECEIVABLE' })]), /^Perlu bayar kamu/);
  assert.match(describeBalance([loan({ debtStatus: 'PENDING_CONFIRMATION' })]), /menunggu dicek/);
  assert.match(describeBalance([loan({}), loan({ type: 'RECEIVABLE' })]), /^Impas, 2/);
});

test('orang yang masih punya hutang tetap terlihat walau sudah bukan teman', () => {
  const people = listPeople({
    friends: [{ friendshipId: 'f1', user: { id: 'ani', name: 'Ani', image: null, friendCode: 'ANI23456' } }],
    unsettledDebts: [paired({})],
  } as unknown as FriendsResponse);
  assert.deepEqual(people.map(({ name, friendshipId }) => [name, friendshipId]), [['Budi', null], ['Ani', 'f1']]);
});
