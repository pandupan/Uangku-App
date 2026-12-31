import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { AmountInput, Field } from '@/components/fields';
import { goHome } from '@/components/screen';
import { AuthScreen } from '@/features/auth-screen';
import { api } from '@/lib/api';
import { useSave } from '@/lib/queries';
import type { Wallet } from '@/lib/types';

/** Akun baru selalu punya satu dompet Tunai bersaldo nol. Saldonya diisi langsung, bukan sebagai pemasukan. */
async function setCashBalance(balance: number) {
  if (balance <= 0) return;
  const { wallets } = await api.get<{ wallets: Wallet[] }>('/api/wallets');
  const cash = wallets.find((wallet) => wallet.type === 'CASH');
  if (cash) await api.patch(`/api/wallets/${cash.id}`, { balance });
}

/** Satu langkah setelah daftar, boleh dilewati. */
export default function StartScreen() {
  const [amount, setAmount] = useState(0);
  const save = useSave(() => setCashBalance(amount), goHome);
  return (
    <AuthScreen title="Uang tunaimu sekarang berapa?" lead="Kira-kira saja. Bisa diubah kapan pun." onClose={goHome}>
      <Field label="Uang tunai"><AmountInput testID="start-cash" value={amount} onChange={setAmount} onSubmit={() => save.mutate()} /></Field>
      <Notice text={save.isError ? 'Belum tersimpan. Coba lagi, atau lewati dulu.' : null} testID="start-error" />
      <Button tone="primary" testID="start-submit" label="Selesai" loading={save.isPending} onPress={() => save.mutate()} />
      <Button testID="start-skip" label="Lewati dulu" disabled={save.isPending} onPress={goHome} />
    </AuthScreen>
  );
}
