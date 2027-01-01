import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Loading, Notice } from '@/components/feedback';
import { FormScreen, goBack } from '@/components/screen';
import { TransactionFormScreen } from '@/features/transaction-form';
import { api } from '@/lib/api';
import { announceSaved } from '@/lib/nav';
import { errorText, useApp, useSave, useTransaction } from '@/lib/queries';
import { getPrefs, setPrefs } from '@/lib/store';
import { buildPayload, newForm, toForm, type FormContext, type SplitChoice } from '@/lib/transaction-form';
import type { Transaction, TransactionType } from '@/lib/types';

type Params = { id?: string; type?: TransactionType; split?: SplitChoice; counterpartyUserId?: string; counterpartyName?: string };

/** Mencatat yang baru, atau mengubah catatan bila `id` diisi. */
export default function TransactionScreen() {
  const { id, ...defaults } = useLocalSearchParams<Params>();
  const { user } = useApp();
  const { data, error } = useTransaction(id);
  if (user && (!id || data)) return <Editor editing={data?.transaction ?? null} defaults={defaults} />;
  return <FormScreen title={id ? 'Ubah catatan' : 'Catat'}>{error ? <Notice text={errorText(error)} /> : <Loading />}</FormScreen>;
}

function Editor({ editing, defaults }: { editing: Transaction | null; defaults: Omit<Params, 'id'> }) {
  const { wallets, categories, couple } = useApp();
  const context: FormContext = { wallets, categories, couple, editing };
  const [initial] = useState(() => (editing ? toForm(editing) : newForm(defaults)));
  const save = useSave(
    (payload: ReturnType<typeof buildPayload>) => (editing ? api.patch(`/api/transactions/${editing.id}`, payload) : api.post('/api/transactions', payload)),
    (_, { type, walletId, date }) => {
      if (walletId && !editing) setPrefs({ lastWallet: { ...getPrefs().lastWallet, [type]: walletId } });
      goBack();
      announceSaved([date]);
    },
  );
  return <TransactionFormScreen initial={initial} context={context} mode={editing ? 'edit' : 'new'} saving={save.isPending} error={errorText(save.error)} onSave={(form) => save.mutate(buildPayload(form, context))} />;
}
