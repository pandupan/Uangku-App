import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, ChipGroup } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { AmountInput, Field } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { freeCategories } from '@/features/budgets';
import { api } from '@/lib/api';
import { currentMonth, monthLabel } from '@/lib/format';
import { errorText, useDashboard, useSave } from '@/lib/queries';
import type { Dashboard } from '@/lib/types';

export default function BudgetFormScreen() {
  const { month = currentMonth(), id } = useLocalSearchParams<{ month?: string; id?: string }>();
  const { data, error } = useDashboard(month);
  if (data?.month === month) return <BudgetForm data={data} id={id} />;
  return <FormScreen title="Atur anggaran">{error ? <Notice text={errorText(error)} /> : <Loading />}</FormScreen>;
}

/** Membuat anggaran baru, atau mengubah batas yang sudah ada. */
function BudgetForm({ data, id }: { data: Dashboard; id?: string }) {
  const { month } = data;
  const budget = data.budgets.find((item) => item.id === id);
  const [categoryId, setCategoryId] = useState(budget?.categoryId ?? null);
  const [limitAmount, setLimitAmount] = useState(budget?.limitAmount ?? 0);
  const save = useSave(async () => {
    if (!categoryId) throw new Error('Pilih kategorinya dulu.');
    if (limitAmount === 0) throw new Error('Isi batasnya dulu.');
    await api.post('/api/budgets', { categoryId, limitAmount, month });
  }, goBack);
  /** Pesan salah hilang begitu isiannya diperbaiki. */
  const editing = <V,>(set: (value: V) => void) => (value: V) => {
    set(value);
    if (save.isError) save.reset();
  };
  return (
    <FormScreen
      testID="budget-form"
      title={budget ? `Anggaran ${budget.category.name}` : 'Atur anggaran'}
      dirty={limitAmount !== (budget?.limitAmount ?? 0)}
      locked={save.isPending}
      footer={<><Notice text={errorText(save.error)} testID="budget-form-error" /><Button tone="primary" testID="budget-submit-btn" label="Simpan" loading={save.isPending} onPress={() => save.mutate()} /></>}
    >
      {budget ? null : (
        <Field label="Kategori">
          <ChipGroup value={categoryId} onChange={editing(setCategoryId)} options={freeCategories(data).map(({ id: value, name }) => ({ value, label: name, testID: `budget-category-${value}` }))} />
        </Field>
      )}
      <Field label={`Batas untuk ${monthLabel(month)}`}>
        <AmountInput testID="budget-limit-input" value={limitAmount} onChange={editing(setLimitAmount)} />
      </Field>
    </FormScreen>
  );
}
