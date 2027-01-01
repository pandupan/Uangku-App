import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPayload, hasUnsavedInput, looksLikeRepayment, newForm, toForm, validateForm, withDefaults, type FormContext } from './transaction-form';
import type { Category, CoupleInfo, Transaction, Wallet } from './types';

const wallet = (id: string, more: Partial<Wallet> = {}): Wallet =>
  ({ id, name: id, icon: 'cash', type: 'CASH', color: '#FFD54F', balance: 100, userId: 'aku', isArchived: false, isSharedWithPartner: false, coupleSpaceId: null, ...more });
const category = (id: string, kind: Category['kind']): Category => ({ id, name: id, kind, icon: 'food', color: '#FFD54F', isDefault: true });
const couple: CoupleInfo = { id: 'ruang', name: 'Rumah', partnerId: 'dia', partnerName: 'Sari', partnerWallets: [{ id: 'dp', name: 'dp', icon: 'cash', type: 'CASH' }] };
const context: FormContext = { wallets: [wallet('w1'), wallet('w2')], categories: [category('makan', 'EXPENSE'), category('gaji', 'INCOME')], couple, editing: null };
const build = (form: Parameters<typeof newForm>[0], other: Partial<FormContext> = {}) => buildPayload(withDefaults(newForm(form), { ...context, ...other }), { ...context, ...other });

test('pilihan awal: dompet terakhir dipakai, kategori mengikuti jenis', () => {
  const form = withDefaults(newForm({ categoryId: 'gaji' }), context, 'w2');
  assert.deepEqual([form.walletId, form.targetWalletId, form.categoryId], ['w2', 'w1', 'makan']);
  assert.equal(withDefaults(newForm({ walletId: 'sudah-dihapus' }), context).walletId, 'w1');
});

test('catatan lama yang dompetnya sudah tidak ada tidak pindah dompet diam-diam', () => {
  const editing = { walletId: 'hilang', splitMode: 'NONE' } as Transaction;
  assert.equal(withDefaults(newForm({ walletId: 'hilang' }), { ...context, editing }).walletId, '');
});

test('isian yang belum lengkap ditolak dengan pesan', () => {
  const check = (form: Parameters<typeof newForm>[0]) => validateForm(newForm(form), context);
  assert.match(check({}) ?? '', /nominal/);
  assert.match(check({ amount: 1 }) ?? '', /dompet/);
  assert.match(check({ amount: 1, type: 'DEBT', counterpartyName: '  ' }) ?? '', /siapa/);
  assert.match(check({ amount: 1, type: 'TRANSFER', walletId: 'w1' }) ?? '', /tujuan/);
  assert.match(check({ amount: 100, walletId: 'w1', split: 'TALANGI', partnerShare: 101 }) ?? '', /melebihi/);
  assert.equal(check({ amount: 1, type: 'DEBT', counterpartyName: 'Budi' }), null);
});

test('patungan: bagi rata, porsi sendiri, dan bayar masing-masing', () => {
  const equal = build({ amount: 101, split: 'TALANGI' });
  assert.deepEqual([equal.splitMode, equal.payerShareAmount, equal.partnerShareAmount, equal.partnerWalletId], ['EQUAL', 51, 50, null]);
  assert.equal(build({ amount: 100, split: 'TALANGI', partnerShare: 70 }).splitMode, 'CUSTOM');
  assert.equal(build({ amount: 100, split: 'EACH_PAYS' }).partnerWalletId, 'dp');
  assert.equal(build({ amount: 100, split: 'TALANGI' }, { couple: null }).splitMode, undefined);
});

test('data yang tidak berlaku untuk jenisnya tidak ikut terkirim', () => {
  const debt = build({ type: 'DEBT', amount: 5, counterpartyUserId: 'dia', counterpartyName: 'Sari' });
  assert.deepEqual([debt.walletId, debt.categoryId, debt.coupleSpaceId], [null, null, 'ruang']);
  const transfer = build({ type: 'TRANSFER', amount: 5, categoryId: 'makan', counterpartyName: 'Budi' });
  assert.deepEqual([transfer.targetWalletId, transfer.categoryId, transfer.description, 'counterpartyName' in transfer], ['w2', null, 'Transfer', false]);
  assert.equal(build({ amount: 5 }).description, 'makan');
});

test('mengubah catatan tanpa mengganti dompet tidak mengubah pembagiannya', () => {
  const editing = { walletId: 'w1', splitMode: 'NONE' } as Transaction;
  assert.equal('isCoupleShared' in build({ amount: 5, walletId: 'w1' }, { editing }), false);
});

test('draf dan catatan tersimpan menjadi isian yang sama', () => {
  const form = toForm({
    type: 'EXPENSE', amount: 100, description: 'Makan', date: '2026-12-26T17:30:00Z', walletId: 'w1', targetWalletId: null,
    categoryId: null, counterpartyName: null, splitMode: 'EQUAL', partnerShareAmount: 50,
  });
  assert.deepEqual([form.date, form.split, form.partnerShare, form.categoryId], ['2026-12-27', 'TALANGI', null, '']);
});

test('peringatan membayar hutang dan isian yang belum disimpan', () => {
  assert.ok(looksLikeRepayment(newForm({ type: 'DEBT', description: 'bayar hutang ke Budi' })));
  assert.ok(!looksLikeRepayment(newForm({ type: 'EXPENSE', description: 'bayar hutang ke Budi' })));
  const start = newForm();
  assert.ok(!hasUnsavedInput({ ...start, walletId: 'w2' }, start, true));
  assert.ok(hasUnsavedInput({ ...start, walletId: 'w2' }, start, false));
  assert.ok(hasUnsavedInput({ ...start, amount: 1 }, start, true));
});
