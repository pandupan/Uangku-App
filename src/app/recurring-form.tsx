import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';

import { Button, ButtonRow, ChipGroup } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { AmountInput, DateField, Field, Input, Select, WalletField } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { api } from '@/lib/api';
import { DAYS, today } from '@/lib/format';
import { errorText, refreshAll, refreshSchedules, useApp, useRecurring } from '@/lib/queries';
import { firstRunDate, scheduleDay } from '@/lib/schedule';
import type { Frequency, Recurring } from '@/lib/types';

const TYPES = [['EXPENSE', 'Keluar'], ['INCOME', 'Masuk'], ['TRANSFER', 'Transfer']] as const;
const FREQUENCIES = [['MONTHLY', 'Bulanan'], ['WEEKLY', 'Mingguan'], ['DAILY', 'Harian']] as const;
const WEEK = [1, 2, 3, 4, 5, 6, 0].map((day) => ({ value: String(day), label: DAYS[day], testID: `recurring-weekday-${day}` }));
const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => ({ value: String(index + 1), label: `Tanggal ${index + 1}`, text: index >= 28 ? 'Akhir bulan kalau bulannya lebih pendek' : undefined }));

export default function RecurringFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useApp();
  const { data, error } = useRecurring(!!id);
  const item = data?.items.find((other) => other.id === id);
  if (user && (!id || item)) return <RecurringForm item={item} />;
  return <FormScreen title="Transaksi rutin">{error || data ? <Notice text={errorText(error) ?? 'Transaksi rutin ini sudah dihapus.'} /> : <Loading />}</FormScreen>;
}

