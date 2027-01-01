import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarWeeks, dayLabel, formatDate, parseAmount, rupiah, rupiahShort, shiftDay, shiftMonth, today, toYmd } from './format';

test('rupiah', () => {
  assert.equal(rupiah(25000), 'Rp\u00A025.000');
  assert.equal(rupiah(-1500000), '-Rp\u00A01.500.000');
  assert.equal(rupiah(0), 'Rp\u00A00');
  assert.equal(rupiahShort(1500000), 'Rp 1,5 jt');
  assert.equal(rupiahShort(2000), 'Rp 2 rb');
  assert.equal(rupiahShort(10_000_000), 'Rp 10 jt');
});

test('nominal input', () => {
  assert.equal(parseAmount('Rp 1.250.000'), 1250000);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseAmount('99999999999999999999'), 0);
});

test('tanggal memakai WIB', () => {
  assert.equal(today(new Date('2026-12-26T17:30:00Z')), '2026-12-27');
  assert.equal(today(new Date('2026-12-26T16:59:00Z')), '2026-12-26');
  assert.equal(toYmd('2026-12-26T17:00:00.000Z'), '2026-12-27');
  assert.equal(formatDate('2026-08-05'), '5 Agu 2026');
  assert.equal(dayLabel(today()), 'Hari ini');
  assert.equal(dayLabel(shiftDay(today(), -1)), 'Kemarin');
  assert.equal(dayLabel('2020-12-27'), 'Minggu, 27 Des 2020');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
});

test('kalender dimulai Senin dan mencakup sebulan penuh', () => {
  const weeks = calendarWeeks('2026-02');
  assert.equal(weeks[0][0].ymd, '2026-01-26');
  assert.equal(weeks.flat().filter((d) => d.inMonth).length, 28);
  assert.ok(weeks.every((w) => w.length === 7));
});
