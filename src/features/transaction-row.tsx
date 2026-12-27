import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, DebtBadge, TYPE_INFO } from '@/components/badges';
import { CategoryIcon } from '@/components/icons';
import { T } from '@/components/text';
import { formatDate, rupiah } from '@/lib/format';
import { hasSplit } from '@/lib/transaction';
import type { Transaction } from '@/lib/types';
import { colors } from '@/theme';

const AMOUNT_COLORS: Record<Transaction['type'], string> = {
  INCOME: colors.mint, EXPENSE: colors.warningText, TRANSFER: colors.lavenderSoft, DEBT: colors.lavenderSoft, RECEIVABLE: colors.yellow,
};

export const amountText = (tx: Transaction) => `${TYPE_INFO[tx.type].sign}${rupiah(tx.amount)}`;
export const amountColor = (tx: Transaction) => AMOUNT_COLORS[tx.type];
export const partyOf = (tx: Transaction) => tx.counterpartyUser?.name ?? tx.counterpartyName ?? null;

export function TransactionBadges({ tx }: { tx: Transaction }) {
  const split = hasSplit(tx);
  const eachPays = tx.splitMode === 'EACH_PAYS';
  return (
    <>
      {split ? <Badge label="Patungan" color={colors.lavenderSoft} /> : null}
      {eachPays ? <Badge label="Bayar Masing-Masing" color={colors.mint} /> : null}
      {tx.isCoupleShared && !split && !eachPays ? <Badge label="Bersama" color={colors.lavenderSoft} /> : null}
      {tx.type === 'DEBT' || tx.type === 'RECEIVABLE' ? <Badge label={TYPE_INFO[tx.type].label} color={TYPE_INFO[tx.type].color} /> : null}
      <DebtBadge status={tx.debtStatus} />
    </>
  );
}

type Props = { tx: Transaction; onPress: (tx: Transaction) => void; showDate?: boolean; showAuthor?: boolean };

export function TransactionRow({ tx, onPress, showDate, showAuthor }: Props) {
  const route = tx.wallet ? (tx.targetWallet ? `${tx.wallet.name} → ${tx.targetWallet.name}` : tx.wallet.name) : null;
  const details = [showDate && formatDate(tx.date), route, tx.category?.name, partyOf(tx), showAuthor && tx.user && `oleh ${tx.user.name}`];
  return (
    <Pressable
      testID={`transaction-${tx.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${tx.description}, ${TYPE_INFO[tx.type].label} ${rupiah(tx.amount)}`}
      android_ripple={{ color: '#33333C' }}
      onPress={() => onPress(tx)}
      style={styles.row}
    >
      <CategoryIcon name={tx.type === 'TRANSFER' ? 'transfer' : tx.category?.icon} color={tx.category?.color} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.top}>
          <T weight="bold" size={14.5} numberOfLines={2} style={{ flex: 1 }}>{tx.description}</T>
          <T weight="display" size={15} money color={amountColor(tx)}>{amountText(tx)}</T>
        </View>
        <T size={12} color={colors.muted} numberOfLines={1}>{details.filter(Boolean).join(' · ')}</T>
        <View style={styles.badges}><TransactionBadges tx={tx} /></View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.canvas, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
});
