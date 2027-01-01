import { rupiah, today, toYmd } from './format';
import type { Category, CoupleInfo, SplitMode, Transaction, TransactionInput, TransactionType, Wallet } from './types';

/** Tidak dibagi, dibayar masing-masing, atau aku bayar dulu lalu pasangan mengganti. */
export type SplitChoice = 'NONE' | 'EACH_PAYS' | 'TALANGI';

export type TransactionForm = {
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId: string;
  targetWalletId: string;
  categoryId: string;
  counterpartyName: string;
  /** Teman atau pasangan yang terhubung. Kosong berarti nama bebas. */
  counterpartyUserId: string;
  split: SplitChoice;
  /** Porsi pasangan. `null` berarti bagi rata. */
  partnerShare: number | null;
  partnerWalletId: string;
  receiptKey: string | null;
};

export type FormContext = {
  wallets: Wallet[];
  categories: Category[];
  couple: CoupleInfo | null;
  editing: Transaction | null;
};

const REPAYMENT =
  /\b(?:bayar|bayarin|lunas|lunasi|lunasin|melunasi|balikin|kembalikan|ngembaliin|cicil|nyicil)\b.*\b(?:hutang|utang|pinjaman)\b|\b(?:hutang|utang|pinjaman)\b.*\b(?:lunas|dibayar|sudah\s+bayar|udah\s+bayar)\b/iu;

export const isLoan = (type: TransactionType) => type === 'DEBT' || type === 'RECEIVABLE';
const isSplit = (mode: SplitMode | null) => mode !== null && mode !== 'NONE';
const halfOf = (amount: number) => Math.floor(amount / 2);

export function newForm(defaults: Partial<TransactionForm> = {}): TransactionForm {
  return {
    type: 'EXPENSE', amount: 0, description: '', date: today(), walletId: '', targetWalletId: '', categoryId: '',
    counterpartyName: '', counterpartyUserId: '', split: 'NONE', partnerShare: null, partnerWalletId: '', receiptKey: null,
    ...defaults,
  };
}

/** Kolom yang sama-sama dimiliki catatan tersimpan dan draf hasil bacaan AI. */
type Recorded = Pick<
  Transaction,
  'type' | 'amount' | 'description' | 'date' | 'walletId' | 'targetWalletId' | 'categoryId' | 'counterpartyName' | 'splitMode' | 'partnerShareAmount'
> &
  Partial<Pick<Transaction, 'counterpartyUserId' | 'partnerWalletId' | 'receiptKey'>>;

export function toForm(record: Recorded): TransactionForm {
  const { amount, partnerShareAmount, splitMode } = record;
  return {
    type: record.type,
    amount,
    description: record.description,
    date: toYmd(record.date),
    walletId: record.walletId ?? '',
    targetWalletId: record.targetWalletId ?? '',
    categoryId: record.categoryId ?? '',
    counterpartyName: record.counterpartyName ?? '',
    counterpartyUserId: record.counterpartyUserId ?? '',
    split: !isSplit(splitMode) ? 'NONE' : splitMode === 'EACH_PAYS' ? 'EACH_PAYS' : 'TALANGI',
    partnerShare: partnerShareAmount === halfOf(amount) ? null : partnerShareAmount,
    partnerWalletId: record.partnerWalletId ?? '',
    receiptKey: record.receiptKey ?? null,
  };
}

export const categoriesFor = (type: TransactionType, categories: Category[]) => categories.filter((c) => c.kind === type);

/**
 * Mengisi dompet dan kategori yang belum dipilih atau sudah tidak ada. Saat mengubah catatan
 * lama, yang kosong dibiarkan kosong supaya tidak ada yang berganti diam-diam.
 */
export function withDefaults(form: TransactionForm, { categories, couple, editing, wallets }: FormContext, lastWalletId?: string): TransactionForm {
  const pick = (id: string, options: { id: string }[], fallback?: string) => {
    const has = (wanted?: string) => options.some((option) => option.id === wanted);
    if (has(id)) return id;
    if (editing) return '';
    return has(fallback) ? fallback! : (options[0]?.id ?? '');
  };
  const walletId = pick(form.walletId, wallets, lastWalletId);
  return {
    ...form,
    walletId,
    targetWalletId: pick(form.targetWalletId, wallets.filter((w) => w.id !== walletId)),
    categoryId: pick(form.categoryId, categoriesFor(form.type, categories)),
    partnerWalletId: pick(form.partnerWalletId, couple?.partnerWallets ?? []),
  };
}

