import { groupDigits, parseAmount, rupiah, today, toYmd } from './format';
import type {
  ActiveCouple,
  Category,
  SplitMode,
  Transaction,
  TransactionPayload,
  TransactionType,
  VoiceDraft,
  Wallet,
} from './types';

/** Pilihan pembagian di formulir: catat biasa, bayar masing-masing, atau talangi dulu. */
export type CoupleMode = 'NONE' | 'EACH_PAYS' | 'TALANGI';
export type SplitStyle = 'EQUAL' | 'CUSTOM';
export type Shares = { payerShareAmount: number; partnerShareAmount: number };

export type TransactionForm = {
  type: TransactionType;
  amountInput: string;
  description: string;
  date: string;
  walletId: string;
  targetWalletId: string;
  categoryId: string;
  counterpartyName: string;
  withPartnerDebt: boolean;
  coupleMode: CoupleMode;
  splitStyle: SplitStyle;
  payerShareInput: string;
  partnerShareInput: string;
  partnerWalletId: string;
  receiptKey: string | null;
};

/** Bagi dua; sisa ganjil Rp 1 ditanggung pembayar. */
export function halfSplit(amount: number): Shares {
  if (amount <= 0) return { payerShareAmount: 0, partnerShareAmount: 0 };
  const partnerShareAmount = Math.floor(amount / 2);
  return { payerShareAmount: amount - partnerShareAmount, partnerShareAmount };
}

export const hasSplit = (tx: Pick<Transaction, 'splitMode'>) =>
  tx.splitMode === 'EQUAL' || tx.splitMode === 'CUSTOM';

export function coupleModeOf(mode: SplitMode | null): CoupleMode {
  if (mode === 'EACH_PAYS') return 'EACH_PAYS';
  return mode === 'EQUAL' || mode === 'CUSTOM' ? 'TALANGI' : 'NONE';
}

export function previewSplit(form: TransactionForm): { shares: Shares | null; error: string | null } {
  const amount = parseAmount(form.amountInput);
  if (form.coupleMode === 'NONE' || amount <= 0) return { shares: null, error: null };
  if (form.coupleMode === 'TALANGI' && form.splitStyle === 'EQUAL') {
    return { shares: halfSplit(amount), error: null };
  }
  const isEmpty = !form.payerShareInput.trim() && !form.partnerShareInput.trim();
  if (form.coupleMode === 'EACH_PAYS' && isEmpty) return { shares: halfSplit(amount), error: null };

  const payerShareAmount = parseAmount(form.payerShareInput);
  const partnerShareAmount = parseAmount(form.partnerShareInput);
  const total = payerShareAmount + partnerShareAmount;
  if (total === amount) return { shares: { payerShareAmount, partnerShareAmount }, error: null };
  return {
    shares: null,
    error: `Total porsi (${rupiah(total)}) harus sama dengan nominal transaksi (${rupiah(amount)}).`,
  };
}

export type FormContext = { couple: ActiveCouple | null; wallets: Wallet[]; editing?: Transaction | null };

/** Pembagian baru hanya untuk pengeluaran baru, sama seperti di web. */
export const canSplit = (form: TransactionForm, { couple, editing }: FormContext) =>
  form.type === 'EXPENSE' && !!couple?.partnerId && !editing;

/** Transaksi patungan yang sedang diubah: cara pembagiannya tetap, porsinya boleh disesuaikan. */
export const editsSplit = (editing?: Transaction | null) => !!editing && coupleModeOf(editing.splitMode) !== 'NONE';

const isObligation = (type: TransactionType) => type === 'DEBT' || type === 'RECEIVABLE';

export function validateForm(form: TransactionForm, ctx: FormContext): string | null {
  if (parseAmount(form.amountInput) <= 0) return 'Masukkan nominal lebih dari Rp 0.';
  if (!form.description.trim()) return 'Deskripsi transaksi wajib diisi.';
  if (form.type !== 'DEBT' && !form.walletId) return 'Pilih dompet terlebih dahulu.';
  if (form.type === 'TRANSFER' && (!form.targetWalletId || form.targetWalletId === form.walletId)) {
    return 'Dompet asal dan dompet tujuan harus berbeda.';
  }
  if (isObligation(form.type) && !form.withPartnerDebt && !form.counterpartyName.trim()) {
    return 'Nama kontak atau pihak wajib diisi untuk hutang dan piutang.';
  }
  return canSplit(form, ctx) || editsSplit(ctx.editing) ? previewSplit(form).error : null;
}

