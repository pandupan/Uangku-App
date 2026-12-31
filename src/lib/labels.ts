import { rupiah } from './format';
import type { DebtStatus, Transaction, TransactionType } from './types';

export const TYPES: Record<TransactionType, { label: string; sign: string }> = {
  EXPENSE: { label: 'Pengeluaran', sign: '-' },
  INCOME: { label: 'Pemasukan', sign: '+' },
  TRANSFER: { label: 'Transfer', sign: '' },
  DEBT: { label: 'Hutang', sign: '' },
  RECEIVABLE: { label: 'Piutang', sign: '' },
};

export const DEBT_STATUS: Record<DebtStatus, string> = {
  UNPAID: 'Belum lunas',
  PENDING_CONFIRMATION: 'Menunggu konfirmasi',
  SETTLED: 'Lunas',
};

export const signedAmount = (tx: Pick<Transaction, 'type' | 'amount'>) => TYPES[tx.type].sign + rupiah(tx.amount);

/** Nama ikon untuk `DomainIcon`: transfer dan hutang punya ikon sendiri, sisanya mengikuti kategori. */
export function iconName(type: TransactionType, category?: { icon: string } | null): string | undefined {
  if (type === 'TRANSFER') return 'transfer';
  return type === 'DEBT' || type === 'RECEIVABLE' ? 'loan' : category?.icon;
}
