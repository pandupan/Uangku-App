import type { DailyTrend } from './types';

export type TrendPoint = { date: string; day: number; income: number; expense: number; net: number; cumulative: number };

const daysIn = (month: string) => {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
};

/** Rentang yang ditampilkan: minimal 7 atau 14 hari supaya grafik tidak terlalu renggang. */
function windowOf(first: number, last: number, days: number): [number, number] {
  const span = last - first + 1;
  if (span > 14) return [first, last];
  const length = Math.min(span <= 7 ? 7 : 14, days);
  const end = Math.max(last, length);
  return [end - length + 1, end];
}

/** Deret harian tanpa bolong, dengan saldo kumulatif sejak hari pertama yang ada transaksinya. */
export function buildTrend(data: DailyTrend[]): TrendPoint[] {
  const active = data.filter((d) => d.income > 0 || d.expense > 0).sort((a, b) => a.date.localeCompare(b.date));
  if (active.length === 0) return [];
  const month = active[active.length - 1].date.slice(0, 7);
  const byDate = new Map<string, { income: number; expense: number }>();
  for (const { date, income, expense } of active) {
    const sum = byDate.get(date) ?? { income: 0, expense: 0 };
    byDate.set(date, { income: sum.income + income, expense: sum.expense + expense });
  }
  const dayOf = (date: string) => Number(date.slice(8, 10));
  const first = active[0].date.startsWith(month) ? dayOf(active[0].date) : 1;
  const [start, end] = windowOf(first, dayOf(active[active.length - 1].date), daysIn(month));

  let cumulative = 0;
  return Array.from({ length: end - start + 1 }, (_, i) => {
    const day = start + i;
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const { income, expense } = byDate.get(date) ?? { income: 0, expense: 0 };
    cumulative += income - expense;
    return { date, day, income, expense, net: income - expense, cumulative };
  });
}

export const isActive = (p: TrendPoint) => p.income > 0 || p.expense > 0;

export function trendTotals(points: TrendPoint[]) {
  const income = points.reduce((sum, p) => sum + p.income, 0);
  const expense = points.reduce((sum, p) => sum + p.expense, 0);
  const maxIncome = Math.max(0, ...points.map((p) => p.income));
  const maxExpense = Math.max(0, ...points.map((p) => p.expense));
  return {
    income,
    expense,
    net: income - expense,
    activeDays: points.filter(isActive).length,
    maxExpense,
    /** Pemasukan jauh lebih besar sehingga pengeluaran harian sulit terbaca di grafik arus kas. */
    incomeDwarfsExpense: maxExpense > 0 && maxIncome >= 4 * maxExpense,
  };
}

/** Label tanggal yang ditampilkan di sumbu supaya tidak bertumpuk. */
export function showsLabel(index: number, total: number): boolean {
  if (total <= 10 || index === 0 || index === total - 1) return true;
  const step = total <= 16 ? 2 : Math.ceil(total / 7);
  return index % step === 0 && total - 1 - index >= step / 2;
}
