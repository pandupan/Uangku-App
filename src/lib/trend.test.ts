import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTrend, trendTotals } from './trend';

test('deret harian tanpa bolong', () => {
  const points = buildTrend([
    { date: '2026-12-20', income: 0, expense: 30 },
    { date: '2026-12-18', income: 500, expense: 0 },
  ]);
  assert.equal(points.length, 7);
  assert.equal(points[0].date, '2026-12-14');
  assert.equal(points.at(-1)?.date, '2026-12-20');
  assert.equal(points.at(-1)?.cumulative, 470);
  const totals = trendTotals(points);
  assert.equal(totals.activeDays, 2);
  assert.equal(totals.incomeDwarfsExpense, true);
});

test('awal bulan tetap menampilkan satu minggu', () => {
  const points = buildTrend([{ date: '2026-02-02', income: 10, expense: 0 }]);
  assert.deepEqual([points[0].day, points.at(-1)?.day], [1, 7]);
  assert.deepEqual(buildTrend([]), []);
});
