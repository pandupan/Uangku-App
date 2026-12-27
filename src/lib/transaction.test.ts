import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildPayload, buildSplitPatch, changeAmount, changeCoupleMode, changeShare, changeSplitStyle, changeType, formFromDraft, formFromTransaction,
  halfSplit, newForm, previewSplit, settleActionFor, validateForm, type TransactionForm,
} from './transaction';
import type { ActiveCouple, Category, Transaction, VoiceDraft, Wallet } from './types';

const couple: ActiveCouple = {
  id: 'space', name: 'Rumah Kita', partnerId: 'sari', partnerName: 'Sari', pendingCount: 0,
  partnerWallets: [{ id: 'pw', name: 'OVO Sari', icon: 'ovo', type: 'EWALLET' }],
};
const wallets: Wallet[] = [
  { id: 'w1', userId: 'andi', name: 'Tunai', type: 'CASH', icon: 'wallet', balance: 0, isSharedWithPartner: false },
  { id: 'w2', userId: 'andi', name: 'Bersama', type: 'SHARED', icon: 'shared', balance: 0, isSharedWithPartner: true, coupleSpaceId: 'space' },
];
const form = (over: Partial<TransactionForm> = {}): TransactionForm => ({
  type: 'EXPENSE', amountInput: '50.001', description: ' Makan ', date: '2026-12-27', walletId: 'w1', targetWalletId: 'w2',
  categoryId: 'c1', counterpartyName: '', withPartnerDebt: false, coupleMode: 'NONE', splitStyle: 'EQUAL',
  payerShareInput: '', partnerShareInput: '', partnerWalletId: '', receiptKey: null, ...over,
});
const ctx = { couple, wallets };

test('bagi dua menjaga total saat ganjil', () => {
  assert.deepEqual(halfSplit(50001), { payerShareAmount: 25001, partnerShareAmount: 25000 });
});

test('pengeluaran biasa', () => {
  const p = buildPayload(form(), ctx);
  assert.equal(p.amount, 50001);
  assert.equal(p.description, 'Makan');
  assert.equal(p.targetWalletId, null);
  assert.equal(p.isCoupleShared, false);
  assert.equal(p.splitMode, 'NONE');
});

test('dompet bersama menandai transaksi sebagai transaksi bersama', () => {
  const p = buildPayload(form({ walletId: 'w2' }), ctx);
  assert.equal(p.isCoupleShared, true);
  assert.equal(p.coupleSpaceId, 'space');
});

test('bayar masing-masing memakai dompet utama pasangan bila belum dipilih', () => {
  const p = buildPayload(form({ coupleMode: 'EACH_PAYS' }), ctx);
  assert.equal(p.splitMode, 'EACH_PAYS');
  assert.equal(p.partnerWalletId, 'pw');
  assert.equal((p.payerShareAmount ?? 0) + (p.partnerShareAmount ?? 0), 50001);
});

test('porsi kustom harus sama dengan nominal', () => {
  const bad = form({ coupleMode: 'TALANGI', splitStyle: 'CUSTOM', payerShareInput: '10.000', partnerShareInput: '20.000' });
  assert.match(previewSplit(bad).error ?? '', /harus sama/);
  assert.match(validateForm(bad, ctx) ?? '', /harus sama/);
  assert.equal(validateForm({ ...bad, type: 'INCOME' }, ctx), null);
});

test('hutang tidak menyentuh dompet dan butuh nama pihak', () => {
  assert.match(validateForm(form({ type: 'DEBT' }), ctx) ?? '', /Nama kontak/);
  const p = buildPayload(form({ type: 'DEBT', withPartnerDebt: true }), ctx);
  assert.equal(p.walletId, null);
  assert.equal(p.counterpartyUserId, 'sari');
  assert.equal(p.counterpartyName, 'Sari');
  assert.equal(p.categoryId, null);
});

test('transfer ke dompet yang sama ditolak', () => {
  assert.match(validateForm(form({ type: 'TRANSFER', targetWalletId: 'w1' }), ctx) ?? '', /berbeda/);
});

const draft = (over: Partial<VoiceDraft> = {}): VoiceDraft => ({
  tempId: 't', type: 'EXPENSE', amount: 25000, description: '', date: '', walletId: null, targetWalletId: null, categoryId: null,
  counterpartyName: null, isCoupleShared: false, splitMode: 'NONE', payerShareAmount: null, partnerShareAmount: null, partnerWalletId: null, ...over,
});

