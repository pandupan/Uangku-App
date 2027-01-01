import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countDrafts, draftContext, draftProblem, saveDrafts, toDrafts, withoutSaved } from './drafts';
import type { FormContext } from './transaction-form';
import type { AiResult } from './types';

const result = {
  walletDrafts: [{ tempId: 'w-baru', name: 'GoPay', type: 'E_WALLET', icon: 'gopay', color: '#60A5FA', balance: 0 }],
  categoryDrafts: [{ tempId: 'k-baru', name: 'Kucing', kind: 'EXPENSE', icon: 'other', color: '#FFD54F' }],
  settlementDrafts: [
    { tempId: 's1', action: 'MARK_PAID', transactionId: 'h1' },
    { tempId: 's2', action: 'UNMATCHED', transactionId: null },
  ],
  drafts: [{
    tempId: 'c1', type: 'EXPENSE', amount: 20_000, description: 'Pasir kucing', date: '2026-12-31', walletId: null, newWalletTempId: 'w-baru', targetWalletId: null,
    categoryId: null, newCategoryTempId: 'k-baru', counterpartyName: null, splitMode: 'NONE', partnerShareAmount: null,
  }],
} as unknown as AiResult;
const empty: FormContext = { wallets: [], categories: [], couple: null, editing: null };

test('yang dibuat lebih dulu dipakai oleh catatan sesudahnya', async () => {
  const drafts = toDrafts(result);
  const context = draftContext(drafts, empty);
  assert.equal(countDrafts(drafts), 4);
  assert.equal(draftProblem(drafts, context), null);

  const calls: [string, unknown][] = [];
  const saved = new Map<string, string>();
  await saveDrafts(drafts, context, saved, async (path, body) => {
    calls.push([path, body]);
    return { wallet: { id: 'w-asli' }, category: { id: 'k-asli' } } as never;
  });
  assert.deepEqual(calls.map(([path]) => path), ['/api/wallets', '/api/categories', '/api/transactions/h1/settle', '/api/transactions']);
  const [{ walletId, categoryId }] = (calls[3][1] as { items: { walletId: string; categoryId: string }[] }).items;
  assert.deepEqual([walletId, categoryId], ['w-asli', 'k-asli']);
});

test('gagal di tengah: yang sudah tersimpan tidak disimpan dua kali', async () => {
  const drafts = toDrafts(result);
  const context = draftContext(drafts, empty);
  const saved = new Map<string, string>();
  const post = async (path: string) => {
    if (path === '/api/transactions') throw new Error('putus');
    return { wallet: { id: 'w-asli' }, category: { id: 'k-asli' } } as never;
  };
  await assert.rejects(saveDrafts(drafts, context, saved, post));
  const rest = withoutSaved(drafts, saved);
  assert.equal(countDrafts(rest), 1);
  assert.equal(rest.notes[0].form.walletId, 'w-asli');
});
