import { useLocalSearchParams } from 'expo-router';
import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { EmptyState } from '@/components/feedback';
import { Panel } from '@/components/panel';
import { ConfirmSheet } from '@/components/sheet';
import { T } from '@/components/text';
import { BudgetProgress, BudgetStatus, freeCategories, sortBudgets } from '@/features/budgets';
import { MonthScreen } from '@/features/month-screen';
import { api } from '@/lib/api';
import { monthLabel } from '@/lib/format';
import { open } from '@/lib/nav';
import { refreshAll } from '@/lib/queries';
import type { Budget, Dashboard } from '@/lib/types';
import { colors } from '@/theme';

export default function BudgetsScreen() {
  const { month } = useLocalSearchParams<{ month?: string }>();
  return <MonthScreen back title="Anggaran" month={month} testID="budgets-page">{(data) => <Budgets data={data} />}</MonthScreen>;
}

function Budgets({ data }: { data: Dashboard }) {
  const { budgets, month } = data;
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const edit = (id?: string) => open({ pathname: '/budget-form', params: { month, id } });
  return (
    <>
      {budgets.length === 0 ? <EmptyState testID="budgets-empty" title="Belum ada anggaran" text={`Pilih kategori, lalu tentukan batasnya untuk ${monthLabel(month)}.`} /> : null}
      {sortBudgets(budgets).map((budget) => (
        <Panel key={budget.id} testID={`budget-card-${budget.id}`}>
          <BudgetProgress budget={budget} />
          <View style={styles.actions}>
            <BudgetStatus budget={budget} />
            <IconButton testID={`budget-edit-${budget.id}`} icon={Pencil} label={`Ubah anggaran ${budget.category.name}`} background="transparent" onPress={() => edit(budget.id)} />
            <IconButton testID={`budget-delete-${budget.id}`} icon={Trash2} label={`Hapus anggaran ${budget.category.name}`} background="transparent" color={colors.coral} onPress={() => setDeleting(budget)} />
          </View>
        </Panel>
      ))}
      {freeCategories(data).length > 0 ? (
        <Button tone="primary" testID="budgets-add-btn" label="Atur anggaran" icon={Plus} onPress={() => edit()} />
      ) : (
        <T color={colors.muted} center>Semua kategori sudah punya anggaran.</T>
      )}
      {deleting ? (
        <ConfirmSheet
          testID="budget-delete-confirm-btn"
          title={`Hapus anggaran ${deleting.category.name}?`}
          text={[`Hanya batas untuk ${monthLabel(deleting.month)} yang dihapus. Catatanmu tetap ada.`]}
          confirmLabel="Hapus"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api.delete(`/api/budgets/${deleting.id}`);
            void refreshAll();
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12, paddingTop: 6, borderTopWidth: 1, borderColor: colors.line },
});
