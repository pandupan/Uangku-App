import { Camera, ChevronDown, LayoutGrid, Mic } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { Button, ButtonRow, Chip, ChipGroup } from '@/components/button';
import { Notice } from '@/components/feedback';
import { AmountInput, AmountPad, Choice, DateField, Field, Input, Toggle, WalletField } from '@/components/fields';
import { DomainIcon } from '@/components/icons';
import { PhotoField } from '@/components/photo-field';
import { FormScreen } from '@/components/screen';
import { T } from '@/components/text';
import { dayLabel, rupiah, shiftDay, today } from '@/lib/format';
import { TYPES } from '@/lib/labels';
import { open } from '@/lib/nav';
import { useFriends } from '@/lib/queries';
import { usePrefs } from '@/lib/store';
import {
  canSplit, categoriesFor, fallbackDescription, hasUnsavedInput, isLoan, looksLikeRepayment, shares, validateForm, withDefaults, type FormContext, type TransactionForm,
} from '@/lib/transaction-form';
import type { Category, CoupleInfo, TransactionType } from '@/lib/types';
import { colors } from '@/theme';

type Props = {
  initial: TransactionForm;
  context: FormContext;
  /** `draft` adalah hasil bacaan AI: isiannya dikembalikan, belum disimpan ke server. */
  mode: 'new' | 'edit' | 'draft';
  onSave: (form: TransactionForm) => void;
  onClose?: () => void;
  saving?: boolean;
  error?: string | null;
};

/** Formulir untuk semua jenis catatan. Nominal dulu, sisanya sudah terisi pilihan yang paling mungkin. */
export function TransactionFormScreen({ initial, context, mode, onSave, onClose, saving, error }: Props) {
  const { lastWallet } = usePrefs();
  const [draft, setDraft] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [padOpen, setPadOpen] = useState(mode === 'new');
  const [extraOpen, setExtraOpen] = useState(mode !== 'new');
  const form = withDefaults(draft, context, lastWallet[draft.type]);
  const fields = {
    form,
    editing: mode === 'edit',
    onChange: (changes: Partial<TransactionForm>) => {
      setDraft((current) => ({ ...current, ...changes }));
      setProblem(null);
    },
  };

  // Papan angka dan papan ketik bergantian, supaya tidak menutupi separuh layar.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => setPadOpen(false));
    return () => subscription.remove();
  }, []);

  const submit = () => {
    const found = validateForm(form, context);
    setProblem(found);
    if (!found) onSave(form);
  };
  const categories = categoriesFor(form.type, context.categories);
  return (
    <FormScreen
      testID="transaction-form"
      title={mode === 'new' ? 'Catat' : `Ubah ${TYPES[initial.type].label.toLowerCase()}`}
      dirty={hasUnsavedInput(draft, initial, mode === 'new')}
      locked={saving}
      onClose={onClose}
      footer={
        <>
          <Notice text={problem ?? error} testID="tx-form-error" />
          {padOpen ? <AmountPad value={form.amount} onChange={(amount) => fields.onChange({ amount })} /> : null}
          <Button tone="primary" testID="tx-submit-btn" label="Simpan" loading={saving} disabled={uploading} onPress={submit} />
        </>
      }
    >
      {mode === 'edit' ? null : <TypeField {...fields} />}
      <Pressable
        testID="tx-amount"
        accessibilityRole="button"
        accessibilityLabel={`Nominal ${rupiah(form.amount)}. ${padOpen ? '' : 'Tekan untuk mengubah'}`}
        onPress={() => {
          Keyboard.dismiss();
          setPadOpen(true);
        }}
        style={[styles.amount, padOpen && { borderColor: colors.yellow }]}
      >
        <T weight="display" size={36} fit money center color={form.amount ? colors.cream : colors.muted}>{rupiah(form.amount)}</T>
      </Pressable>
      {mode === 'new' ? <Shortcuts /> : null}
      {categories.length > 0 ? <CategoryGrid categories={categories} value={form.categoryId} onChange={(categoryId) => fields.onChange({ categoryId })} /> : null}
      {isLoan(form.type) ? <PersonFields {...fields} couple={context.couple} /> : null}
      <WalletFields {...fields} wallets={context.wallets} />
      {context.couple && canSplit(form, context) ? <SplitFields {...fields} couple={context.couple} /> : null}

      <Pressable testID="tx-more-btn" accessibilityRole="button" accessibilityState={{ expanded: extraOpen }} onPress={() => setExtraOpen(!extraOpen)} style={styles.more}>
        <T weight="bold" style={{ flex: 1 }}>Catatan, tanggal, foto</T>
        <T size={14} weight="semibold" color={colors.muted}>{dayLabel(form.date)}</T>
        <ChevronDown size={20} color={colors.cream} style={extraOpen ? { transform: [{ rotate: '180deg' }] } : undefined} />
      </Pressable>
      {extraOpen ? (
        <>
          <Field label="Catatan">
            <Input testID="tx-description-input" maxLength={240} value={form.description} onChangeText={(description) => fields.onChange({ description })} placeholder={fallbackDescription(form, categories)} />
          </Field>
          <DateFields {...fields} />
          <PhotoField testID="tx-receipt" label="Lampirkan foto" folder="receipt" value={form.receiptKey} onChange={(receiptKey) => fields.onChange({ receiptKey })} onBusy={setUploading} />
        </>
      ) : null}
      {looksLikeRepayment(form) ? (
        <Notice testID="tx-debt-repayment-warning" text="Ini akan menambah hutang baru. Untuk membayar hutang lama, buka catatannya di Transaksi lalu tekan Sudah kubayar." />
      ) : null}
    </FormScreen>
  );
}

