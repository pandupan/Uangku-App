import { useLocalSearchParams } from 'expo-router';
import { Archive, Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';

import { Button, ButtonRow, TextLink } from '@/components/button';
import { EmptyState, Loading, Notice } from '@/components/feedback';
import { Panel } from '@/components/panel';
import { goBack, Screen } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { Balance, T } from '@/components/text';
import { TransactionRow } from '@/features/transaction-row';
import { WalletCard } from '@/features/wallet-form';
import { api } from '@/lib/api';
import { open, openTransactions } from '@/lib/nav';
import { errorText, refreshAll, useApp, useSave, useTransactionPages, useWallets } from '@/lib/queries';
import type { Wallet } from '@/lib/types';
import { WALLET_TYPES } from '@/lib/wallet-logos';
import { colors } from '@/theme';

const LATEST = 20;

export default function WalletScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId, wallets } = useApp();
  const list = useWallets();
  const { data, error } = useTransactionPages(`walletId=${encodeURIComponent(id)}`);
  const transactions = data?.pages[0].transactions;
  const active = wallets.find((item) => item.id === id);
  const wallet = active ?? list.data?.archivedWallets?.find((item) => item.id === id);
  if (!wallet) {
    return (
      <Screen back title="Dompet">
        {list.data || list.error ? <EmptyState testID="wallet-not-found" title="Dompet ini tidak ada" text="Mungkin sudah dihapus."><Button tone="primary" label="Kembali" onPress={goBack} /></EmptyState> : <Loading />}
      </Screen>
    );
  }
  return (
    <Screen back title={wallet.name} testID="wallet-detail-page">
      <WalletCard color={wallet.color} icon={wallet.icon} type={wallet.type}>
        <T color={colors.soft}>{WALLET_TYPES[wallet.type].label}</T>
        {active ? <Balance weight="display" size={24} fit value={active.balance} testID={`wallet-balance-${id}`} /> : <T weight="display" size={22}>Diarsipkan</T>}
      </WalletCard>
      {active ? null : <Restore id={id} />}
      {active?.userId === userId && transactions ? <Actions wallet={active} used={transactions.length > 0} /> : null}
      <Panel title="Catatan terakhir" action={transactions?.length ? <TextLink testID="wallet-all-transactions" label="Semua" onPress={() => openTransactions({ walletId: id, month: 'ALL' })} /> : null}>
        <Notice text={errorText(error)} />
        {transactions ? null : error ? null : <Loading />}
        {transactions?.length === 0 ? <T color={colors.muted}>Belum ada catatan di dompet ini.</T> : null}
        {transactions?.slice(0, LATEST).map((tx) => <TransactionRow key={tx.id} tx={tx} showDate />)}
      </Panel>
    </Screen>
  );
}

function Restore({ id }: { id: string }) {
  const restore = useSave(() => api.patch(`/api/wallets/${id}`, { isArchived: false }));
  return (
    <>
      <Notice tone="info" testID="wallet-archived-notice" text="Dompet ini tidak muncul di daftar dan saldonya tidak dihitung." />
      <Button tone="primary" testID="wallet-restore-btn" label="Pulihkan" loading={restore.isPending} onPress={() => restore.mutate()} />
      <Notice text={errorText(restore.error)} />
    </>
  );
}

/** Server mengarsipkan dompet yang punya catatan, dan menghapus yang belum punya. */
function Actions({ wallet, used }: { wallet: Wallet; used: boolean }) {
  const [removing, setRemoving] = useState(false);
  const verb = used ? 'Arsipkan' : 'Hapus';
  return (
    <ButtonRow>
      <Button fill tone="primary" testID="wallet-edit-btn" label="Ubah" icon={Pencil} onPress={() => open({ pathname: '/wallet-form', params: { id: wallet.id } })} />
      <Button fill testID="wallet-delete-btn" label={verb} icon={used ? Archive : Trash2} onPress={() => setRemoving(true)} />
      {removing ? (
        <ConfirmSheet
          testID="wallet-remove-confirm"
          title={`${verb} ${wallet.name}?`}
          text={[
            used ? 'Dompet ini tidak muncul lagi di daftar dan saldonya tidak dihitung. Catatannya tetap ada.' : 'Belum ada catatan di dompet ini, jadi akan dihapus selamanya.',
            'Transaksi rutin yang memakainya akan berhenti.',
          ]}
          confirmLabel={used ? 'Arsipkan' : 'Hapus dompet'}
          onClose={() => setRemoving(false)}
          onConfirm={async () => {
            const { deleted } = await api.delete<{ deleted: boolean }>(`/api/wallets/${wallet.id}`);
            void refreshAll();
            if (deleted) goBack();
          }}
        />
      ) : null}
    </ButtonRow>
  );
}
