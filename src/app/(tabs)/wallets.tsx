import { ArrowLeftRight, PiggyBank, Plus, Repeat, Tag } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Loading } from '@/components/feedback';
import { WalletIcon } from '@/components/icons';
import { Line, Menu, MenuLink, Panel, StickerCard } from '@/components/panel';
import { Screen } from '@/components/screen';
import { Balance, T } from '@/components/text';
import { open, openForm } from '@/lib/nav';
import { useApp, useWallets } from '@/lib/queries';
import type { Wallet } from '@/lib/types';
import { WALLET_TYPES } from '@/lib/wallet-logos';
import { colors } from '@/theme';

export default function WalletsScreen() {
  const { user, userId, wallets, couple, coupleMode } = useApp();
  const { data } = useWallets();
  const partnerName = coupleMode ? couple?.partnerName : null;
  const total = wallets.filter((wallet) => wallet.userId === userId && wallet.type !== 'SHARED').reduce((sum, wallet) => sum + wallet.balance, 0);
  const archived = data?.archivedWallets ?? [];
  return (
    <Screen title="Dompet" testID="wallets-page">
      <StickerCard color={colors.yellow} pattern="kawung">
        <T weight="bold" color={colors.ink}>Semua uang pribadimu</T>
        <Balance weight="display" size={30} fit color={colors.ink} value={total} testID="wallets-total" />
        <View style={{ height: 14 }} />
        <ButtonRow>
          {wallets.length > 1 ? <Button fill tone="lavender" testID="wallets-transfer-btn" label="Transfer" icon={ArrowLeftRight} onPress={() => openForm({ type: 'TRANSFER' })} /> : null}
          <Button fill tone="white" testID="wallets-add-btn" label="Tambah" icon={Plus} disabled={!user} onPress={() => open('/wallet-form')} />
        </ButtonRow>
      </StickerCard>

      {user ? (
        <View style={{ gap: 10 }} testID="wallets-grid">
          {wallets.map((wallet) => (
            <WalletRow key={wallet.id} wallet={wallet} sharing={partnerName && wallet.isSharedWithPartner && wallet.type !== 'SHARED' ? `Dibagikan ke ${partnerName}` : null} />
          ))}
          {partnerName ? data?.partnerSharedWallets?.map((wallet) => <WalletRow key={wallet.id} wallet={wallet} sharing={`Dibagikan oleh ${partnerName}`} locked />) : null}
        </View>
      ) : (
        <Loading />
      )}

      <Menu>
        <MenuLink testID="wallets-menu-budgets" icon={PiggyBank} title="Anggaran bulanan" text="Batas belanja per kategori" onPress={() => open('/budgets')} />
        <Line />
        <MenuLink testID="wallets-menu-categories" icon={Tag} title="Kategori" text="Tambah, ubah, atau hapus kategori" onPress={() => open('/categories')} />
        <Line />
        <MenuLink testID="wallets-menu-recurring" icon={Repeat} title="Transaksi rutin" text="Gaji dan tagihan tercatat sendiri" onPress={() => open('/recurring')} />
      </Menu>

      {archived.length > 0 ? (
        <Panel title="Diarsipkan" testID="wallets-archived" style={{ gap: 4 }}>
          {archived.map((wallet) => <WalletRow key={wallet.id} wallet={wallet} plain />)}
        </Panel>
      ) : null}
    </Screen>
  );
}

type RowProps = { wallet: Wallet; /** Keterangan berbagi, hanya selama Mode Pasangan menyala. */ sharing?: string | null; /** Milik pasangan, jadi tidak bisa dibuka. */ locked?: boolean; plain?: boolean };

function WalletRow({ wallet, sharing, locked, plain }: RowProps) {
  return (
    <Pressable
      testID={`wallet-card-${wallet.id}`}
      accessibilityRole="button"
      disabled={locked}
      onPress={() => open({ pathname: '/wallet', params: { id: wallet.id } })}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, borderRadius: 20 },
        plain ? { paddingVertical: 6 } : { padding: 14, backgroundColor: pressed ? colors.raised : colors.card },
      ]}
    >
      <WalletIcon icon={wallet.icon} type={wallet.type} size="lg" />
      <View style={{ flex: 1 }}>
        <T weight="bold" numberOfLines={2}>{wallet.name}</T>
        <T size={14} color={colors.muted}>{WALLET_TYPES[wallet.type].label}</T>
        {sharing ? <T size={14} color={colors.lavenderSoft}>{sharing}</T> : null}
      </View>
      <Balance weight="display" size={17} fit value={wallet.balance} style={{ maxWidth: '45%' }} testID={`wallet-balance-${wallet.id}`} />
    </Pressable>
  );
}