test('draf suara memakai formulir yang sama', () => {
  const plain = formFromDraft(draft(), wallets, null);
  assert.equal(plain.walletId, 'w1');
  assert.equal(plain.description, 'Catatan Suara');
  assert.equal(validateForm(plain, ctx), null);
  assert.match(validateForm(formFromDraft(draft({ amount: 0 }), wallets, null), ctx) ?? '', /nominal/);

  const split = buildPayload(formFromDraft(draft({ splitMode: 'EACH_PAYS' }), wallets, couple), ctx);
  assert.equal(split.partnerWalletId, 'pw');
  assert.equal(split.coupleSpaceId, 'space');
  assert.equal(split.payerShareAmount, 12500);

  const noPartner = buildPayload(formFromDraft(draft({ splitMode: 'EQUAL' }), wallets, null), { ...ctx, couple: null });
  assert.equal(noPartner.splitMode, 'NONE');
});

const categories: Category[] = [
  { id: 'c1', name: 'Makan', kind: 'EXPENSE', color: '#fff', icon: 'utensils' },
  { id: 'c2', name: 'Gaji', kind: 'INCOME', color: '#fff', icon: 'briefcase' },
];

test('kategori mengikuti jenis transaksi', () => {
  const start = newForm(wallets, categories, couple);
  assert.equal(start.categoryId, 'c1');
  assert.equal(changeType(start, 'INCOME', categories).categoryId, 'c2');
  assert.equal(changeType(start, 'TRANSFER', categories).targetWalletId, 'w2');
});

test('porsi mengikuti nominal sampai diubah sendiri', () => {
  let f = changeCoupleMode(form({ amountInput: '100.000' }), 'EACH_PAYS');
  assert.equal(f.payerShareInput, '50.000');
  f = changeAmount(f, '80.000');
  assert.equal(f.partnerShareInput, '40.000');
  f = changeShare(f, 'payer', '60.000');
  assert.equal(f.partnerShareInput, '20.000');
  assert.equal(previewSplit(f).error, null);
  f = changeAmount(f, '90.000');
  assert.equal(f.payerShareInput, '60.000');
  assert.match(previewSplit(f).error ?? '', /harus sama/);
  const custom = changeSplitStyle(changeCoupleMode(form({ amountInput: '10.000' }), 'TALANGI'), 'CUSTOM');
  assert.deepEqual(previewSplit(changeShare(custom, 'payer', '10.000')).shares, { payerShareAmount: 10000, partnerShareAmount: 0 });
});

test('mengubah transaksi patungan tidak menghapus pembagiannya', () => {
  const tx = {
    id: 't1', userId: 'andi', type: 'EXPENSE', amount: 100000, description: 'Hotel', date: '2026-12-20T12:00:00.000Z', walletId: 'w1',
    categoryId: 'c1', splitMode: 'EACH_PAYS', isCoupleShared: true, payerShareAmount: 70000, partnerShareAmount: 30000,
  } as Transaction;
  const patch = buildSplitPatch({ ...formFromTransaction(tx), description: 'Hotel Bandung' });
  assert.equal('splitMode' in patch, false);
  assert.equal(patch.payerShareAmount, 70000);
  assert.equal(patch.description, 'Hotel Bandung');
  assert.match(validateForm(changeAmount(formFromTransaction(tx), '120.000'), { ...ctx, editing: tx }) ?? '', /harus sama/);
});

test('tindakan pelunasan', () => {
  const tx = { userId: 'andi', type: 'DEBT', debtStatus: 'UNPAID', counterpartyUserId: 'sari', coupleSpaceId: 'space' } as Transaction;
  assert.equal(settleActionFor(tx, 'andi', 'space')?.mode, 'MARK_PAID');
  assert.equal(settleActionFor(tx, 'sari', 'space'), null);
  assert.equal(settleActionFor({ ...tx, debtStatus: 'PENDING_CONFIRMATION' }, 'andi', 'space'), null);
  assert.equal(settleActionFor(tx, 'andi', null)?.mode, 'SETTLE_EXTERNAL');
});