/** Isi PATCH untuk transaksi yang sudah dibagi. Mode pembagian tidak dikirim supaya server mempertahankannya. */
export function buildSplitPatch(form: TransactionForm): Partial<TransactionPayload> {
  return {
    amount: parseAmount(form.amountInput),
    description: form.description.trim(),
    date: form.date,
    walletId: form.walletId,
    categoryId: form.categoryId || null,
    receiptKey: form.receiptKey,
    ...previewSplit(form).shares,
  };
}

export function buildPayload(form: TransactionForm, ctx: FormContext): TransactionPayload {
  const { couple, wallets } = ctx;
  const { type } = form;
  const splitting = canSplit(form, ctx) && form.coupleMode !== 'NONE';
  const eachPays = splitting && form.coupleMode === 'EACH_PAYS';
  const partnerObligation = isObligation(type) && form.withPartnerDebt && !!couple?.partnerId;
  const shares = splitting ? previewSplit(form).shares : null;
  const wallet = wallets.find((w) => w.id === form.walletId);

  let splitMode: SplitMode = 'NONE';
  if (eachPays) splitMode = 'EACH_PAYS';
  else if (splitting) splitMode = form.splitStyle;

  let counterpartyName: string | null = null;
  if (partnerObligation) counterpartyName = couple?.partnerName ?? null;
  else if (isObligation(type)) counterpartyName = form.counterpartyName.trim();

  return {
    type,
    amount: parseAmount(form.amountInput),
    description: form.description.trim(),
    date: form.date,
    walletId: type === 'DEBT' ? null : form.walletId,
    targetWalletId: type === 'TRANSFER' ? form.targetWalletId : null,
    categoryId: ((type === 'EXPENSE' || type === 'INCOME') && form.categoryId) || null,
    receiptKey: form.receiptKey,
    isCoupleShared: !!(splitting || partnerObligation || wallet?.coupleSpaceId || wallet?.isSharedWithPartner),
    coupleSpaceId: splitting || partnerObligation ? (couple?.id ?? null) : (wallet?.coupleSpaceId ?? null),
    splitMode,
    payerShareAmount: shares?.payerShareAmount ?? null,
    partnerShareAmount: shares?.partnerShareAmount ?? null,
    partnerWalletId: (eachPays && (form.partnerWalletId || couple?.partnerWallets[0]?.id)) || null,
    counterpartyName,
    counterpartyUserId: partnerObligation ? (couple?.partnerId ?? null) : null,
  };
}

/** Tindakan pelunasan yang boleh dilakukan pengguna ini pada sebuah transaksi. */
export function settleActionFor(tx: Transaction, userId: string, activeSpaceId: string | null) {
  if (!isObligation(tx.type) || tx.debtStatus === 'SETTLED' || tx.userId !== userId) return null;
  const withPartner = !!tx.counterpartyUserId && !!activeSpaceId && tx.coupleSpaceId === activeSpaceId;
  if (!withPartner) return { mode: 'SETTLE_EXTERNAL', label: 'Tandai Lunas' } as const;
  if (tx.type === 'DEBT' && tx.debtStatus === 'UNPAID') {
    return { mode: 'MARK_PAID', label: 'Tandai Sudah Bayar' } as const;
  }
  if (tx.type === 'RECEIVABLE' && tx.debtStatus === 'PENDING_CONFIRMATION') {
    return { mode: 'CONFIRM', label: 'Konfirmasi Terima' } as const;
  }
  return null;
}

type FormDefaults = { type?: TransactionType; coupleMode?: CoupleMode };

export function newForm(wallets: Wallet[], categories: Category[], couple: ActiveCouple | null, defaults: FormDefaults = {}): TransactionForm {
  const type = defaults.type ?? 'EXPENSE';
  const walletId = wallets[0]?.id ?? '';
  return {
    type,
    amountInput: '',
    description: '',
    date: today(),
    walletId,
    targetWalletId: wallets[1]?.id ?? '',
    categoryId: firstCategory(categories, type),
    counterpartyName: '',
    withPartnerDebt: false,
    coupleMode: couple?.partnerId ? (defaults.coupleMode ?? 'NONE') : 'NONE',
    splitStyle: 'EQUAL',
    payerShareInput: '',
    partnerShareInput: '',
    partnerWalletId: couple?.partnerWallets[0]?.id ?? '',
    receiptKey: null,
  };
}

const inputOf = (amount: number | null | undefined) => (amount ? groupDigits(String(amount)) : '');