/** Hanya pengeluaran yang bisa dibagi, dan pembagiannya tidak bisa ditambah atau dilepas setelah tersimpan. */
export const canSplit = (form: TransactionForm, { couple, editing }: Pick<FormContext, 'couple' | 'editing'>) =>
  form.type === 'EXPENSE' && !!couple?.partnerId && (!editing || isSplit(editing.splitMode));

export function shares(form: TransactionForm) {
  const partner = form.partnerShare ?? halfOf(form.amount);
  return { partner, payer: form.amount - partner };
}

/** Deskripsi yang dipakai bila catatannya dikosongkan. */
export function fallbackDescription(form: TransactionForm, categories: Category[]): string {
  if (form.type === 'TRANSFER') return 'Transfer';
  if (isLoan(form.type)) return 'Pinjam uang';
  return categories.find((c) => c.id === form.categoryId)?.name ?? (form.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran');
}

/** Mencatat pelunasan sebagai hutang baru justru menambah hutang. */
export const looksLikeRepayment = (form: TransactionForm) => form.type === 'DEBT' && REPAYMENT.test(form.description);

export function validateForm(form: TransactionForm, context: Pick<FormContext, 'couple' | 'editing'>): string | null {
  if (form.amount <= 0) return 'Isi nominalnya dulu.';
  if (form.type !== 'DEBT' && !form.walletId) return 'Pilih dompetnya dulu.';
  if (form.type === 'TRANSFER' && !form.targetWalletId) return 'Pilih dompet tujuannya dulu.';
  if (isLoan(form.type) && !form.counterpartyUserId && !form.counterpartyName.trim()) {
    return form.type === 'DEBT' ? 'Tulis kamu pinjam uang siapa.' : 'Tulis siapa yang pinjam uangmu.';
  }
  if (canSplit(form, context) && form.split !== 'NONE' && shares(form).payer < 0) {
    return `Porsi ${context.couple?.partnerName ?? 'pasangan'} melebihi ${rupiah(form.amount)}.`;
  }
  return null;
}

function coupleFields(form: TransactionForm, context: FormContext): Partial<TransactionInput> {
  const { couple, editing, wallets } = context;
  if (canSplit(form, context) && form.split !== 'NONE') {
    const { partner, payer } = shares(form);
    const eachPays = form.split === 'EACH_PAYS';
    return {
      isCoupleShared: true,
      coupleSpaceId: couple?.id,
      splitMode: eachPays ? 'EACH_PAYS' : form.partnerShare === null ? 'EQUAL' : 'CUSTOM',
      payerShareAmount: payer,
      partnerShareAmount: partner,
      partnerWalletId: eachPays ? form.partnerWalletId || null : null,
    };
  }
  // Pembagian yang sudah tersimpan dibiarkan apa adanya.
  if (editing && (isSplit(editing.splitMode) || form.walletId === editing.walletId)) return {};
  if (isLoan(form.type) && couple?.partnerId && form.counterpartyUserId === couple.partnerId) {
    return { isCoupleShared: true, coupleSpaceId: couple.id };
  }
  const wallet = wallets.find((w) => w.id === form.walletId);
  return { isCoupleShared: !!(wallet?.coupleSpaceId || wallet?.isSharedWithPartner), coupleSpaceId: wallet?.coupleSpaceId ?? null };
}

export function buildPayload(form: TransactionForm, context: FormContext): TransactionInput {
  return {
    type: form.type,
    amount: form.amount,
    description: form.description.trim() || fallbackDescription(form, context.categories),
    date: form.date,
    walletId: form.type === 'DEBT' ? null : form.walletId,
    targetWalletId: form.type === 'TRANSFER' ? form.targetWalletId : null,
    categoryId: form.type === 'EXPENSE' || form.type === 'INCOME' ? form.categoryId || null : null,
    receiptKey: form.receiptKey,
    ...coupleFields(form, context),
    ...(isLoan(form.type) && {
      counterpartyName: form.counterpartyName.trim() || null,
      counterpartyUserId: form.counterpartyUserId || null,
    }),
  };
}

/** Pilihan seperti jenis atau dompet mudah diulang, jadi pada catatan baru hanya isian yang diketik yang dihitung. */
export function hasUnsavedInput(form: TransactionForm, initial: TransactionForm, isNew: boolean): boolean {
  const keys = isNew ? (['amount', 'counterpartyName', 'description', 'receiptKey'] as const) : (Object.keys(form) as (keyof TransactionForm)[]);
  return keys.some((key) => form[key] !== initial[key]);
}
