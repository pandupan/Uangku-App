import { useSyncExternalStore } from 'react';

import { jsonFile } from './storage';
import { currentMonth } from './format';
import type { Transaction, TransactionType } from './types';

/** Nilai bersama di luar pohon React, untuk hal yang bisa diubah dari layar mana pun. */
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const get = () => value;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return {
    get,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    useValue: () => useSyncExternalStore(subscribe, get, get),
  };
}

/** Pilihan yang diingat di HP ini saja. */
type Prefs = {
  balanceHidden: boolean;
  /** Per akun. Kosong berarti ikut ada atau tidaknya Ruang Pasangan. */
  coupleMode: Record<string, boolean>;
  /** Gaji dan jajan biasanya beda dompet, jadi diingat per jenis. */
  lastWallet: Partial<Record<TransactionType, string>>;
  /** Akun dan bulan terakhir pengingat verifikasi ditutup. */
  verifyDismissed: string;
};
const prefsFile = jsonFile<Partial<Prefs>>('pilihan', 'document');
const prefs = createStore<Prefs>({ balanceHidden: false, coupleMode: {}, lastWallet: {}, verifyDismissed: '', ...prefsFile.read() });

export const usePrefs = prefs.useValue;
export const getPrefs = prefs.get;
export function setPrefs(changes: Partial<Prefs>) {
  prefs.set({ ...prefs.get(), ...changes });
  prefsFile.write(prefs.get());
}
export const setCoupleMode = (userId: string, on: boolean) => setPrefs({ coupleMode: { ...prefs.get().coupleMode, [userId]: on } });
export const verifyKey = (userId: string) => `${userId}:${currentMonth()}`;

export type ToastContent = { message: string; action?: { label: string; run: () => unknown } };
export const toastStore = createStore<ToastContent | null>(null);
export const showToast = toastStore.set;

/** Catatan yang rinciannya sedang dibuka. */
export const detailStore = createStore<Transaction | null>(null);
export const openDetail = detailStore.set;
