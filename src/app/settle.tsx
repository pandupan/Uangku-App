import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Notice, SkeletonList } from '@/components/feedback';
import { Field, Select } from '@/components/fields';
import { RemoteImage } from '@/components/icons';
import { PhotoField } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { T } from '@/components/text';
import { walletOptions } from '@/features/options';
import { partyOf } from '@/features/transaction-row';
import { api } from '@/lib/api';
import { rupiah } from '@/lib/format';
import { errorText, useSave, useTransaction, useUsableWallets, useUserId } from '@/lib/queries';
import type { SettleMode, Transaction } from '@/lib/types';
import { colors } from '@/theme';

type Copy = { title: string; wallet: string; action: string; note: string };

function copyFor(mode: SettleMode, tx: Transaction): Copy {
  const amount = rupiah(tx.amount);
  if (mode === 'CONFIRM') {
    return { title: 'Konfirmasi Pelunasan', wallet: 'Dompet penerima dana', action: 'Konfirmasi Terima', note: `Setelah dikonfirmasi, saldo dompet pembayar berkurang dan dompet pilihanmu bertambah ${amount}.` };
  }
  if (mode === 'MARK_PAID') {
    return { title: 'Tandai Sudah Bayar', wallet: 'Dompet yang dipakai membayar', action: 'Kirim Konfirmasi Bayar', note: 'Saldo kalian belum berubah sampai pasanganmu menekan Konfirmasi Terima.' };
  }
  return tx.type === 'RECEIVABLE'
    ? { title: 'Tandai Piutang Lunas', wallet: 'Dompet penerima pelunasan', action: 'Tandai Lunas', note: `Saldo dompet pilihanmu bertambah ${amount}.` }
    : { title: 'Tandai Hutang Lunas', wallet: 'Dompet untuk membayar', action: 'Tandai Lunas', note: `Saldo dompet pilihanmu berkurang ${amount}.` };
}

export default function Settle() {
  const { id, mode = 'SETTLE_EXTERNAL' } = useLocalSearchParams<{ id: string; mode?: SettleMode }>();
  const { data: tx, error } = useTransaction(id);
  if (!tx) return <FormScreen title="Pelunasan">{error ? <Notice tone="error" text={errorText(error)} /> : <SkeletonList />}</FormScreen>;
  return <SettleForm tx={tx} mode={mode} />;
}

function SettleForm({ tx, mode }: { tx: Transaction; mode: SettleMode }) {
  const userId = useUserId();
  const wallets = useUsableWallets().filter((w) => w.userId === userId || w.type === 'SHARED');
  const [chosen, setChosen] = useState('');
  const walletId = chosen || (wallets[0]?.id ?? '');
  const [proofKey, setProofKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const copy = copyFor(mode, tx);
  const save = useSave((action: SettleMode | 'REJECT') =>
    api.post(`/api/transactions/${tx.id}/settle`, {
      action,
      walletId: action === 'REJECT' ? undefined : walletId,
      proofKey: action === 'MARK_PAID' ? proofKey : undefined,
    }),
  );
  const run = (action: SettleMode | 'REJECT') => save.mutate(action, { onSuccess: goBack });
  const busyWith = save.isPending ? save.variables : null;

  return (
    <FormScreen
      title={copy.title}
      footer={
        <>
          <Notice tone="error" text={errorText(save.error)} />
          <Button testID="settle-submit" label={copy.action} color={colors.mint} loading={busyWith === mode} disabled={!!busyWith || uploading || !walletId} onPress={() => run(mode)} />
          {mode === 'CONFIRM' ? <Button testID="settle-reject" label="Tolak, uang belum diterima" color={colors.cream} loading={busyWith === 'REJECT'} disabled={!!busyWith} onPress={() => run('REJECT')} /> : null}
        </>
      }
    >
      <Card color={colors.yellow} pattern="kawung">
        <T size={13} weight="bold" color={colors.ink}>{tx.type === 'RECEIVABLE' ? 'Dari' : 'Kepada'} {partyOf(tx) ?? 'pihak terkait'}</T>
        <T weight="display" size={32} money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(tx.amount)}</T>
        <T size={13} color="#2F2B20">{tx.description}</T>
      </Card>
      <Notice text={copy.note} />
      {mode === 'CONFIRM' && tx.settlementProofKey ? (
        <View style={{ gap: 8 }}>
          <T weight="bold" size={13}>Foto bukti dari pasangan</T>
          <RemoteImage fileKey={tx.settlementProofKey} label="Bukti pelunasan" contain style={styles.proof} />
        </View>
      ) : null}
      <Field label={copy.wallet}>
        <Select testID="settle-wallet" title="Pilih Dompet" placeholder="Pilih dompet" value={walletId} options={walletOptions(wallets)} onChange={setChosen} />
      </Field>
      {mode === 'MARK_PAID' ? <PhotoField label="Foto bukti transfer (opsional)" folder="settlement" value={proofKey} onChange={setProofKey} onBusy={setUploading} /> : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  proof: { width: '100%', height: 260, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.card },
});
