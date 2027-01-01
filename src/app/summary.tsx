import { Download } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel } from '@/components/panel';
import { Balance, T } from '@/components/text';
import { BudgetPanel } from '@/features/budgets';
import { CashflowChart, SpendingDonut } from '@/features/charts';
import { MonthScreen } from '@/features/month-screen';
import { open } from '@/lib/nav';
import type { Dashboard } from '@/lib/types';
import { colors } from '@/theme';

export default function SummaryScreen() {
  const { month } = useLocalSearchParams<{ month?: string }>();
  return <MonthScreen back title="Ringkasan" month={month} testID="summary-page">{(data) => <Summary data={data} />}</MonthScreen>;
}

function Summary({ data: { month, cashflow, dailyTrend, spendingByCategory, budgets } }: { data: Dashboard }) {
  const totals = [
    { label: 'Masuk', color: colors.mint, value: cashflow.totalIncome },
    { label: 'Keluar', color: colors.coral, value: cashflow.totalExpense },
    { label: 'Selisih', color: cashflow.netCashflow < 0 ? colors.coral : colors.yellow, value: cashflow.netCashflow, signed: true },
  ];
  return (
    <>
      <Panel title="Arus kas harian" testID="summary-cashflow">
        <View style={{ gap: 4, marginBottom: 16 }}>
          {totals.map(({ label, ...amount }) => (
            <View key={label} style={styles.total}>
              <T color={colors.muted}>{label}</T>
              <Balance weight="bold" {...amount} testID={`summary-${label.toLowerCase()}`} />
            </View>
          ))}
        </View>
        <CashflowChart key={month} month={month} trend={dailyTrend} />
        <T size={14} color={colors.muted} style={{ marginTop: 12 }}>Transfer antar dompet tidak dihitung.</T>
      </Panel>
      <Panel title="Uang keluar per kategori" testID="summary-spending"><SpendingDonut items={spendingByCategory} month={month} /></Panel>
      <BudgetPanel budgets={budgets} month={month} />
      <Button testID="open-export-btn" label="Unduh laporan" icon={Download} onPress={() => open({ pathname: '/export', params: { month } })} />
    </>
  );
}

const styles = StyleSheet.create({ total: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 } });
