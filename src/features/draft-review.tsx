import { Pencil, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ChipGroup, IconButton } from '@/components/button';
import { Notice } from '@/components/feedback';
import { WalletField } from '@/components/fields';
import { DomainIcon, WalletIcon } from '@/components/icons';
import { Panel } from '@/components/panel';
import { FormScreen, goHome } from '@/components/screen';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { countDrafts, draftContext, draftProblem, isPayable, saveDrafts, withoutSaved, type Drafts, type NoteDraft } from '@/lib/drafts';
import { dayLabel, rupiah, today } from '@/lib/format';
import { iconName, signedAmount, TYPES } from '@/lib/labels';
import { announceSaved } from '@/lib/nav';
import { errorText, useApp, useSave } from '@/lib/queries';
import { canSplit, fallbackDescription, isLoan, shares, withDefaults, type FormContext } from '@/lib/transaction-form';
import type { SettlementDraft } from '@/lib/types';
import { colors } from '@/theme';
import { CategoryFormScreen } from './category-form';
import { TransactionFormScreen } from './transaction-form';
import { WalletFormScreen } from './wallet-form';

type Props = {
  drafts: Drafts;
  onChange: (drafts: Drafts) => void;
  /** Yang tampil di atas daftar, misalnya kalimat atau foto aslinya. */
  children: ReactNode;
  /** Tombol untuk mengulang. */
  again: (disabled: boolean) => ReactNode;
};

/** Daftar "Sudah benar?" untuk hasil ucapan dan foto struk. Setiap baris bisa diubah atau dibuang sebelum disimpan. */
export function DraftReview({ drafts, onChange, children, again }: Props) {
  const { wallets, categories, couple } = useApp();
  const context = draftContext(drafts, { wallets, categories, couple, editing: null });
  const [editingId, setEditingId] = useState<string | null>(null);
  const save = useSave(
    async () => {
      const problem = draftProblem(drafts, context);
      if (problem) throw new Error(problem);
      const saved = new Map<string, string>();
      try {
        await saveDrafts(drafts, context, saved, api.post);
      } catch (error) {
        onChange(withoutSaved(drafts, saved));
        throw error;
      }
    },
    () => {
      goHome();
      announceSaved(drafts.notes.map(({ form }) => withDefaults(form, context).date));
    },
  );

  /** Mengganti satu draf, atau membuangnya bila `changes` kosong. */
  const update = <K extends keyof Drafts>(kind: K, id: string, changes?: Partial<Drafts[K][number]>) => {
    const items: Drafts[K][number][] = drafts[kind];
    save.reset();
    onChange({ ...drafts, [kind]: changes ? items.map((item) => (item.tempId === id ? { ...item, ...changes } : item)) : items.filter((item) => item.tempId !== id) });
    setEditingId(null);
  };
  const actions = (kind: keyof Drafts, id: string) => ({ onEdit: () => setEditingId(id), onRemove: () => update(kind, id) });
  const close = () => setEditingId(null);

  const note = drafts.notes.find((item) => item.tempId === editingId);
  if (note) {
    return <TransactionFormScreen mode="draft" initial={withDefaults(note.form, context)} context={context} onClose={close} onSave={(form) => update('notes', note.tempId, { form, candidates: [] })} />;
  }
  const isWallet = drafts.wallets.some((item) => item.tempId === editingId);
  if (editingId && isWallet) {
    return (
      <WalletFormScreen
        wallet={context.wallets.find((item) => item.id === editingId)}
        onClose={close}
        onDraftSave={({ type, ...values }) => update('wallets', editingId, { ...values, ...(type !== 'SHARED' && { type }) })}
      />
    );
  }
  if (editingId) {
    return <CategoryFormScreen category={context.categories.find((item) => item.id === editingId)} onClose={close} onDraftSave={(values) => update('categories', editingId, values)} />;
  }

  const count = countDrafts(drafts);
  return (
    <FormScreen
      testID="draft-review"
      title="Sudah benar?"
      onClose={goHome}
      dirty={count > 0}
      locked={save.isPending}
      footer={
        <>
          <Notice text={errorText(save.error)} testID="draft-error" />
          {count > 0 ? <Button tone="primary" testID="draft-save-btn" label={`Simpan ${count} catatan`} loading={save.isPending} onPress={() => save.mutate()} /> : null}
          {again(save.isPending)}
        </>
      }
    >
      {children}
      {drafts.wallets.map((wallet) => (
        <DraftRow key={wallet.tempId} title={wallet.name} details="Dompet baru" amount={rupiah(wallet.balance)} icon={<WalletIcon icon={wallet.icon} type={wallet.type} />} {...actions('wallets', wallet.tempId)} />
      ))}
      {drafts.categories.map((category) => (
        <DraftRow
          key={category.tempId}
          title={category.name}
          details={`Kategori ${category.kind === 'INCOME' ? 'pemasukan' : 'pengeluaran'} baru`}
          icon={<DomainIcon name={category.icon} color={category.color} size={24} />}
          {...actions('categories', category.tempId)}
        />
      ))}
      {drafts.settlements.map((settlement) => (
        <SettlementRow key={settlement.tempId} settlement={settlement} context={context} onChange={(walletId) => update('settlements', settlement.tempId, { walletId })} onRemove={() => update('settlements', settlement.tempId)} />
      ))}
      {drafts.notes.map((item) => (
        <NoteRow key={item.tempId} note={item} context={context} onChange={(form) => update('notes', item.tempId, { form })} {...actions('notes', item.tempId)} />
      ))}
    </FormScreen>
  );
}

