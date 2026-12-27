import { StyleSheet, View } from 'react-native';

import type { DebtStatus, TransactionType } from '@/lib/types';
import { colors } from '@/theme';
import { T } from './text';

export const TYPE_INFO: Record<TransactionType, { label: string; color: string; sign: string }> = {
  INCOME: { label: 'Pemasukan', color: colors.mint, sign: '+' },
  EXPENSE: { label: 'Pengeluaran', color: colors.orange, sign: '-' },
  TRANSFER: { label: 'Transfer', color: colors.lavenderSoft, sign: '' },
  DEBT: { label: 'Hutang', color: colors.lavender, sign: '' },
  RECEIVABLE: { label: 'Piutang', color: colors.yellow, sign: '' },
};

const DEBT_INFO: Record<DebtStatus, { label: string; color: string }> = {
  UNPAID: { label: 'Belum Lunas', color: colors.orange },
  PENDING_CONFIRMATION: { label: 'Menunggu Konfirmasi', color: colors.yellow },
  SETTLED: { label: 'Lunas', color: colors.mint },
};

export function Badge({ label, color = colors.white }: { label: string; color?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <T weight="bold" size={10.5} color={colors.ink}>{label}</T>
    </View>
  );
}

export const TypeBadge = ({ type }: { type: TransactionType }) => <Badge {...TYPE_INFO[type]} />;

export const DebtBadge = ({ status }: { status?: DebtStatus | null }) => (status ? <Badge {...DEBT_INFO[status]} /> : null);

const styles = StyleSheet.create({
  badge: { borderRadius: 999, borderWidth: 1.5, borderColor: colors.ink, paddingHorizontal: 8, paddingVertical: 1.5 },
});
