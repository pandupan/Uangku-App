import { router } from 'expo-router';
import { Archive, ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badges';
import { Button, Chip, IconButton } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { EmptyState, Notice, SkeletonList } from '@/components/feedback';
import { MonthSwitcher, Toggle } from '@/components/fields';
import { CategoryIcon, WalletIcon } from '@/components/icons';
import { TabScreen } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { T } from '@/components/text';
import { BudgetProgress } from '@/features/budget-progress';
import { api } from '@/lib/api';
import { currentMonth, monthLabel, rupiah } from '@/lib/format';
import { errorText, useActiveCouple, useBudgets, useCategories, useSave, useUserId, useWallets } from '@/lib/queries';
import type { CategoryKind, Wallet } from '@/lib/types';
import { useRefresh } from '@/lib/use-refresh';
import { walletTypeInfo } from '@/lib/wallet-brands';
import { colors } from '@/theme';

type Removal = { path: string; title: string; text: string; action: string };

export default function Wallets() {
  const userId = useUserId();
  const { data, error, isPending } = useWallets();
  const refresh = useRefresh();
  const [removal, setRemoval] = useState<Removal | null>(null);
  const remove = useSave((path: string) => api.delete(path));
  const close = () => {
    setRemoval(null);
    remove.reset();
  };

  const all = [...(data?.wallets ?? []), ...(data?.partnerSharedWallets ?? [])];
  const wallets = [...new Map(all.map((w) => [w.id, w])).values()].filter((w) => !w.isArchived);
  const total = wallets.filter((w) => w.userId === userId && w.type !== 'SHARED').reduce((sum, w) => sum + w.balance, 0);

  return (
    <TabScreen eyebrow="Dompet, Anggaran, Kategori" title="Dompet" {...refresh}>
      <Notice tone="error" text={errorText(error)} />
      <Card color={colors.yellow} pattern="kawung" style={{ gap: 14 }}>
        <View>
          <T weight="extrabold" size={13} color={colors.ink}>Total Saldo Pribadi</T>
          <T weight="display" size={32} money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(total)}</T>
        </View>
        <View style={styles.actions}>
          <Button testID="wallet-add" label="Tambah" icon={Plus} color={colors.cream} style={{ flex: 1 }} onPress={() => router.push('/wallet')} />
          <Button testID="wallet-transfer" label="Transfer" icon={ArrowLeftRight} color={colors.lavenderSoft} style={{ flex: 1 }} disabled={wallets.length < 2} onPress={() => router.push('/transfer')} />
        </View>
      </Card>

      {isPending ? <SkeletonList count={3} height={96} /> : null}
      <View style={{ gap: 14 }}>
        {wallets.map((w) => (
          <WalletCard
            key={w.id}
            wallet={w}
            mine={w.userId === userId}
            onArchive={() => setRemoval({
              path: `/api/wallets/${w.id}`,
              title: `Arsipkan ${w.name}?`,
              text: 'Dompet hilang dari daftar dan saldonya tidak lagi dihitung. Riwayat transaksi yang sudah tercatat tetap tersimpan.',
              action: 'Arsipkan',
            })}
          />
        ))}
      </View>

      <Budgets onRemove={setRemoval} />
      <Categories onRemove={setRemoval} />

      <ConfirmSheet
        open={!!removal}
        title={removal?.title ?? ''}
        onClose={close}
        actions={
          <>
            <Button label="Batal" color={colors.cream} disabled={remove.isPending} style={{ flex: 1 }} onPress={close} />
            <Button testID="confirm-remove" label={removal?.action ?? ''} color={colors.orange} loading={remove.isPending} style={{ flex: 1 }} onPress={() => removal && remove.mutate(removal.path, { onSuccess: close })} />
          </>
        }
      >
        <T color={colors.soft}>{removal?.text}</T>
        <Notice tone="error" text={errorText(remove.error)} />
      </ConfirmSheet>
    </TabScreen>
  );
}