type RowProps = { title: string; details: string; amount?: string; icon: ReactNode; children?: ReactNode; onEdit?: () => void; onRemove: () => void };

function DraftRow({ title, details, amount, icon, children, onEdit, onRemove }: RowProps) {
  return (
    <Panel testID="draft-row" color={colors.raised} style={{ padding: 14, gap: 12 }}>
      <View style={styles.row}>
        <View style={styles.icon}>{icon}</View>
        <View style={{ flex: 1 }}>
          <T weight="bold">{title}</T>
          <T size={14} color={colors.soft}>{details}</T>
          {amount ? <T weight="extrabold" money>{amount}</T> : null}
        </View>
        {onEdit ? <IconButton testID="draft-edit-btn" icon={Pencil} label={`Ubah ${title}`} background={colors.card} onPress={onEdit} /> : null}
        <IconButton testID="draft-remove-btn" icon={Trash2} label={`Buang ${title}`} background={colors.card} onPress={onRemove} />
      </View>
      {children}
    </Panel>
  );
}

type NoteRowProps = { note: NoteDraft; context: FormContext; onChange: (form: NoteDraft['form']) => void; onEdit: () => void; onRemove: () => void };

function NoteRow({ note, context, onChange, ...actions }: NoteRowProps) {
  const form = withDefaults(note.form, context);
  const category = context.categories.find(({ id }) => id === form.categoryId);
  const walletName = (id: string) => context.wallets.find((wallet) => wallet.id === id)?.name;
  const details = [
    form.type === 'EXPENSE' || form.type === 'INCOME' ? category?.name : TYPES[form.type].label,
    isLoan(form.type) && form.counterpartyName,
    form.type !== 'DEBT' && walletName(form.walletId),
    form.type === 'TRANSFER' && `ke ${walletName(form.targetWalletId) ?? 'dompet lain'}`,
    form.date !== today() && dayLabel(form.date),
  ];
  return (
    <DraftRow
      title={form.description || fallbackDescription(form, context.categories)}
      details={details.filter(Boolean).join(', ')}
      amount={signedAmount(form)}
      icon={<DomainIcon name={iconName(form.type, category)} color={category?.color ?? colors.yellow} size={24} />}
      {...actions}
    >
      {canSplit(form, context) && form.split !== 'NONE' ? (
        <T size={14} weight="semibold" color={colors.lavenderSoft} money>
          {form.split === 'EACH_PAYS' ? 'Bayar masing-masing' : 'Kamu bayar dulu'}, porsi {context.couple?.partnerName ?? 'pasangan'} {rupiah(shares(form).partner)}
        </T>
      ) : null}
      {note.candidates.length > 0 ? (
        <View style={{ gap: 8 }} testID="draft-candidates">
          <T weight="bold">Yang mana orangnya?</T>
          <ChipGroup
            value={form.counterpartyUserId}
            onChange={(id) => onChange({ ...note.form, counterpartyUserId: id, counterpartyName: note.candidates.find((person) => person.id === id)?.name ?? note.form.counterpartyName })}
            options={[...note.candidates.map(({ id, name, friendCode }) => ({ value: id, label: friendCode ? `${name} (${friendCode})` : name })), { value: '', label: 'Orang lain' }]}
          />
        </View>
      ) : null}
    </DraftRow>
  );
}

function SettlementRow({ settlement, context, onChange, onRemove }: { settlement: SettlementDraft; context: FormContext; onChange: (walletId: string) => void; onRemove: () => void }) {
  const { amount, counterpartyName, direction, matchedDescription, reasoning, walletId } = settlement;
  const incoming = direction === 'RECEIVE_REPAYMENT';
  const person = counterpartyName ?? 'seseorang';
  return (
    <DraftRow
      title={incoming ? `${person} bayar hutang` : `Bayar hutang ke ${person}`}
      details={matchedDescription ?? 'Belum ketemu catatannya'}
      amount={amount > 0 ? rupiah(amount) : undefined}
      icon={<DomainIcon name="loan" color={colors.mint} size={24} />}
      onRemove={onRemove}
    >
      {isPayable(settlement) ? (
        <WalletField testID="draft-settlement-wallet" label={incoming ? 'Masuk ke dompet' : 'Dari dompet'} value={walletId ?? context.wallets[0]?.id ?? ''} wallets={context.wallets} spending={incoming ? 0 : amount} onChange={onChange} />
      ) : (
        <T size={14} weight="semibold" color={colors.yellow}>{reasoning}</T>
      )}
    </DraftRow>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
});
