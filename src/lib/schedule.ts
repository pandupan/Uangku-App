import { DAYS, shiftDay, today } from './format';
import type { Frequency } from './types';

/** `day` adalah tanggal 1 sampai 31 untuk bulanan, atau 0 (Minggu) sampai 6 untuk mingguan. */
export type Schedule = { frequency: Frequency; day: number };

/** "Tiap hari", "Tiap Senin", atau "Tiap tanggal 25". */
export function describeSchedule({ day, frequency }: Schedule): string {
  if (frequency === 'DAILY') return 'Tiap hari';
  return frequency === 'WEEKLY' ? `Tiap ${DAYS[day]}` : `Tiap tanggal ${day}`;
}

/** Hari dalam minggu atau tanggal dalam bulan dari "YYYY-MM-DD". */
export function scheduleDay(frequency: Frequency, ymd: string): number {
  return frequency === 'WEEKLY' ? new Date(`${ymd}T00:00:00Z`).getUTCDay() : Number(ymd.slice(8));
}

/** Tanggal terdekat, bisa hari ini, yang cocok dengan jadwalnya. */
export function firstRunDate({ day, frequency }: Schedule, from = today()): string {
  let ymd = from;
  const matches = () => {
    const date = scheduleDay(frequency, ymd);
    // Tanggal 29 sampai 31 jatuh di hari terakhir pada bulan yang lebih pendek.
    return date === day || (frequency === 'MONTHLY' && date < day && shiftDay(ymd, 1).endsWith('-01'));
  };
  while (frequency !== 'DAILY' && !matches()) ymd = shiftDay(ymd, 1);
  return ymd;
}
