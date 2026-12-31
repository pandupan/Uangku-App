import { currentMonth } from './format';
import type { DebtStatus, TransactionType } from './types';

/** Saringan layar Transaksi. Yang kosong berarti tidak disaring. */
export type Filters = {
  type: TransactionType | '';
  walletId: string;
  categoryId: string;
  debtStatus: DebtStatus | '';
  friendId: string;
  coupleOnly: boolean;
  search: string;
  /** "YYYY-MM" atau "ALL". */
  month: string;
};

/** Yang diatur dari lembar "Saring" dan ikut dihitung di tombolnya. */
export const SHEET_FILTERS = ['walletId', 'categoryId', 'debtStatus', 'friendId', 'coupleOnly'] as const;

/** Hutang lama tetap penting, jadi tanpa bulan yang diminta semuanya ditampilkan. */
export function createFilters(wanted: Partial<Filters> = {}): Filters {
  const aboutDebt = wanted.type === 'DEBT' || wanted.type === 'RECEIVABLE' || wanted.debtStatus || wanted.friendId;
  return {
    type: '', walletId: '', categoryId: '', debtStatus: '', friendId: '', coupleOnly: false, search: '',
    month: aboutDebt ? 'ALL' : currentMonth(),
    ...wanted,
  };
}

export function toQuery(filters: Filters): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && value !== 'ALL') query.set(name, String(value));
  }
  // Yang menunggu konfirmasi juga belum lunas.
  if (filters.debtStatus === 'UNPAID') query.set('debtStatus', 'UNSETTLED');
  return query.toString();
}
