import { RotateCcw } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Chip } from '@/components/button';
import { Card } from '@/components/card';
import { Notice } from '@/components/feedback';
import { DateField, Field, Input, MoneyInput, Select, Toggle } from '@/components/fields';
import { T } from '@/components/text';
import { rupiah } from '@/lib/format';
import {
  canSplit, categoriesFor, changeAmount, changeCoupleMode, changeShare, changeSplitStyle, changeType, editsSplit, previewSplit, resetShares,
  type CoupleMode, type FormContext, type TransactionForm,
} from '@/lib/transaction';
import type { Category, TransactionType } from '@/lib/types';
import { colors } from '@/theme';
import { categoryOptions, partnerWalletOptions, walletOptions } from './options';

const TYPES: { id: TransactionType; label: string }[] = [
  { id: 'EXPENSE', label: 'Pengeluaran' },
  { id: 'INCOME', label: 'Pemasukan' },
  { id: 'TRANSFER', label: 'Transfer' },
  { id: 'DEBT', label: 'Hutang' },
  { id: 'RECEIVABLE', label: 'Piutang' },
];

const MODES: { id: CoupleMode; label: string; text: string }[] = [
  { id: 'NONE', label: 'Catat biasa', text: 'Pengeluaran pribadi, tidak dibagi' },
  { id: 'EACH_PAYS', label: 'Bayar masing-masing', text: 'Dompet kalian berdua langsung terpotong, tanpa hutang' },
  { id: 'TALANGI', label: 'Saya talangi dulu', text: 'Porsi pasangan jadi piutang sampai dilunasi' },
];

type Props = { form: TransactionForm; onChange: (form: TransactionForm) => void; context: FormContext; categories: Category[] };

/** Kolom transaksi yang dipakai formulir manual dan draf Catat Suara. */
export function TransactionFields({ form, onChange, context, categories }: Props) {
  const { couple, wallets, editing } = context;
  const set = (patch: Partial<TransactionForm>) => onChange({ ...form, ...patch });
  const { type } = form;
  const choices = walletOptions(wallets);
  const obligation = type === 'DEBT' || type === 'RECEIVABLE';

  return (
    <>
      {editing ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingVertical: 3, paddingRight: 4 }}>
          {TYPES.map((t) => <Chip key={t.id} testID={`type-${t.id}`} label={t.label} selected={t.id === type} onPress={() => onChange(changeType(form, t.id, categories))} />)}
        </ScrollView>
      )}
      <Field label="Nominal">
        <MoneyInput testID="amount" large value={form.amountInput} onChange={(v) => onChange(changeAmount(form, v))} accessibilityLabel="Nominal dalam Rupiah" />
      </Field>
      <Field label="Deskripsi">
        <Input testID="description" value={form.description} onChangeText={(description) => set({ description })} placeholder="Mis. Makan siang, Gaji bulanan" maxLength={240} />
      </Field>

      {type === 'DEBT' ? <Notice text="Hutang belum mengubah saldo. Saldo dompet berkurang saat kamu menandainya lunas." /> : (
        <Field label={type === 'TRANSFER' ? 'Dompet Asal' : type === 'RECEIVABLE' ? 'Dompet Pemberi Pinjaman' : 'Dompet'}>
          <Select testID="wallet" title="Pilih Dompet" placeholder="Pilih dompet" value={form.walletId} options={choices} onChange={(walletId) => set({ walletId })} />
        </Field>
      )}
      {type === 'TRANSFER' ? (
        <Field label="Dompet Tujuan">
          <Select testID="target-wallet" title="Pilih Dompet Tujuan" placeholder="Pilih dompet tujuan" value={form.targetWalletId} options={choices} onChange={(targetWalletId) => set({ targetWalletId })} />
        </Field>
      ) : null}
      {type === 'EXPENSE' || type === 'INCOME' ? (
        <Field label="Kategori">
          <Select testID="category" title="Pilih Kategori" placeholder="Pilih kategori" value={form.categoryId} options={categoryOptions(categoriesFor(categories, type))} onChange={(categoryId) => set({ categoryId })} />
        </Field>
      ) : null}
      {obligation && couple?.partnerId && !editing ? (
        <Toggle label={`Dengan ${couple.partnerName ?? 'pasangan'}`} text="Pelunasan dikonfirmasi oleh kalian berdua" value={form.withPartnerDebt} onChange={(withPartnerDebt) => set({ withPartnerDebt })} />
      ) : null}
      {obligation && !form.withPartnerDebt ? (
        <Field label="Nama Kontak atau Pihak">
          <Input testID="counterparty" value={form.counterpartyName} onChangeText={(counterpartyName) => set({ counterpartyName })} placeholder="Mis. Budi, Kakak, Toko Sebelah" maxLength={100} />
        </Field>
      ) : null}
      {type === 'RECEIVABLE' ? <T size={12.5} color={colors.muted}>Piutang mengurangi saldo dompet sekarang dan kembali saat ditandai lunas.</T> : null}
      <Field label="Tanggal">
        <DateField testID="date" value={form.date} onChange={(date) => set({ date })} />
      </Field>
      {canSplit(form, context) || editsSplit(editing) ? <SplitFields form={form} onChange={onChange} context={context} /> : null}
    </>
  );
}