export function formFromTransaction(tx: Transaction): TransactionForm {
  return {
    type: tx.type,
    amountInput: inputOf(tx.amount),
    description: tx.description,
    date: toYmd(tx.date),
    walletId: tx.walletId ?? '',
    targetWalletId: tx.targetWalletId ?? '',
    categoryId: tx.categoryId ?? '',
    counterpartyName: tx.counterpartyName ?? '',
    withPartnerDebt: !!tx.counterpartyUserId,
    coupleMode: coupleModeOf(tx.splitMode),
    splitStyle: tx.splitMode === 'CUSTOM' ? 'CUSTOM' : 'EQUAL',
    payerShareInput: inputOf(tx.payerShareAmount),
    partnerShareInput: inputOf(tx.partnerShareAmount),
    partnerWalletId: tx.partnerWalletId ?? '',
    receiptKey: tx.receiptKey ?? null,
  };
}

/** Draf dari Catat Suara memakai formulir yang sama dengan pencatatan manual. */
export function formFromDraft(draft: VoiceDraft, wallets: Wallet[], couple: ActiveCouple | null): TransactionForm {
  const splittable = draft.type === 'EXPENSE' && !!couple?.partnerId;
  const mode = splittable ? draft.splitMode : 'NONE';
  const walletId = draft.walletId ?? wallets[0]?.id ?? '';
  return {
    type: draft.type,
    amountInput: inputOf(draft.amount),
    description: draft.description.trim() || 'Catatan Suara',
    date: draft.date ? toYmd(draft.date) : today(),
    walletId,
    targetWalletId: draft.targetWalletId ?? '',
    categoryId: draft.categoryId ?? '',
    counterpartyName: draft.counterpartyName ?? '',
    withPartnerDebt: false,
    coupleMode: coupleModeOf(mode),
    splitStyle: mode === 'CUSTOM' ? 'CUSTOM' : 'EQUAL',
    payerShareInput: inputOf(draft.payerShareAmount),
    partnerShareInput: inputOf(draft.partnerShareAmount),
    partnerWalletId: draft.partnerWalletId ?? couple?.partnerWallets[0]?.id ?? '',
    receiptKey: null,
  };
}

export const categoriesFor = (categories: Category[], type: TransactionType) =>
  categories.filter((c) => c.kind === (type === 'INCOME' ? 'INCOME' : 'EXPENSE'));

const firstCategory = (categories: Category[], type: TransactionType) =>
  type === 'EXPENSE' || type === 'INCOME' ? (categoriesFor(categories, type)[0]?.id ?? '') : '';

export function changeType(form: TransactionForm, type: TransactionType, categories: Category[]): TransactionForm {
  const fits = categoriesFor(categories, type).some((c) => c.id === form.categoryId);
  return { ...form, type, categoryId: fits ? form.categoryId : firstCategory(categories, type) };
}

const withHalf = (form: TransactionForm): TransactionForm => {
  const half = halfSplit(parseAmount(form.amountInput));
  return { ...form, payerShareInput: inputOf(half.payerShareAmount), partnerShareInput: inputOf(half.partnerShareAmount) };
};
export const resetShares = withHalf;

const usesShareInputs = (form: TransactionForm) =>
  form.coupleMode === 'EACH_PAYS' || (form.coupleMode === 'TALANGI' && form.splitStyle === 'CUSTOM');

/** Porsi yang masih 50/50 ikut dibagi ulang; porsi yang sudah diubah tidak disentuh. */
export function changeAmount(form: TransactionForm, amountInput: string): TransactionForm {
  const next = { ...form, amountInput };
  if (!usesShareInputs(form)) return next;
  const before = withHalf(form);
  const wasHalf = before.payerShareInput === form.payerShareInput && before.partnerShareInput === form.partnerShareInput;
  return wasHalf ? withHalf(next) : next;
}

export const changeCoupleMode = (form: TransactionForm, coupleMode: CoupleMode): TransactionForm =>
  withHalf({ ...form, coupleMode, splitStyle: 'EQUAL' });

export const changeSplitStyle = (form: TransactionForm, splitStyle: SplitStyle): TransactionForm => withHalf({ ...form, splitStyle });

/** Mengubah satu porsi mengisi sisanya ke porsi yang lain. */
export function changeShare(form: TransactionForm, who: 'payer' | 'partner', input: string): TransactionForm {
  const total = parseAmount(form.amountInput);
  const rest = total > 0 ? inputOf(Math.max(0, total - parseAmount(input))) || '0' : null;
  return who === 'payer'
    ? { ...form, payerShareInput: input, partnerShareInput: rest ?? form.partnerShareInput }
    : { ...form, partnerShareInput: input, payerShareInput: rest ?? form.payerShareInput };
}