/** Tambah transaksi rutin, atau ubah dan hapus bila `item` diisi. */
function RecurringForm({ item }: { item?: Recurring }) {
  const { categories, wallets } = useApp();
  const [initial] = useState(() => {
    const frequency: Frequency = item?.frequency ?? 'MONTHLY';
    const runDate = item?.nextRunDate ?? today();
    return {
      type: item?.type ?? 'EXPENSE',
      amount: item?.amount ?? 0,
      description: item?.description ?? '',
      frequency,
      runDate,
      day: item?.dayOfMonth ?? item?.dayOfWeek ?? scheduleDay(frequency, runDate),
      walletId: item?.walletId ?? wallets[0]?.id ?? '',
      targetWalletId: item?.targetWalletId ?? '',
      categoryId: item?.categoryId ?? '',
    };
  });
  const [form, setForm] = useState(initial);
  const [confirming, setConfirming] = useState(false);
  const change = (changes: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...changes }));
    if (save.isError) save.reset();
  };
  /** Hari jadwal dan tanggal berikutnya selalu cocok satu sama lain. */
  const changeSchedule = (frequency: Frequency, day: number) => change({ frequency, day, runDate: firstRunDate({ frequency, day }) });

  const { type, amount, description, frequency, runDate, day, walletId } = form;
  const isTransfer = type === 'TRANSFER';
  const targets = wallets.filter((wallet) => wallet.id !== walletId);
  const targetWalletId = targets.find((wallet) => wallet.id === form.targetWalletId)?.id ?? targets[0]?.id ?? '';
  const save = useMutation({
    mutationFn: async () => {
      if (amount <= 0) throw new Error('Isi nominalnya dulu ya.');
      if (!description.trim()) throw new Error('Tulis untuk apa catatan ini.');
      if (!wallets.some((wallet) => wallet.id === walletId)) throw new Error('Pilih dompetnya dulu.');
      if (isTransfer && !targetWalletId) throw new Error('Transfer butuh dua dompet. Tambah satu dompet lagi dulu ya.');
      const body = {
        type, amount, description: description.trim(), frequency, walletId,
        dayOfMonth: frequency === 'MONTHLY' ? day : null,
        dayOfWeek: frequency === 'WEEKLY' ? day : null,
        targetWalletId: isTransfer ? targetWalletId : null,
        categoryId: isTransfer ? null : form.categoryId || null,
      };
      await (item ? api.patch(`/api/recurring/${item.id}`, { ...body, nextRunDate: runDate }) : api.post('/api/recurring', { ...body, startDate: runDate }));
      await refreshSchedules(runDate);
    },
    onSuccess: goBack,
  });

  return (
    <FormScreen
      testID="recurring-form"
      title={item ? 'Ubah transaksi rutin' : 'Transaksi rutin baru'}
      dirty={(Object.keys(form) as (keyof typeof form)[]).some((key) => (item || key === 'amount' || key === 'description') && form[key] !== initial[key])}
      locked={save.isPending}
      footer={
        <>
          <Notice text={errorText(save.error)} testID="recurring-form-error" />
          <ButtonRow>
            {item ? <Button tone="danger" testID="recurring-delete-btn" label="Hapus" icon={Trash2} disabled={save.isPending} onPress={() => setConfirming(true)} /> : null}
            <Button fill tone="primary" testID="recurring-submit-btn" label="Simpan" loading={save.isPending} onPress={() => save.mutate()} />
          </ButtonRow>
        </>
      }
    >
      <ChipGroup fill value={type} onChange={(next) => change({ type: next, categoryId: '' })} options={TYPES.map(([value, label]) => ({ value, label, testID: `recurring-type-${value}` }))} />
      <Field label="Nominal"><AmountInput testID="recurring-amount-input" value={amount} onChange={(next) => change({ amount: next })} /></Field>
      <Field label="Untuk apa">
        <Input testID="recurring-description-input" maxLength={240} value={description} onChangeText={(next) => change({ description: next })} placeholder="Misalnya gaji, listrik, atau sewa kos" />
      </Field>
      <Field label="Seberapa sering">
        <ChipGroup fill value={frequency} onChange={(next) => changeSchedule(next, scheduleDay(next, runDate))} options={FREQUENCIES.map(([value, label]) => ({ value, label, testID: `recurring-frequency-${value}` }))} />
      </Field>
      {frequency === 'WEEKLY' ? <ChipGroup value={String(day)} onChange={(next) => changeSchedule('WEEKLY', Number(next))} options={WEEK} /> : null}
      {frequency === 'MONTHLY' ? <Select testID="recurring-day-of-month-select" title="Tanggal" value={String(day)} options={MONTH_DAYS} onChange={(next) => changeSchedule('MONTHLY', Number(next))} /> : null}
      <Field label={item ? 'Berikutnya' : 'Mulai'}>
        <DateField testID="recurring-start-date" title={item ? 'Berikutnya' : 'Mulai'} value={runDate} onChange={(next) => change({ runDate: next, day: scheduleDay(frequency, next) })} />
      </Field>
      <WalletField testID="recurring-wallet-select" label={isTransfer ? 'Dari dompet' : 'Dompet'} value={walletId} wallets={wallets} onChange={(next) => change({ walletId: next })} />
      {isTransfer ? (
        <WalletField testID="recurring-target-wallet-select" label="Ke dompet" value={targetWalletId} wallets={targets} onChange={(next) => change({ targetWalletId: next })} />
      ) : (
        <Field label="Kategori (opsional)">
          <Select
            testID="recurring-category-select"
            title="Kategori"
            value={form.categoryId}
            options={[{ value: '', label: 'Tanpa kategori' }, ...categories.filter((category) => category.kind === type).map(({ id, name }) => ({ value: id, label: name }))]}
            onChange={(next) => change({ categoryId: next })}
          />
        </Field>
      )}
      {item && confirming ? (
        <ConfirmSheet
          testID="recurring-delete-confirm"
          title={`Hapus ${item.description}?`}
          text={['Tidak akan dicatat lagi. Yang sudah tercatat tetap ada. Kalau hanya mau berhenti sebentar, jeda saja.']}
          confirmLabel="Hapus"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await api.delete(`/api/recurring/${item.id}`);
            void refreshAll();
            goBack();
          }}
        />
      ) : null}
    </FormScreen>
  );
}