function WalletCard({ wallet, mine, onArchive }: { wallet: Wallet; mine: boolean; onArchive: () => void }) {
  const couple = useActiveCouple();
  const info = walletTypeInfo(wallet.type);
  const share = useSave((next: boolean) => api.patch(`/api/wallets/${wallet.id}`, { isSharedWithPartner: next }));
  const owner = wallet.type === 'SHARED' ? 'Dompet Bersama' : mine ? null : `Dibagikan oleh ${wallet.user?.name ?? 'pasangan'}`;
  return (
    <Card style={styles.wallet} testID={`wallet-${wallet.id}`}>
      <View style={[styles.strip, { backgroundColor: wallet.color || info.accent }]} />
      <View style={styles.row}>
        <WalletIcon icon={wallet.icon} type={wallet.type} size="lg" />
        <View style={{ flex: 1 }}>
          <T weight="bold" size={14} numberOfLines={1}>{wallet.name}</T>
          <T weight="display" size={20} money color={wallet.balance < 0 ? colors.warningText : colors.cream} adjustsFontSizeToFit numberOfLines={1}>{rupiah(wallet.balance)}</T>
        </View>
        {mine ? (
          <>
            <IconButton icon={Pencil} label={`Ubah ${wallet.name}`} onPress={() => router.push({ pathname: '/wallet', params: { id: wallet.id } })} />
            <IconButton icon={Archive} label={`Arsipkan ${wallet.name}`} onPress={onArchive} />
          </>
        ) : <Badge label={info.label} color={info.accent} />}
      </View>
      {owner ? <T size={12.5} color={colors.lavenderSoft}>{owner}</T> : null}
      {!owner && couple ? (
        <Toggle
          label="Bagikan ke Pasangan"
          value={share.isPending ? !!share.variables : wallet.isSharedWithPartner}
          disabled={share.isPending}
          onChange={(next) => share.mutate(next)}
        />
      ) : null}
      <Notice tone="error" text={errorText(share.error)} />
    </Card>
  );
}

function Budgets({ onRemove }: { onRemove: (r: Removal) => void }) {
  const [month, setMonth] = useState(currentMonth);
  const { data, error, isPending } = useBudgets(month);
  const budgets = data?.budgets ?? [];
  const add = () => router.push({ pathname: '/budget', params: { month } });
  return (
    <Card style={{ gap: 14 }}>
      <SectionTitle title="Anggaran Bulanan" action={<Button testID="budget-add" compact label="Atur" icon={Plus} onPress={add} />} />
      <MonthSwitcher month={month} onChange={setMonth} />
      <Notice tone="error" text={errorText(error)} />
      {isPending ? <SkeletonList count={2} /> : null}
      {budgets.map((b) => (
        <BudgetProgress
          key={b.id}
          budget={b}
          actions={
            <>
              <IconButton icon={Pencil} label={`Ubah anggaran ${b.category.name}`} color={colors.card} onPress={() => router.push({ pathname: '/budget', params: { month, id: b.id } })} />
              <IconButton
                icon={Trash2}
                label={`Hapus anggaran ${b.category.name}`}
                color={colors.card}
                onPress={() => onRemove({ path: `/api/budgets/${b.id}`, title: 'Hapus anggaran?', text: `Batas ${b.category.name} untuk ${monthLabel(month)} dihapus. Transaksinya tetap ada.`, action: 'Hapus' })}
              />
            </>
          }
        />
      ))}
      {data && budgets.length === 0 ? <EmptyState title="Belum ada anggaran" text="Tetapkan batas bulanan per kategori untuk memantau pengeluaranmu." /> : null}
    </Card>
  );
}

const KINDS: { id: CategoryKind; label: string }[] = [
  { id: 'EXPENSE', label: 'Pengeluaran' },
  { id: 'INCOME', label: 'Pemasukan' },
];

function Categories({ onRemove }: { onRemove: (r: Removal) => void }) {
  const [kind, setKind] = useState<CategoryKind>('EXPENSE');
  const categories = useCategories().filter((c) => c.kind === kind);
  return (
    <Card style={{ gap: 14 }}>
      <SectionTitle title="Kategori" text="Ketuk kategori buatanmu untuk menghapusnya" action={<Button testID="category-add" compact label="Tambah" icon={Plus} onPress={() => router.push({ pathname: '/category', params: { kind } })} />} />
      <Wrap>{KINDS.map((k) => <Chip key={k.id} label={k.label} selected={k.id === kind} onPress={() => setKind(k.id)} />)}</Wrap>
      <Wrap>
        {categories.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole={c.isDefault ? undefined : 'button'}
            accessibilityLabel={c.isDefault ? c.name : `Hapus kategori ${c.name}`}
            disabled={c.isDefault}
            onPress={() => onRemove({ path: `/api/categories/${c.id}`, title: `Hapus kategori ${c.name}?`, text: 'Transaksi lama menjadi tanpa kategori dan anggaran untuk kategori ini ikut terhapus.', action: 'Hapus' })}
            style={styles.category}
          >
            <CategoryIcon name={c.icon} color={c.color} size={28} />
            <T weight="bold" size={13}>{c.name}</T>
            {c.isDefault ? null : <Trash2 size={14} color={colors.muted} />}
          </Pressable>
        ))}
      </Wrap>
    </Card>
  );
}

const Wrap = ({ children }: { children: ReactNode }) => <View style={styles.wrap}>{children}</View>;

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 12 },
  wallet: { gap: 10, paddingTop: 22 },
  strip: { position: 'absolute', top: 0, left: 0, right: 0, height: 9, borderTopLeftRadius: 21, borderTopRightRadius: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 7, paddingRight: 12, borderRadius: 16, backgroundColor: colors.canvas, borderWidth: 2, borderColor: colors.ink },
});