function SplitFields({ form, onChange, context }: Omit<Props, 'categories'>) {
  const { couple, editing } = context;
  const partner = couple?.partnerName ?? 'Pasangan';
  const { shares, error } = previewSplit(form);
  const custom = form.coupleMode === 'EACH_PAYS' || (form.coupleMode === 'TALANGI' && form.splitStyle === 'CUSTOM');
  return (
    <Card color={colors.navy} style={{ gap: 14 }}>
      <View>
        <T weight="display" size={17}>{editing ? 'Porsi patungan' : `Bagi dengan ${partner}?`}</T>
        {editing ? <T size={12.5} color={colors.soft}>Cara pembagiannya tetap. Hapus dan catat ulang untuk menggantinya.</T> : null}
      </View>
      {editing ? null : MODES.map((m) => {
        const active = m.id === form.coupleMode;
        return (
          <Pressable key={m.id} testID={`mode-${m.id}`} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => onChange(changeCoupleMode(form, m.id))} style={[styles.mode, active && styles.modeActive]}>
            <View style={[styles.radio, active && { borderColor: colors.ink }]}>{active ? <View style={styles.radioDot} /> : null}</View>
            <View style={{ flex: 1 }}>
              <T weight="bold" color={active ? colors.ink : colors.cream}>{m.label}</T>
              <T size={12.5} color={active ? '#3B3520' : colors.muted}>{m.text}</T>
            </View>
          </Pressable>
        );
      })}
      {form.coupleMode === 'TALANGI' && !editing ? (
        <View style={styles.row}>
          <Chip label="Bagi rata" selected={form.splitStyle === 'EQUAL'} color={colors.mint} onPress={() => onChange(changeSplitStyle(form, 'EQUAL'))} />
          <Chip testID="split-custom" label="Porsi kustom" selected={form.splitStyle === 'CUSTOM'} color={colors.mint} onPress={() => onChange(changeSplitStyle(form, 'CUSTOM'))} />
        </View>
      ) : null}
      {custom ? (
        <>
          <Field label="Porsi kamu">
            <MoneyInput testID="share-payer" value={form.payerShareInput} onChange={(v) => onChange(changeShare(form, 'payer', v))} />
          </Field>
          <Field label={`Porsi ${partner}`}>
            <MoneyInput testID="share-partner" value={form.partnerShareInput} onChange={(v) => onChange(changeShare(form, 'partner', v))} />
          </Field>
          <Button compact label="Bagi rata lagi" icon={RotateCcw} color={colors.cream} onPress={() => onChange(resetShares(form))} style={{ alignSelf: 'flex-start' }} />
        </>
      ) : shares ? (
        <T size={13} color={colors.soft} money>Porsi kamu {rupiah(shares.payerShareAmount)} · piutang ke {partner} {rupiah(shares.partnerShareAmount)}</T>
      ) : null}
      {form.coupleMode === 'EACH_PAYS' && !editing ? (
        couple?.partnerWallets.length ? (
          <Field label={`Dompet ${partner}`}>
            <Select title={`Pilih Dompet ${partner}`} value={form.partnerWalletId} options={partnerWalletOptions(couple.partnerWallets)} onChange={(partnerWalletId) => onChange({ ...form, partnerWalletId })} />
          </Field>
        ) : <T size={12.5} color={colors.muted}>Dompet utama {partner} dipilih otomatis saat disimpan.</T>
      ) : null}
      <Notice tone="error" text={error} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.canvas },
  modeActive: { backgroundColor: colors.yellow },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink },
});
