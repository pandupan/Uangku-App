import { router } from 'expo-router';
import { CircleCheck, Image as ImageIcon, Pencil, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { TYPE_INFO } from '@/components/badges';
import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { formatDateWithDay, rupiah } from '@/lib/format';
import { errorText, rememberTransaction, useActiveCouple, useSave, useUserId } from '@/lib/queries';
import { settleActionFor } from '@/lib/transaction';
import type { SettleMode, Transaction } from '@/lib/types';
import { colors } from '@/theme';
import { amountColor, amountText, partyOf, TransactionBadges } from './transaction-row';

export function openSettle(tx: Transaction, mode: SettleMode) {
  rememberTransaction(tx);
  router.push({ pathname: '/settle', params: { id: tx.id, mode } });
}

/** Server menolak perubahan pada hutang pasangan dan pelunasan yang sudah berjalan, jadi tombolnya tidak ditampilkan. */
const canEdit = (tx: Transaction) =>
  !tx.linkedTransactionId && tx.debtStatus !== 'SETTLED' && tx.debtStatus !== 'PENDING_CONFIRMATION' &&
  !((tx.type === 'DEBT' || tx.type === 'RECEIVABLE') && tx.counterpartyUserId);

export function TransactionSheet({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const [shown, setShown] = useState(tx);
  if (tx && tx !== shown) setShown(tx);
  return (
    <Sheet open={!!tx} title="Rincian Transaksi" onClose={onClose}>
      {shown ? <Details key={shown.id} tx={shown} onClose={onClose} /> : null}
    </Sheet>
  );
}

function Details({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const userId = useUserId();
  const couple = useActiveCouple();
  const [confirming, setConfirming] = useState(false);
  const remove = useSave(() => api.delete(`/api/transactions/${tx.id}`));
  const settle = settleActionFor(tx, userId, couple?.id ?? null);
  const mine = tx.userId === userId;
  const proofs = [
    { key: tx.receiptKey, label: 'Lihat Foto Bukti' },
    { key: tx.settlementProofKey, label: 'Lihat Bukti Pelunasan' },
  ];
  const leave = (go: () => void) => {
    onClose();
    go();
  };
  const rows: [string, string | null | undefined][] = [
    ['Jenis', TYPE_INFO[tx.type].label],
    ['Tanggal', formatDateWithDay(tx.date)],
    [tx.type === 'TRANSFER' ? 'Dompet asal' : 'Dompet', tx.wallet?.name],
    ['Dompet tujuan', tx.targetWallet?.name],
    ['Dompet pasangan', tx.partnerWallet?.name],
    ['Kategori', tx.category?.name],
    ['Pihak', partyOf(tx)],
    ['Porsi pembayar', tx.payerShareAmount == null ? null : rupiah(tx.payerShareAmount)],
    ['Porsi pasangan', tx.partnerShareAmount == null ? null : rupiah(tx.partnerShareAmount)],
    ['Dicatat oleh', mine ? null : tx.user?.name],
  ];

  if (confirming) {
    return (
      <View style={{ gap: 14 }}>
        <T>Hapus <T weight="extrabold">{tx.description}</T> sebesar {rupiah(tx.amount)}? Saldo dompet dikembalikan dan catatan ini tidak bisa dipulihkan.</T>
        {tx.isCoupleShared || tx.counterpartyUserId ? <T color={colors.yellow} size={13}>Catatan pasangan yang terkait ikut dihapus.</T> : null}
        <Notice tone="error" text={errorText(remove.error)} />
        <Button testID="transaction-delete-confirm" label="Ya, Hapus" icon={Trash2} color={colors.orange} loading={remove.isPending} onPress={() => remove.mutate(undefined, { onSuccess: onClose })} />
        <Button label="Batal" color={colors.cream} disabled={remove.isPending} onPress={() => setConfirming(false)} />
      </View>
    );
  }

  return (
    <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <T weight="bold" size={16}>{tx.description}</T>
        <T weight="display" size={30} money color={amountColor(tx)}>{amountText(tx)}</T>
        <View style={styles.wrap}><TransactionBadges tx={tx} /></View>
      </View>
      <View style={{ gap: 9 }}>
        {rows.map(([label, value]) => value ? (
          <View key={label} style={styles.line}>
            <T size={13} color={colors.muted}>{label}</T>
            <T size={13.5} weight="bold" money style={styles.value}>{value}</T>
          </View>
        ) : null)}
      </View>
      <View style={{ gap: 10, paddingBottom: 4 }}>
        {settle ? (
          <Button testID="transaction-settle" label={settle.label} icon={settle.mode === 'CONFIRM' ? ShieldCheck : CircleCheck} color={colors.mint} onPress={() => leave(() => openSettle(tx, settle.mode))} />
        ) : null}
        {proofs.map(({ key, label }) => key ? (
          <Button key={label} label={label} icon={ImageIcon} color={colors.cream} onPress={() => leave(() => router.push({ pathname: '/attachment', params: { key } }))} />
        ) : null)}
        {mine ? (
          <View style={styles.actions}>
            {canEdit(tx) ? (
              <Button
                testID="transaction-edit"
                label="Ubah"
                icon={Pencil}
                style={{ flex: 1 }}
                onPress={() => leave(() => {
                  rememberTransaction(tx);
                  router.push({ pathname: '/transaction', params: { id: tx.id } });
                })}
              />
            ) : null}
            <Button testID="transaction-delete" label="Hapus" icon={Trash2} color={colors.orange} style={{ flex: 1 }} onPress={() => setConfirming(true)} />
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  value: { flexShrink: 1, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 12 },
});
