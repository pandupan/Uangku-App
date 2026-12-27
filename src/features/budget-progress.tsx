import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CategoryIcon } from '@/components/icons';
import { T } from '@/components/text';
import { rupiah } from '@/lib/format';
import type { Budget } from '@/lib/types';
import { colors } from '@/theme';

const STATUS: Record<string, { label: string; color: string }> = {
  SAFE: { label: 'Aman', color: colors.mint },
  WARNING: { label: 'Hampir penuh', color: colors.yellow },
  EXCEEDED: { label: 'Melebihi batas', color: colors.orange },
};

export function BudgetProgress({ budget, actions }: { budget: Budget; actions?: ReactNode }) {
  const status = STATUS[budget.status] ?? STATUS.SAFE;
  const rest = budget.remainingAmount;
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <CategoryIcon name={budget.category.icon} color={budget.category.color} size={36} />
        <View style={{ flex: 1 }}>
          <T weight="bold" numberOfLines={1}>{budget.category.name}</T>
          <T size={12} weight="bold" color={status.color === colors.orange ? colors.warningText : status.color} money>{status.label} · {budget.percentage}%</T>
        </View>
        {actions}
      </View>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={`Anggaran ${budget.category.name}`} accessibilityValue={{ min: 0, max: 100, now: Math.min(100, budget.percentage) }}>
        <View style={{ height: '100%', width: `${Math.min(100, Math.max(4, budget.percentage))}%`, backgroundColor: status.color, borderRadius: 99 }} />
      </View>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T size={12} color={colors.muted} money>{rupiah(budget.spentAmount)} dari {rupiah(budget.limitAmount)}</T>
        <T size={12} weight="bold" money color={rest < 0 ? colors.warningText : colors.soft}>{rest < 0 ? `Lebih ${rupiah(-rest)}` : `Sisa ${rupiah(rest)}`}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 9, padding: 13, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.canvas },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 14, borderRadius: 99, borderWidth: 2, borderColor: colors.ink, backgroundColor: '#2B2B34', overflow: 'hidden' },
});
