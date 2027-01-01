import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconBox } from '@/components/icons';
import { HIDDEN, T } from '@/components/text';
import { dayLabel } from '@/lib/format';
import { DEBT_STATUS, iconName, signedAmount } from '@/lib/labels';
import { counterpartyName } from '@/lib/settlement';
import { openDetail, usePrefs } from '@/lib/store';
import type { Transaction } from '@/lib/types';
import { colors } from '@/theme';

export const TransactionIcon = ({ tx }: { tx: Transaction }) => <IconBox name={iconName(tx.type, tx.category)} color={tx.category?.color} />;

function describe(tx: Transaction, showDate?: boolean): string {
  const wallets = [tx.wallet?.name, tx.targetWallet?.name].filter(Boolean).join(' ke ');
  return [showDate && dayLabel(tx.date), counterpartyName(tx), tx.category?.name, wallets].filter(Boolean).join(', ');
}

type Props = {
  tx: Transaction;
  /** Ikut tombol mata di Beranda. */
  hideable?: boolean;
  /** Tampilkan harinya, untuk daftar yang tidak dikelompokkan per hari. */
  showDate?: boolean;
  /** Pengganti keterangan di bawah judul. */
  note?: string;
};

/** Satu catatan dalam daftar. Ditekan untuk melihat rincian dan semua aksinya. */
export const TransactionRow = memo(function TransactionRow({ tx, hideable, showDate, note }: Props) {
  const { balanceHidden } = usePrefs();
  const shared = tx.isCoupleShared || (tx.splitMode ?? 'NONE') !== 'NONE';
  return (
    <Pressable testID={`transaction-row-${tx.id}`} accessibilityRole="button" onPress={() => openDetail(tx)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.card }]}>
      <TransactionIcon tx={tx} />
      <View style={{ flex: 1 }}>
        <T weight="bold" numberOfLines={2}>{tx.description}</T>
        <T size={14} color={colors.muted} numberOfLines={note ? 2 : 1}>{note ?? describe(tx, showDate)}</T>
        {tx.debtStatus && tx.debtStatus !== 'SETTLED' ? <T size={14} weight="semibold" color={colors.yellow}>{DEBT_STATUS[tx.debtStatus]}</T> : null}
        {shared && !note ? <T size={14} color={colors.lavenderSoft}>Berdua</T> : null}
      </View>
      <T weight="bold" money color={tx.type === 'INCOME' ? colors.mint : colors.cream}>{hideable && balanceHidden ? HIDDEN : signedAmount(tx)}</T>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 60, paddingVertical: 8, borderRadius: 16 },
});