type FieldsProps = { form: TransactionForm; editing: boolean; onChange: (changes: Partial<TransactionForm>) => void };

const OTHER_TYPES: Partial<Record<TransactionType, string>> = {
  TRANSFER: 'Pindah uang antar dompetmu.',
  RECEIVABLE: 'Orang lain pinjam uangmu. Saldo berkurang sekarang, lalu kembali saat dibayar.',
  DEBT: 'Kamu pinjam uang orang lain. Saldo baru berkurang saat kamu membayarnya.',
};

/** Keluar dan Masuk paling sering, jadi tiga jenis lain disimpan di balik "Lainnya". */
function TypeField({ form: { type }, onChange }: FieldsProps) {
  const hint = OTHER_TYPES[type];
  const pick = (next: TransactionType) => onChange({ type: next });
  return (
    <View style={{ gap: 8 }}>
      <ChipGroup
        fill
        value={type}
        onChange={pick}
        options={[
          { value: 'EXPENSE', label: 'Keluar', testID: 'tx-type-EXPENSE' },
          { value: 'INCOME', label: 'Masuk', testID: 'tx-type-INCOME' },
          { value: hint ? type : 'TRANSFER', label: 'Lainnya', testID: 'tx-type-other' },
        ]}
      />
      {hint ? (
        <>
          <ChipGroup fill value={type} onChange={pick} options={(['TRANSFER', 'RECEIVABLE', 'DEBT'] as const).map((value) => ({ value, label: TYPES[value].label, testID: `tx-type-${value}` }))} />
          <T size={14} color={colors.soft}>{hint}</T>
        </>
      ) : null}
    </View>
  );
}

/** Dua cara mencatat tanpa mengisi formulir. */
const Shortcuts = () => (
  <View style={styles.shortcuts}>
    <Chip testID="open-voice-btn" label="Ucapkan saja" icon={<Mic size={18} color={colors.coral} />} onPress={() => open('/voice')} />
    <Chip testID="open-receipt-btn" label="Foto struk" icon={<Camera size={18} color={colors.mint} />} onPress={() => open('/receipt')} />
  </View>
);

const COLUMNS = 4;
const COLLAPSED = COLUMNS * 2;

