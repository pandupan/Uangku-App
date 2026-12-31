import { router, type Href } from 'expo-router';

import { createFilters, type Filters } from './filters';
import { currentMonth, monthLabel } from './format';
import { rememberTransaction } from './queries';
import { createStore, showToast } from './store';
import type { SettleMode, Transaction, TransactionType } from './types';
import type { SplitChoice } from './transaction-form';

let lastPush = 0;

/** Membuka layar baru. Ketukan ganda yang cepat tidak membukanya dua kali. */
export function open(href: Href) {
  const now = Date.now();
  if (now - lastPush < 500) return;
  lastPush = now;
  router.push(href);
}

export const openForm = (defaults: { type?: TransactionType; split?: SplitChoice; counterpartyUserId?: string; counterpartyName?: string } = {}) =>
  open({ pathname: '/transaction', params: defaults });

export function openSettle(tx: Transaction, mode: SettleMode) {
  rememberTransaction(tx);
  open({ pathname: '/settle', params: { id: tx.id, mode } });
}

export const filterStore = createStore<Filters>(createFilters());

/** Buka layar Transaksi dengan saringan tertentu. */
export function openTransactions(filters?: Partial<Filters>) {
  filterStore.set(createFilters(filters));
  router.navigate('/transactions');
}

/** Pemberitahuan setelah menyimpan. Catatan bulan lain diberi tahu bulannya, supaya tidak dikira hilang. */
export function announceSaved(dates: string[]) {
  const otherMonth = dates.map((date) => date.slice(0, 7)).find((month) => month !== currentMonth());
  showToast({
    message: otherMonth ? `Tersimpan di ${monthLabel(otherMonth)}.` : 'Tersimpan.',
    action: dates.length > 0 ? { label: 'Lihat', run: () => openTransactions(otherMonth ? { month: otherMonth } : {}) } : undefined,
  });
}
