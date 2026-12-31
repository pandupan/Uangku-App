export const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
/** Mulai dari Minggu, sama seperti `Date.getUTCDay()`. */
export const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const THOUSANDS = /\B(?=(?:\d{3})+(?!\d))/g;
const YMD = /^(\d{4})-(\d{2})-(\d{2})/;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

/** 25000 menjadi "Rp 25.000". Spasinya tetap, supaya "Rp" tidak terpisah baris dari angkanya. */
export function rupiah(amount: number): string {
  const value = Math.trunc(amount);
  const digits = Math.abs(value).toString().replace(THOUSANDS, '.');
  return value < 0 ? `-Rp\u00A0${digits}` : `Rp\u00A0${digits}`;
}

/** Bentuk ringkas untuk grafik: "Rp 1,5 jt". */
export function rupiahShort(amount: number): string {
  const value = Math.trunc(amount);
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const short = (n: number) => n.toFixed(1).replace('.', ',').replace(/,0$/, '');
  if (abs >= 1e9) return `${sign}Rp ${short(abs / 1e9)} M`;
  if (abs >= 1e6) return `${sign}Rp ${short(abs / 1e6)} jt`;
  if (abs >= 1e3) return `${sign}Rp ${short(abs / 1e3)} rb`;
  return `${sign}Rp ${abs}`;
}

/** Ambil angka dari teks nominal; titik dan "Rp" diabaikan. */
export function parseAmount(input: string): number {
  const value = Number(input.replace(/\D/g, ''));
  return Number.isSafeInteger(value) ? value : 0;
}

/** Tanggal hari ini di zona waktu WIB, sama dengan aplikasi web. */
export function today(now: Date = new Date()): string {
  return new Date(now.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

export const currentMonth = (now?: Date) => today(now).slice(0, 7);

function parts(ymd: string) {
  const match = YMD.exec(ymd);
  return match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : null;
}

/** Tanggal kalender WIB (YYYY-MM-DD) dari tanggal polos atau stempel waktu ISO. */
export function toYmd(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : today(date);
}

export function formatDate(value: string): string {
  const p = parts(toYmd(value));
  return p ? `${p.day} ${MONTHS_SHORT[p.month - 1]} ${p.year}` : value;
}

/** Judul per hari: "Hari ini", "Kemarin", atau "Jumat, 25 Des". Tahun hanya ditulis bila bukan tahun ini. */
export function dayLabel(value: string): string {
  const ymd = toYmd(value);
  const p = parts(ymd);
  if (!p) return value;
  const now = today();
  if (ymd === now) return 'Hari ini';
  if (ymd === shiftDay(now, -1)) return 'Kemarin';
  const day = DAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  const date = formatDate(ymd);
  return `${day}, ${ymd.slice(0, 4) === now.slice(0, 4) ? date.slice(0, -5) : date}`;
}

export function monthLabel(month: string): string {
  const [year, m] = month.split('-');
  const name = MONTHS[Number(m) - 1];
  return name ? `${name} ${year}` : month;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export function shiftDay(ymd: string, delta: number): string {
  const p = parts(ymd);
  if (!p) return today();
  return new Date(Date.UTC(p.year, p.month - 1, p.day + delta)).toISOString().slice(0, 10);
}

export type CalendarDay = { ymd: string; day: number; inMonth: boolean };

/** Baris kalender satu bulan, dimulai hari Senin. */
export function calendarWeeks(month: string): CalendarDay[][] {
  const [year, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const first = `${month}-01`;
  const days = Array.from({ length: total }, (_, i) => {
    const ymd = shiftDay(first, i - lead);
    return { ymd, day: Number(ymd.slice(8)), inMonth: ymd.startsWith(month) };
  });
  return Array.from({ length: total / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7));
}

export function formatDuration(seconds: number): string {
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
