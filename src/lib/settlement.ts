import type { SettleMode, Transaction } from './types';

export type SettleAction = { mode: SettleMode; label: string; /** Penerima boleh menolak bila uangnya belum masuk. */ canReject?: boolean };

export const counterpartyName = (tx: Transaction) => tx.counterpartyUser?.name ?? tx.counterpartyName;

/** Pelunasan yang menunggu dicek pengguna ini. */
export const isWaitingForMe = (tx: Transaction) => tx.type === 'RECEIVABLE' && tx.debtStatus === 'PENDING_CONFIRMATION';

/**
 * Langkah pelunasan yang boleh dilakukan pengguna ini, atau null.
 * Catatan berpasangan (dengan teman atau pasangan) butuh dua langkah:
 * yang berhutang menandai sudah bayar, lalu penerima mengonfirmasi.
 */
export function settleAction(tx: Transaction, userId: string, spaceId: string | null): SettleAction | null {
  const isLoan = tx.type === 'DEBT' || tx.type === 'RECEIVABLE';
  if (!isLoan || tx.debtStatus === 'SETTLED' || tx.userId !== userId) return null;

  const inActiveSpace = spaceId !== null && tx.coupleSpaceId === spaceId;
  const paired = !!tx.counterpartyUserId && (!!tx.linkedTransactionId || inActiveSpace);
  if (!paired) return { mode: 'SETTLE_EXTERNAL', label: tx.type === 'RECEIVABLE' ? 'Sudah dibayar' : 'Sudah kubayar' };
  if (tx.type === 'DEBT' && tx.debtStatus === 'UNPAID') return { mode: 'MARK_PAID', label: 'Sudah kubayar' };
  if (isWaitingForMe(tx)) return { mode: 'CONFIRM', label: 'Uang sudah masuk', canReject: true };
  return null;
}

/** Catatan yang terhubung ke orang lain atau sedang dilunasi tidak bisa diubah isinya. */
export const canEdit = (tx: Transaction, userId: string) =>
  tx.userId === userId && !tx.linkedTransactionId && tx.debtStatus !== 'SETTLED' && tx.debtStatus !== 'PENDING_CONFIRMATION';

export function describeDebt(tx: Transaction): string {
  const name = counterpartyName(tx) ?? 'Seseorang';
  if (isWaitingForMe(tx)) return `${name} bilang sudah bayar`;
  if (tx.debtStatus === 'PENDING_CONFIRMATION') return `Menunggu ${name} mengecek`;
  return tx.type === 'RECEIVABLE' ? `${name} belum bayar` : `Kamu perlu bayar ${name}`;
}
