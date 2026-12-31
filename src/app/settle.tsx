import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Button } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { WalletField } from '@/components/fields';
import { RemoteImage } from '@/components/icons';
import { PhotoField } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { rupiah } from '@/lib/format';
import { open } from '@/lib/nav';
import { errorText, useApp, useSave, useTransaction } from '@/lib/queries';
import { counterpartyName } from '@/lib/settlement';
import { showToast } from '@/lib/store';
import type { SettleMode, Transaction } from '@/lib/types';
import { colors } from '@/theme';

const SUBMIT: Record<SettleMode, { label: string; testID: string }> = {
  SETTLE_EXTERNAL: { label: 'Tandai lunas', testID: 'settle-external-submit-btn' },
  MARK_PAID: { label: 'Tandai sudah dibayar', testID: 'settle-mark-paid-submit-btn' },
  CONFIRM: { label: 'Uang sudah masuk', testID: 'settle-confirm-btn' },
};

export default function SettleScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode: SettleMode }>();
  const { data, error } = useTransaction(id);
  const { user } = useApp();
  if (data && user && SUBMIT[mode]) return <Settle tx={data.transaction} mode={mode} />;
  return <FormScreen title="Pelunasan">{error ? <Notice text={errorText(error)} /> : <Loading />}</FormScreen>;
}

function hint(mode: SettleMode, receiving: boolean, name: string) {
  if (mode === 'MARK_PAID') return `Saldo belum berubah sampai ${name} memastikan uangnya masuk.`;
  if (mode === 'CONFIRM') return `Saldo dompet ini bertambah dan saldo ${name} berkurang.`;
  return `Saldo dompet ini akan ${receiving ? 'bertambah' : 'berkurang'}.`;
}

function Settle({ tx, mode }: { tx: Transaction; mode: SettleMode }) {
  const { wallets } = useApp();
  const [pickedId, setPickedId] = useState('');
  const [proofKey, setProofKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const walletId = pickedId || (wallets[0]?.id ?? '');
  const name = counterpartyName(tx) ?? 'Dia';
  const receiving = tx.type === 'RECEIVABLE';
  const settle = useSave(
    async (action: SettleMode | 'REJECT') => {
      if (action === 'REJECT') return api.post(`/api/transactions/${tx.id}/settle`, { action });
      if (!walletId) throw new Error('Pilih dompetnya dulu.');
      return api.post(`/api/transactions/${tx.id}/settle`, { action, walletId, proofKey: action === 'MARK_PAID' ? proofKey : undefined });
    },
    (_, action) => {
      goBack();
      showToast({ message: action === 'MARK_PAID' ? `Menunggu ${name} mengecek.` : action === 'REJECT' ? `${name} diberi tahu uangnya belum masuk.` : 'Sudah lunas.' });
    },
  );
  const { label, testID } = SUBMIT[mode];
  const isPending = (action: SettleMode | 'REJECT') => settle.isPending && settle.variables === action;
  return (
    <FormScreen
      testID="settle-screen"
      title={receiving ? `${name} sudah bayar ${rupiah(tx.amount)}` : `Kamu sudah bayar ${name} ${rupiah(tx.amount)}`}
      locked={settle.isPending}
      footer={
        <>
          <Notice text={errorText(settle.error)} testID="settle-error" />
          <Button tone="mint" testID={testID} label={label} loading={isPending(mode)} disabled={settle.isPending || uploading} onPress={() => settle.mutate(mode)} />
          {mode === 'CONFIRM' ? <Button tone="danger" testID="settle-reject-btn" label="Uang belum masuk" loading={isPending('REJECT')} disabled={settle.isPending} onPress={() => settle.mutate('REJECT')} /> : null}
        </>
      }
    >
      <T color={colors.soft}>Untuk {tx.description}</T>
      {mode === 'CONFIRM' && tx.settlementProofKey ? (
        <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Bukti bayar dari ${name}`} onPress={() => open({ pathname: '/attachment', params: { key: tx.settlementProofKey, title: 'Bukti bayar' } })}>
          <RemoteImage fileKey={tx.settlementProofKey} contain style={{ height: 200, borderRadius: 16 }} />
        </Pressable>
      ) : null}
      <WalletField testID="settle-wallet-select" label={receiving ? 'Masuk ke dompet' : 'Bayar dari dompet'} value={walletId} wallets={wallets} spending={receiving ? 0 : tx.amount} onChange={setPickedId} />
      <T color={colors.soft}>{hint(mode, receiving, name)}</T>
      {mode === 'MARK_PAID' ? <PhotoField testID="settle-proof" label="Lampirkan bukti bayar" folder="settlement" value={proofKey} onChange={setProofKey} onBusy={setUploading} /> : null}
    </FormScreen>
  );
}