/** Kategori sebagai kotak ikon. Yang berlebih disimpan di balik tombol "Semua". */
function CategoryGrid({ categories, value, onChange }: { categories: Category[]; value: string; onChange: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const collapsed = !expanded && categories.length > COLLAPSED;
  const shown = collapsed ? categories.filter((category, index) => index < COLLAPSED - 1 || category.id === value) : categories;
  const box = (id: string, label: string, icon: ReactNode, onPress: () => void, selected = false) => (
    <View key={id} style={styles.categoryCell}>
      <Pressable
        testID={id}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        onPress={onPress}
        style={({ pressed }) => [styles.category, selected && { backgroundColor: colors.yellow }, pressed && !selected && { opacity: 0.7 }]}
      >
        {icon}
        <T weight="bold" size={12} center numberOfLines={2} maxFontSizeMultiplier={1.15} color={selected ? colors.ink : colors.cream}>{label}</T>
      </Pressable>
    </View>
  );
  return (
    <View style={styles.categories} testID="tx-category-select" accessibilityLabel="Kategori">
      {shown.map(({ id, icon, name }) =>
        box(`tx-category-option-${id}`, name, <DomainIcon name={icon} color={id === value ? colors.ink : colors.cream} />, () => onChange(id), id === value),
      )}
      {collapsed ? box('tx-category-more-btn', 'Semua', <LayoutGrid size={20} color={colors.cream} />, () => setExpanded(true)) : null}
    </View>
  );
}

/** Lawan hutang atau piutang: teman, pasangan, atau nama bebas. */
function PersonFields({ form, editing, onChange, couple }: FieldsProps & { couple: CoupleInfo | null }) {
  const { data } = useFriends(!editing);
  const people = new Map<string, string>();
  if (!editing) {
    if (couple?.partnerId) people.set(couple.partnerId, couple.partnerName ?? 'Pasangan');
    data?.friends.forEach(({ user }) => people.set(user.id, user.name));
    if (form.counterpartyUserId && !people.has(form.counterpartyUserId)) people.set(form.counterpartyUserId, form.counterpartyName);
  }
  const question = form.type === 'DEBT' ? 'Pinjam dari siapa?' : 'Siapa yang pinjam?';
  return (
    <>
      {people.size > 0 ? (
        <Choice
          testID="tx-person"
          label={question}
          value={form.counterpartyUserId}
          onChange={(id) => onChange({ counterpartyUserId: id, counterpartyName: people.get(id) ?? '' })}
          options={[...[...people].map(([value, label]) => ({ value, label })), { value: '', label: 'Orang lain' }]}
        />
      ) : null}
      {!editing && form.counterpartyUserId ? (
        <T size={14} color={colors.muted}>Catatan ini juga muncul di akun {form.counterpartyName}.</T>
      ) : (
        <Field label={people.size > 0 ? 'Namanya' : question}>
          <Input testID="tx-counterparty-input" maxLength={100} value={form.counterpartyName} onChangeText={(counterpartyName) => onChange({ counterpartyName })} placeholder="Misalnya Bayu" />
        </Field>
      )}
    </>
  );
}

const WALLET_LABEL: Record<TransactionType, string> = {
  EXPENSE: 'Dari dompet', INCOME: 'Masuk ke dompet', TRANSFER: 'Dari dompet', RECEIVABLE: 'Uangnya dari dompet', DEBT: '',
};

/** Dompet asal, ditambah dompet tujuan untuk transfer. Hutang belum memakai dompet. */
function WalletFields({ form, editing, onChange, wallets }: FieldsProps & { wallets: FormContext['wallets'] }) {
  if (form.type === 'DEBT') return null;
  const targets = wallets.filter((wallet) => wallet.id !== form.walletId);
  return (
    <>
      <WalletField testID="tx-wallet-select" label={WALLET_LABEL[form.type]} value={form.walletId} wallets={wallets} spending={editing || form.type === 'INCOME' ? 0 : form.amount} onChange={(walletId) => onChange({ walletId })} />
      {form.type !== 'TRANSFER' ? null : targets.length > 0 ? (
        <WalletField testID="tx-target-wallet-select" label="Ke dompet" value={form.targetWalletId} wallets={targets} onChange={(targetWalletId) => onChange({ targetWalletId })} />
      ) : (
        <Notice tone="info" text="Transfer butuh dua dompet. Tambah dompet lain dulu di menu Dompet." />
      )}
    </>
  );
}

/** Membagi pengeluaran dengan pasangan. */
function SplitFields({ form, editing, onChange, couple }: FieldsProps & { couple: CoupleInfo }) {
  const name = couple.partnerName ?? 'pasangan';
  const { partner, payer } = shares(form);
  const eachPays = form.split === 'EACH_PAYS';
  return (
    <>
      {editing ? <T weight="bold">Dibagi dengan {name}</T> : <Toggle testID="tx-couple-toggle" label={`Bagi dengan ${name}`} value={form.split !== 'NONE'} onChange={(on) => onChange({ split: on ? 'TALANGI' : 'NONE' })} />}
      {form.split === 'NONE' ? null : (
        <>
          {editing ? null : (
            <ChipGroup
              fill
              value={form.split}
              onChange={(split) => onChange({ split })}
              options={[{ value: 'TALANGI', label: 'Aku bayar dulu', testID: 'tx-couple-mode-TALANGI' }, { value: 'EACH_PAYS', label: 'Bayar masing-masing', testID: 'tx-couple-mode-EACH_PAYS' }]}
            />
          )}
          <ChipGroup
            value={form.partnerShare === null ? 'EQUAL' : 'CUSTOM'}
            onChange={(style) => onChange({ partnerShare: style === 'CUSTOM' ? partner : null })}
            options={[{ value: 'EQUAL', label: 'Bagi rata', testID: 'tx-split-equal-btn' }, { value: 'CUSTOM', label: 'Atur porsi', testID: 'tx-split-custom-btn' }]}
          />
          {form.partnerShare === null ? null : (
            <ButtonRow>
              <View style={{ flex: 1 }}>
                <Field label="Porsimu"><AmountInput testID="tx-payer-share-input" value={Math.max(0, payer)} onChange={(value) => onChange({ partnerShare: Math.max(0, form.amount - value) })} /></Field>
              </View>
              <View style={{ flex: 1 }}>
                <Field label={`Porsi ${name}`}><AmountInput testID="tx-partner-share-input" value={partner} onChange={(partnerShare) => onChange({ partnerShare })} /></Field>
              </View>
            </ButtonRow>
          )}
          {eachPays && couple.partnerWallets.length > 0 ? (
            <WalletField testID="tx-partner-wallet-select" label={`Dompet ${name}`} value={form.partnerWalletId} wallets={couple.partnerWallets} onChange={(partnerWalletId) => onChange({ partnerWalletId })} />
          ) : null}
          {form.amount > 0 && payer >= 0 ? (
            <T color={colors.soft} money testID="tx-split-summary">
              {eachPays ? `${rupiah(payer)} keluar dari dompetmu, ${rupiah(partner)} dari dompet ${name}.` : `${name} perlu bayar ${rupiah(partner)} ke kamu.`}
            </T>
          ) : null}
        </>
      )}
    </>
  );
}

function DateFields({ form: { date }, onChange }: FieldsProps) {
  const now = today();
  const pick = (next: string) => onChange({ date: next });
  return (
    <Field label="Tanggal">
      <ChipGroup value={date} onChange={pick} options={[{ value: now, label: 'Hari ini', testID: 'tx-date-today' }, { value: shiftDay(now, -1), label: 'Kemarin', testID: 'tx-date-yesterday' }]} />
      <DateField title="Tanggal" value={date} onChange={pick} testID="tx-date-input" />
    </Field>
  );
}

const styles = StyleSheet.create({
  amount: { borderRadius: 18, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.canvas, paddingHorizontal: 16, paddingVertical: 10 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', margin: -3 },
  categoryCell: { width: `${100 / COLUMNS}%`, padding: 3 },
  category: { minHeight: 66, borderRadius: 14, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2, paddingVertical: 6 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
});
