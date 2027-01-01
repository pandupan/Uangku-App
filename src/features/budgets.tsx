import { StyleSheet, View } from 'react-native';

import { TextLink } from '@/components/button';
import { Panel } from '@/components/panel';
import { T, useMoney } from '@/components/text';
import { monthLabel } from '@/lib/format';
import { open } from '@/lib/nav';
import type { Budget, Dashboard } from '@/lib/types';
import { colors } from '@/theme';

const STATUS = {
  SAFE: { bar: colors.mint, text: colors.mint, label: 'Aman' },
  WARNING: { bar: colors.yellow, text: colors.yellow, label: 'Hampir habis' },
  EXCEEDED: { bar: colors.orange, text: colors.coral, label: 'Lewat batas' },
} as const;

/** Yang paling dekat ke batas lebih dulu. */
export const sortBudgets = (budgets: Budget[]) => [...budgets].sort((a, b) => b.percentage - a.percentage);

/** Kategori pengeluaran yang belum punya batas di bulan itu. */
export function freeCategories({ budgets, categories }: Dashboard) {
  const used = new Set(budgets.map((budget) => budget.categoryId));
  return categories.filter((category) => category.kind === 'EXPENSE' && !used.has(category.id));
}

export function BudgetStatus({ budget }: { budget: Budget }) {
  const { label, text } = STATUS[budget.status];
  return <T weight="bold" color={text} style={{ flex: 1 }}>{budget.remainingAmount === 0 ? 'Pas habis' : label}, {budget.percentage}%</T>;
}

/** Nama kategori, sisa, dan batang pemakaian satu anggaran. */
export function BudgetProgress({ budget }: { budget: Budget }) {
  const money = useMoney();
  const { bar, text } = STATUS[budget.status];
  return (
    <View>
      <View style={styles.head}>
        <T weight="bold" style={{ flexShrink: 1 }}>{budget.category.name}</T>
        <T weight="bold" color={text} money>{budget.remainingAmount < 0 ? 'Lewat' : 'Sisa'} {money(Math.abs(budget.remainingAmount))}</T>
      </View>
      <Bar share={budget.percentage / 100} color={bar} />
      <T size={14} color={colors.muted} money>{money(budget.spentAmount)} dari {money(budget.limitAmount)}</T>
    </View>
  );
}

export function Bar({ share, color }: { share: number; color: string }) {
  return (
    <View style={styles.track}>
      <View style={{ width: `${Math.min(1, share) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: color }} />
    </View>
  );
}

/** Anggaran satu bulan. Yang tidak muat ada di layar Anggaran. */
export function BudgetPanel({ budgets, month, limit = budgets.length }: { budgets: Budget[]; month: string; limit?: number }) {
  const openAll = () => open({ pathname: '/budgets', params: { month } });
  return (
    <Panel testID="budget-panel" title="Anggaran" action={<TextLink testID="budgets-link" label="Atur" onPress={openAll} />}>
      {budgets.length === 0 ? <T color={colors.muted}>Belum ada batas belanja untuk {monthLabel(month)}.</T> : null}
      <View style={{ gap: 14 }}>
        {sortBudgets(budgets).slice(0, limit).map((budget) => <BudgetProgress key={budget.id} budget={budget} />)}
      </View>
      {budgets.length > limit ? <TextLink label={`${budgets.length - limit} anggaran lain`} onPress={openAll} /> : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.line, marginVertical: 6, overflow: 'hidden' },
});
