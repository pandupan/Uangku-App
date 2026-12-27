import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice, SkeletonList } from '@/components/feedback';
import { PhotoField } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { TransactionFields } from '@/features/transaction-fields';
import { api } from '@/lib/api';
import { errorText, useActiveCouple, useCategories, useCouple, useSave, useTransaction, useUsableWallets, useWallets } from '@/lib/queries';
import { buildPayload, buildSplitPatch, editsSplit, formFromTransaction, newForm, validateForm, type CoupleMode } from '@/lib/transaction';
import type { Category, Transaction } from '@/lib/types';

export default function TransactionScreen() {
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: CoupleMode }>();
  const existing = useTransaction(id);
  const wallets = useWallets();
  const couple = useCouple();
  const categories = useCategories();
  const title = id ? 'Ubah Transaksi' : 'Catat Transaksi';
  const error = existing.error ?? wallets.error;
  // Nilai awal diambil sekali, jadi formulir baru dibuka setelah datanya lengkap.
  if (!wallets.data || couple.isPending || (id && !existing.data)) {
    return <FormScreen title={title}>{error ? <Notice tone="error" text={errorText(error)} /> : <SkeletonList />}</FormScreen>;
  }
  return <Editor title={title} editing={existing.data ?? null} mode={mode} categories={categories} />;
}

function Editor({ title, editing, mode, categories }: { title: string; editing: Transaction | null; mode?: CoupleMode; categories: Category[] }) {
  const wallets = useUsableWallets();
  const couple = useActiveCouple();
  const [form, setForm] = useState(() => (editing ? formFromTransaction(editing) : newForm(wallets, categories, couple, { coupleMode: mode })));
  const [problem, setProblem] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const context = { couple, wallets, editing };

  const save = useSave(() => {
    if (!editing) return api.post('/api/transactions', buildPayload(form, context));
    return api.patch(`/api/transactions/${editing.id}`, editsSplit(editing) ? buildSplitPatch(form) : buildPayload(form, context));
  });
  const submit = () => {
    const invalid = validateForm(form, context);
    setProblem(invalid);
    if (!invalid) save.mutate(undefined, { onSuccess: goBack });
  };

  return (
    <FormScreen
      title={title}
      footer={
        <>
          <Notice tone="error" text={problem ?? errorText(save.error)} />
          <Button testID="transaction-save" label={editing ? 'Simpan Perubahan' : 'Simpan Transaksi'} loading={save.isPending} disabled={uploading} onPress={submit} />
        </>
      }
    >
      <TransactionFields form={form} onChange={setForm} context={context} categories={categories} />
      <PhotoField label="Foto bukti atau struk (opsional)" folder="receipt" value={form.receiptKey} onChange={(receiptKey) => setForm((f) => ({ ...f, receiptKey }))} onBusy={setUploading} />
    </FormScreen>
  );
}
