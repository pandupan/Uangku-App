import { Image as ImageIcon, Pencil, Trash2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { dayLabel, formatDate, rupiah } from '@/lib/format';
import { DEBT_STATUS, signedAmount, TYPES } from '@/lib/labels';
import { open, openSettle } from '@/lib/nav';
import { errorText, refreshAll, rememberTransaction, useApp, useSave } from '@/lib/queries';
import { canEdit, counterpartyName, settleAction } from '@/lib/settlement';
import { detailStore, openDetail, showToast } from '@/lib/store';
import type { SplitMode, Transaction, UndoSnapshot } from '@/lib/types';
import { colors } from '@/theme';
import { TransactionIcon } from './transaction-row';

const SPLITS: Record<SplitMode, string | null> = { NONE: null, EQUAL: 'Patungan, bagi rata', CUSTOM: 'Patungan, porsi diatur', EACH_PAYS: 'Bayar masing-masing' };

function facts(tx: Transaction): [label: string, value: string][] {
  const hasShares = tx.payerShareAmount !== null && tx.partnerShareAmount !== null;
  const rows: [string, string | null | undefined][] = [
    ['Jenis', TYPES[tx.type].label],
    ['Tanggal', dayLabel(tx.date)],
    ['Dompet', tx.wallet?.name],
    ['Ke dompet', tx.targetWallet?.name],
    ['Dompet pasangan', tx.partnerWallet?.name],
    ['Kategori', tx.category?.name],
    [tx.type === 'DEBT' ? 'Pinjam dari' : 'Dengan', counterpartyName(tx)],
    ['Berdua', SPLITS[tx.splitMode ?? 'NONE'] ?? (tx.isCoupleShared ? 'Bersama' : null)],
    ['Porsi yang bayar', hasShares ? rupiah(tx.payerShareAmount!) : null],
    ['Porsi pasangan', hasShares ? rupiah(tx.partnerShareAmount!) : null],
    ['Status', tx.debtStatus && DEBT_STATUS[tx.debtStatus]],
    ['Dilunasi', tx.settledAt && formatDate(tx.settledAt)],
    ['Dompet pelunasan', tx.settlementWallet?.name],
  ];
  return rows.filter((row): row is [string, string] => !!row[1]);
}

/** Lembar rincian yang bisa dibuka dari layar mana pun lewat `openDetail`. */
export function TransactionDetail() {
  const tx = detailStore.useValue();
  return tx ? <Detail key={tx.id} tx={tx} /> : null;
}

const close = () => openDetail(null);
/** Lembar ditutup lebih dulu, supaya layar berikutnya tidak terbuka di belakangnya. */
const leave = (go: () => void) => () => {
  close();
  go();
};

function Detail({ tx }: { tx: Transaction }) {
  const { userId, couple } = useApp();
  const settle = settleAction(tx, userId, couple?.id ?? null);

  const remove = useSave(
    () => api.delete<{ undoSnapshot?: UndoSnapshot }>(`/api/transactions/${tx.id}`),
    ({ undoSnapshot }) => {
      close();
      const undo = async () => {
        await api.post('/api/transactions/restore', { snapshot: undoSnapshot });
        void refreshAll();
      };
      showToast({ message: 'Catatan dihapus.', action: undoSnapshot?.length ? { label: 'Batalkan', run: undo } : undefined });
    },
  );
  const reject = useSave(() => api.post(`/api/transactions/${tx.id}/settle`, { action: 'REJECT' }), close);
  const busy = remove.isPending || reject.isPending;

  const photos = [
    { key: tx.receiptKey, title: 'Foto struk', label: 'Lihat foto struk' },
    { key: tx.settlementProofKey, title: 'Bukti bayar', label: 'Lihat bukti bayar' },
  ];
  return (
    <Sheet
      testID="transaction-detail"
      title="Rincian"
      onClose={close}
      locked={busy}
      footer={
        <>
          <Notice text={errorText(remove.error ?? reject.error)} />
          {settle ? <Button tone="mint" testID="tx-settle" label={settle.label} disabled={busy} onPress={leave(() => openSettle(tx, settle.mode))} /> : null}
          {settle?.canReject ? <Button tone="danger" testID="tx-reject" label="Uang belum masuk" loading={reject.isPending} disabled={busy} onPress={() => reject.mutate()} /> : null}
          {tx.userId === userId ? (
            <ButtonRow>
              {canEdit(tx, userId) ? (
                <Button
                  fill
                  testID="tx-edit"
                  label="Ubah"
                  icon={Pencil}
                  disabled={busy}
                  onPress={leave(() => {
                    rememberTransaction(tx);
                    open({ pathname: '/transaction', params: { id: tx.id } });
                  })}
                />
              ) : null}
              <Button fill tone="danger" testID="tx-delete" label="Hapus" icon={Trash2} loading={remove.isPending} disabled={busy} onPress={() => remove.mutate()} />
            </ButtonRow>
          ) : null}
        </>
      }
    >
      <View style={styles.head}>
        <TransactionIcon tx={tx} />
        <T weight="bold" size={17} center>{tx.description}</T>
        <T weight="display" size={29} fit money center>{signedAmount(tx)}</T>
      </View>
      <View style={{ gap: 9 }}>
        {facts(tx).map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <T color={colors.soft}>{label}</T>
            <T weight="bold" money style={{ flex: 1, textAlign: 'right' }}>{value}</T>
          </View>
        ))}
      </View>
      {photos.map(({ key, title, label }) =>
        key ? <Button key={label} label={label} icon={ImageIcon} onPress={leave(() => open({ pathname: '/attachment', params: { key, title } }))} /> : null,
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 4, paddingBottom: 6 },
  fact: { flexDirection: 'row', gap: 20 },
});
