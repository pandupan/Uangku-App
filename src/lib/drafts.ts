import { buildPayload, toForm, validateForm, withDefaults, type FormContext, type TransactionForm } from './transaction-form';
import type { AiNote, AiResult, Category, CategoryDraft, NoteCandidate, SettlementDraft, Wallet, WalletDraft } from './types';

/** Catatan hasil bacaan AI, dalam bentuk isian yang sama dengan formulir catat. */
export type NoteDraft = {
  tempId: string;
  form: TransactionForm;
  /** Teman yang namanya mirip, bila belum pasti yang mana. */
  candidates: NoteCandidate[];
};

/** Semua yang menunggu dicek pengguna sebelum disimpan. */
export type Drafts = { wallets: WalletDraft[]; categories: CategoryDraft[]; settlements: SettlementDraft[]; notes: NoteDraft[] };

/** Dompet dan kategori yang baru akan dibuat memakai id sementaranya. */
function toNote(note: AiNote): NoteDraft {
  const { friendCandidates = [] } = note;
  return {
    tempId: note.tempId,
    candidates: friendCandidates.length > 1 && !note.counterpartyUserId ? friendCandidates : [],
    form: toForm({
      ...note,
      walletId: note.newWalletTempId ?? note.walletId,
      targetWalletId: note.newTargetWalletTempId ?? note.targetWalletId,
      categoryId: note.newCategoryTempId ?? note.categoryId,
    }),
  };
}

export const toDrafts = (result: AiResult): Drafts => ({
  wallets: result.walletDrafts ?? [],
  categories: result.categoryDrafts ?? [],
  settlements: result.settlementDrafts ?? [],
  notes: result.drafts.map(toNote),
});

export const isPayable = ({ action, transactionId }: SettlementDraft) =>
  transactionId !== null && action !== 'WAIT_DEBTOR' && action !== 'UNMATCHED';

export const countDrafts = ({ wallets, categories, settlements, notes }: Drafts) =>
  wallets.length + categories.length + settlements.filter(isPayable).length + notes.length;

/** Pilihan di formulir catat, termasuk dompet dan kategori yang baru akan dibuat. */
export function draftContext(drafts: Drafts, context: FormContext): FormContext {
  return {
    ...context,
    editing: null,
    wallets: [
      ...context.wallets,
      ...drafts.wallets.map(({ tempId, ...wallet }): Wallet => ({ ...wallet, id: tempId, userId: '', isArchived: false, isSharedWithPartner: false, coupleSpaceId: null })),
    ],
    categories: [...context.categories, ...drafts.categories.map(({ tempId, ...category }): Category => ({ ...category, id: tempId, isDefault: false }))],
  };
}

export function draftProblem({ notes }: Drafts, context: FormContext): string | null {
  for (const { form } of notes) {
    const problem = validateForm(withDefaults(form, context), context);
    if (problem) return `${form.description || 'Catatan'}: ${problem}`;
  }
  return null;
}

/** Sisa draf setelah gagal di tengah, supaya yang sudah tersimpan tidak disimpan dua kali. */
export function withoutSaved(drafts: Drafts, saved: ReadonlyMap<string, string>): Drafts {
  const waiting = ({ tempId }: { tempId: string }) => !saved.has(tempId);
  const realId = (id: string) => saved.get(id) ?? id;
  return {
    wallets: drafts.wallets.filter(waiting),
    categories: drafts.categories.filter(waiting),
    settlements: drafts.settlements.filter(waiting),
    notes: drafts.notes.map((note) => ({
      ...note,
      form: { ...note.form, walletId: realId(note.form.walletId), targetWalletId: realId(note.form.targetWalletId), categoryId: realId(note.form.categoryId) },
    })),
  };
}

type Post = <T>(path: string, body: unknown) => Promise<T>;

/**
 * Menyimpan semuanya: dompet dan kategori baru dulu, lalu pelunasan, lalu catatan.
 * `saved` diisi id asli setiap yang berhasil.
 */
export async function saveDrafts(drafts: Drafts, context: FormContext, saved: Map<string, string>, post: Post): Promise<void> {
  const created = await Promise.allSettled([
    ...drafts.wallets.map(async ({ tempId, name, type, icon, color, balance }) => {
      const { wallet } = await post<{ wallet: Wallet }>('/api/wallets', { name, type, icon, color, balance });
      saved.set(tempId, wallet.id);
    }),
    ...drafts.categories.map(async ({ tempId, name, kind, icon, color }) => {
      const { category } = await post<{ category: Category }>('/api/categories', { name, kind, icon, color });
      saved.set(tempId, category.id);
    }),
  ]);
  const failure = created.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;

  const realId = (id?: string | null) => (id ? (saved.get(id) ?? id) : null);
  // Satu per satu supaya saldo dompet yang sama tidak bentrok.
  for (const { action, tempId, transactionId, walletId } of drafts.settlements.filter(isPayable)) {
    await post(`/api/transactions/${transactionId}/settle`, { action, walletId: realId(walletId ?? context.wallets[0]?.id) });
    saved.set(tempId, tempId);
  }

  const items = drafts.notes.map(({ form }) => {
    const payload = buildPayload(withDefaults(form, context), context);
    return { ...payload, walletId: realId(payload.walletId), targetWalletId: realId(payload.targetWalletId), categoryId: realId(payload.categoryId) };
  });
  if (items.length > 0) await post('/api/transactions', { items });
}
