import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { DateField, Field, Input, MoneyInput, Select } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { walletOptions } from '@/features/options';
import { api } from '@/lib/api';
import { parseAmount, today } from '@/lib/format';
import { errorText, useSave, useUsableWallets } from '@/lib/queries';

const DEFAULT_NOTE = 'Transfer antar Dompet';

export default function Transfer() {
  const wallets = useUsableWallets();
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const sourceId = source || (wallets[0]?.id ?? '');
  const targetId = target || (wallets.find((w) => w.id !== sourceId)?.id ?? '');
  const options = walletOptions(wallets);

  const save = useSave(() => api.post('/api/transactions', {
    type: 'TRANSFER', amount: parseAmount(amount), description: note.trim() || DEFAULT_NOTE, date, walletId: sourceId, targetWalletId: targetId,
  }));
  const submit = () => {
    let invalid: string | null = null;
    if (parseAmount(amount) <= 0) invalid = 'Masukkan nominal transfer lebih dari Rp 0.';
    else if (!sourceId || !targetId || sourceId === targetId) invalid = 'Dompet asal dan dompet tujuan harus berbeda.';
    setProblem(invalid);
    if (!invalid) save.mutate(undefined, { onSuccess: goBack });
  };

  return (
    <FormScreen
      back
      title="Transfer antar Dompet"
      text="Tidak dihitung sebagai pemasukan atau pengeluaran"
      footer={
        <>
          <Notice tone="error" text={problem ?? errorText(save.error)} />
          <Button testID="transfer-save" label="Kirim Transfer" loading={save.isPending} onPress={submit} />
        </>
      }
    >
      <Field label="Nominal"><MoneyInput testID="transfer-amount" large value={amount} onChange={setAmount} /></Field>
      <Field label="Dompet Asal"><Select title="Pilih Dompet Asal" placeholder="Pilih dompet" value={sourceId} options={options} onChange={setSource} /></Field>
      <Field label="Dompet Tujuan"><Select title="Pilih Dompet Tujuan" placeholder="Pilih dompet" value={targetId} options={options} onChange={setTarget} /></Field>
      <Field label="Tanggal"><DateField value={date} onChange={setDate} /></Field>
      <Field label="Catatan (opsional)"><Input value={note} onChangeText={setNote} placeholder={DEFAULT_NOTE} maxLength={240} /></Field>
    </FormScreen>
  );
}
