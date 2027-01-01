import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatShare, roundUp, toDays, toShares } from './charts';
import { createFilters, toQuery } from './filters';
import { currentMonth } from './format';
import { inviteUrl, readInvite } from './invite';
import { describeSchedule, firstRunDate, scheduleDay } from './schedule';

test('jadwal rutin berikutnya', () => {
  assert.equal(firstRunDate({ frequency: 'MONTHLY', day: 25 }, '2026-12-25'), '2026-12-25');
  assert.equal(firstRunDate({ frequency: 'MONTHLY', day: 25 }, '2026-12-26'), '2027-01-25');
  assert.equal(firstRunDate({ frequency: 'MONTHLY', day: 31 }, '2027-02-01'), '2027-02-28');
  assert.equal(firstRunDate({ frequency: 'WEEKLY', day: 1 }, '2026-12-31'), '2027-01-04');
  assert.equal(firstRunDate({ frequency: 'DAILY', day: 9 }, '2026-12-31'), '2026-12-31');
  assert.equal(scheduleDay('WEEKLY', '2026-12-27'), 0);
  assert.equal(describeSchedule({ frequency: 'WEEKLY', day: 0 }), 'Tiap Minggu');
});

test('kode undangan dari ketikan, tautan, dan QR', () => {
  assert.equal(readInvite(' abcd-2345 ', 'add'), 'ABCD2345');
  assert.equal(readInvite(inviteUrl('add', 'ABCD2345'), 'add'), 'ABCD2345');
  assert.equal(readInvite(inviteUrl('join', 'ABC234'), 'add'), '');
  assert.equal(readInvite('https://contoh.com/promo', 'join'), '');
  assert.equal(readInvite('<script>', 'add'), '');
});

test('saringan menjadi permintaan ke server', () => {
  assert.equal(toQuery(createFilters()), `month=${currentMonth()}`);
  assert.equal(toQuery(createFilters({ debtStatus: 'UNPAID' })), 'debtStatus=UNSETTLED');
  assert.equal(new URLSearchParams(toQuery(createFilters({ search: 'kopi & susu' }))).get('search'), 'kopi & susu');
});

test('data grafik', () => {
  const days = toDays([{ date: '2026-12-02', income: 100, expense: 30 }], '2026-12', '2026-12-03');
  assert.deepEqual(days.map(({ total }) => total), [0, 70, 70]);
  assert.equal(toDays([], '2026-02', '2026-12-03').length, 28);
  assert.deepEqual([0, 7, 120, 5001].map(roundUp), [0, 10, 200, 10_000]);
  const shares = toShares([{ categoryId: 'a', name: 'A', amount: 999 }, { categoryId: null, name: 'B', amount: 1 }, { categoryId: 'c', name: 'C', amount: 0 }] as never);
  assert.deepEqual(shares.map(({ key, share }) => [key, formatShare(share)]), [['a', '100%'], ['B', '<1%']]);
});
