import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice, SkeletonList } from '@/components/feedback';
import { Field, MoneyInput, Select } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { categoryOptions } from '@/features/options';
import { api } from '@/lib/api';
import { currentMonth, groupDigits, monthLabel, parseAmount } from '@/lib/format';
import { errorText, useBudgets, useCategories, useSave } from '@/lib/queries';
import { categoriesFor } from '@/lib/transaction';
import type { Budget } from '@/lib/types';

export default function BudgetScreen() {
  const { id, month = currentMonth() } = useLocalSearchParams<{ id?: string; month?: string }>();
  const { data, error } = useBudgets(month);
  const editing = data?.budgets?.find((b) => b.id === id) ?? null;
  if (id && !editing) return <FormScreen title="Ubah Anggaran">{error ? <Notice tone="error" text={errorText(error)} /> : <SkeletonList count={2} />}</FormScreen>;
  return <BudgetForm editing={editing} month={month} />;
}

function BudgetForm({ editing, month }: { editing: Budget | null; month: string }) {
  const categories = categoriesFor(useCategories(), 'EXPENSE');
  const [chosen, setChosen] = useState(editing?.categoryId ?? '');
  const [limit, setLimit] = useState(editing ? groupDigits(String(editing.limitAmount)) : '');
  const [problem, setProblem] = useState<string | null>(null);
  const categoryId = chosen || (categories[0]?.id ?? '');
  const save = useSave(() => api.post('/api/budgets', { categoryId, month, limitAmount: parseAmount(limit) }));
  const submit = () => {
    let invalid: string | null = null;
    if (!categoryId) invalid = 'Pilih kategori pengeluaran terlebih dahulu.';
    else if (parseAmount(limit) <= 0) invalid = 'Masukkan batas anggaran lebih dari Rp 0.';
    setProblem(invalid);
    if (!invalid) save.mutate(undefined, { onSuccess: goBack });
  };
  return (
    <FormScreen
      back
      title={editing ? 'Ubah Anggaran' : 'Atur Anggaran'}
      text={monthLabel(month)}
      footer={
        <>
          <Notice tone="error" text={problem ?? errorText(save.error)} />
          <Button testID="budget-save" label="Simpan Anggaran" loading={save.isPending} onPress={submit} />
        </>
      }
    >
      <Field label="Kategori Pengeluaran">
        <Select testID="budget-category" title="Pilih Kategori" placeholder="Pilih kategori" disabled={!!editing} value={categoryId} options={categoryOptions(categories)} onChange={setChosen} />
      </Field>
      <Field label="Batas Bulanan" hint="Kategori yang sudah punya anggaran bulan ini akan diperbarui.">
        <MoneyInput testID="budget-limit" large value={limit} onChange={setLimit} />
      </Field>
    </FormScreen>
  );
}
