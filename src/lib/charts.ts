import { today } from './format';
import type { CategorySpending, DailyTrend } from './types';

export type Day = DailyTrend & { /** Selisih masuk dan keluar sejak tanggal 1. */ total: number };

/** Semua tanggal dalam sebulan, termasuk yang tanpa catatan. */
export function toDays(trend: DailyTrend[], month: string, now = today()): Day[] {
  const byDate = new Map(trend.map((item) => [item.date, item]));
  const [year, m] = month.split('-').map(Number);
  // Bulan ini berhenti di hari ini, kecuali ada catatan bertanggal sesudahnya.
  const lastDate = trend.at(-1)?.date ?? now;
  const last = !now.startsWith(month) ? new Date(Date.UTC(year, m, 0)).getUTCDate() : Number((lastDate > now ? lastDate : now).slice(8));
  let total = 0;
  return Array.from({ length: last }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, '0')}`;
    const { expense = 0, income = 0 } = byDate.get(date) ?? {};
    total += income - expense;
    return { date, expense, income, total };
  });
}

/** Membulatkan ke atas ke angka yang enak dibaca: 1, 2, atau 5 lalu nol. */
export function roundUp(value: number): number {
  if (value <= 0) return 0;
  const step = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5].find((factor) => factor * step >= value) ?? 10) * step;
}

export type Share = CategorySpending & { key: string; /** Bagian dari total, 0 sampai 1. */ share: number };

export function toShares(items: CategorySpending[]): Share[] {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  return items.filter((item) => item.amount > 0).map((item) => ({ ...item, key: item.categoryId ?? item.name, share: item.amount / total }));
}

export function formatShare(share: number): string {
  const percent = Math.round(share * 100);
  return percent === 0 ? '<1%' : `${percent}%`;
}
