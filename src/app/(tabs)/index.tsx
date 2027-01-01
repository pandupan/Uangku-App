import { ArrowDownLeft, ArrowUpRight, BellRing, Camera, ChevronRight, Eye, EyeOff, HeartHandshake, Mic, Plus, UserPlus, Users, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/brand';
import { Button, ChipGroup, IconButton, TextLink } from '@/components/button';
import { EmptyState } from '@/components/feedback';
import { WalletIcon } from '@/components/icons';
import { Menu, MenuLink, Panel, SectionTitle, StickerCard } from '@/components/panel';
import { Balance, T, useMoney } from '@/components/text';
import { BudgetPanel } from '@/features/budgets';
import { SpendingRow } from '@/features/charts';
import { CoupleView } from '@/features/couple-view';
import { DebtList } from '@/features/debt-list';
import { MonthScreen } from '@/features/month-screen';
import { TransactionRow } from '@/features/transaction-row';
import { VerifyEmail } from '@/features/verify-email';
import { toShares } from '@/lib/charts';
import { monthLabel } from '@/lib/format';
import { open, openForm, openSettle, openTransactions } from '@/lib/nav';
import { useApp } from '@/lib/queries';
import { counterpartyName, isWaitingForMe } from '@/lib/settlement';
import { setPrefs, usePrefs } from '@/lib/store';
import type { Dashboard } from '@/lib/types';
import { colors, sticker } from '@/theme';

const VISIBLE_WALLETS = 4;
const VISIBLE_DEBTS = 3;
const VISIBLE_BUDGETS = 3;
const VISIBLE_CATEGORIES = 3;
const VISIBLE_TRANSACTIONS = 6;

export default function HomeScreen() {
  const { user } = useApp();
  const { balanceHidden } = usePrefs();
  return (
    <MonthScreen
      testID="dashboard-page"
      title={user ? `Halo, ${user.name.split(' ')[0]}` : 'Halo'}
      actions={
        <IconButton
          testID="toggle-balance-btn"
          icon={balanceHidden ? EyeOff : Eye}
          label={balanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
          onPress={() => setPrefs({ balanceHidden: !balanceHidden })}
        />
      }
    >
      {(data) => <Home data={data} />}
    </MonthScreen>
  );
}

function Home({ data }: { data: Dashboard }) {
  const { couple, coupleMode } = useApp();
  const [view, setView] = useState<'me' | 'couple'>('me');
  const activeCouple = coupleMode ? couple : null;
  return (
    <>
      {activeCouple ? (
        <ChipGroup
          fill
          value={view}
          onChange={setView}
          options={[{ value: 'me', label: 'Uangku', testID: 'view-me' }, { value: 'couple', label: 'Berdua', testID: 'view-couple' }]}
        />
      ) : null}
      <Requests data={data} />
      {activeCouple && view === 'couple' ? <CoupleView data={data} couple={activeCouple} /> : <PersonalView data={data} />}
    </>
  );
}

/** Urutannya mengikuti yang paling sering dicari: saldo, arus kas, hutang, anggaran, lalu rinciannya. */
function PersonalView({ data }: { data: Dashboard }) {
  const isNew = data.recentTransactions.length === 0;
  return (
    <>
      <VerifyEmail />
      <BalanceCard data={data} />
      <Cashflow data={data} />
      {isNew ? <FirstRecord /> : <UnsettledPanel data={data} />}
      {isNew && data.budgets.length === 0 ? null : <BudgetPanel budgets={data.budgets} month={data.month} limit={VISIBLE_BUDGETS} />}
      {isNew ? null : (
        <>
          <SpendingPanel data={data} />
          <View testID="dashboard-recent">
            <SectionTitle title="Terakhir dicatat" action={<TextLink testID="recent-all-link" label="Semua" onPress={() => openTransactions()} />} />
            {data.recentTransactions.slice(0, VISIBLE_TRANSACTIONS).map((tx) => <TransactionRow key={tx.id} tx={tx} hideable showDate />)}
          </View>
        </>
      )}
      <PeopleLinks friendCount={data.friendCount ?? 0} />
    </>
  );
}

/** Permintaan orang lain yang menunggu jawaban, juga saat Mode Pasangan mati. */
function Requests({ data }: { data: Dashboard }) {
  const { friendRequests } = useApp();
  const money = useMoney();
  const toConfirm = data.unsettledTransactions.filter(isWaitingForMe);
  return (
    <>
      {toConfirm.map((tx) => (
        <RequestRow
          key={tx.id}
          testID={`request-confirm-${tx.id}`}
          icon={BellRing}
          title={`${counterpartyName(tx) ?? 'Seseorang'} bilang sudah bayar`}
          text={`Cek ${money(tx.amount)} untuk ${tx.description}`}
          onPress={() => openSettle(tx, 'CONFIRM')}
        />
      ))}
      {friendRequests > 0 ? (
        <RequestRow testID="request-friends" icon={UserPlus} title={`${friendRequests} permintaan pertemanan`} text="Terima atau tolak" onPress={() => open('/friends')} />
      ) : null}
    </>
  );
}

function RequestRow({ icon: Icon, title, text, onPress, testID }: { icon: LucideIcon; title: string; text: string; onPress: () => void; testID: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.request, pressed && { opacity: 0.7 }]}>
      <View style={styles.requestIcon}><Icon size={20} color={colors.ink} /></View>
      <View style={{ flex: 1 }}>
        <T weight="bold">{title}</T>
        <T size={14} color={colors.soft}>{text}</T>
      </View>
      <ChevronRight size={20} color={colors.muted} />
    </Pressable>
  );
}

function BalanceCard({ data }: { data: Dashboard }) {
  // Dompet Bersama tidak ikut: isinya bukan bagian dari angka di kartu ini.
  const wallets = data.wallets.filter((wallet) => wallet.type !== 'SHARED');
  return (
    <StickerCard color={colors.yellow} pattern="kawung" testID="dashboard-total-balance-card">
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <T weight="semibold" color={colors.ink}>Uangmu sekarang</T>
          <Balance weight="display" size={35} fit color={colors.ink} value={data.totalPersonalBalance} testID="dashboard-total-balance" />
        </View>
        <Logo size={54} />
      </View>
      <View style={styles.wallets}>
        {wallets.slice(0, VISIBLE_WALLETS).map((wallet) => (
          <Pressable
            key={wallet.id}
            testID={`wallet-chip-${wallet.id}`}
            accessibilityRole="button"
            onPress={() => open({ pathname: '/wallet', params: { id: wallet.id } })}
            style={({ pressed }) => [styles.wallet, pressed && { opacity: 0.75 }]}
          >
            <View style={[styles.row, { gap: 8 }]}>
              <WalletIcon icon={wallet.icon} type={wallet.type} size="xs" />
              <T size={14} weight="semibold" color={colors.ink} numberOfLines={1} style={{ flex: 1 }}>{wallet.name}</T>
            </View>
            <Balance weight="bold" fit color={colors.ink} value={wallet.balance} />
          </Pressable>
        ))}
      </View>
      <Pressable testID="dashboard-manage-wallets-link" accessibilityRole="link" onPress={() => open(wallets.length === 0 ? '/wallet-form' : '/wallets')} style={styles.allWallets}>
        <T weight="bold" color={colors.ink}>{wallets.length === 0 ? 'Tambah dompet pertama' : `Semua dompet (${data.wallets.length})`}</T>
        <ChevronRight size={20} color={colors.ink} />
      </Pressable>
    </StickerCard>
  );
}

function Cashflow({ data: { cashflow, month } }: { data: Dashboard }) {
  const flows = [
    { id: 'income', label: 'Masuk', type: 'INCOME', amount: cashflow.totalIncome, color: colors.mint, icon: ArrowDownLeft },
    { id: 'expense', label: 'Keluar', type: 'EXPENSE', amount: cashflow.totalExpense, color: colors.orange, icon: ArrowUpRight },
  ] as const;
  return (
    <View>
      <View style={styles.pair}>
        {flows.map(({ id, label, type, amount, color, icon: Icon }) => (
          <Pressable
            key={id}
            testID={`kpi-card-${id}`}
            accessibilityRole="button"
            onPress={() => openTransactions({ type, month })}
            style={({ pressed }) => [sticker.sm, styles.flow, { backgroundColor: color }, pressed && { transform: [{ translateY: 2 }] }]}
          >
            <View style={styles.row}>
              <T weight="semibold" color={colors.ink} style={{ flex: 1 }}>{label}</T>
              <Icon size={20} color={colors.ink} strokeWidth={2.5} />
            </View>
            <Balance weight="display" size={20} fit color={colors.ink} value={amount} testID={`dashboard-${id}-amount`} />
          </Pressable>
        ))}
      </View>
      <Pressable testID="dashboard-summary-link" accessibilityRole="link" onPress={() => open({ pathname: '/summary', params: { month } })} style={styles.net}>
        <T color={colors.soft} style={{ flex: 1 }}>Selisih {monthLabel(month)}</T>
        <Balance weight="bold" signed color={cashflow.netCashflow < 0 ? colors.coral : colors.yellow} value={cashflow.netCashflow} testID="dashboard-net-amount" />
        <ChevronRight size={20} color={colors.muted} />
      </Pressable>
    </View>
  );
}

function FirstRecord() {
  return (
    <EmptyState testID="dashboard-empty" title="Tadi beli apa?" text="Mulai dari satu catatan kecil. Kopi pagi juga boleh.">
      <Button tone="primary" testID="dashboard-empty-manual-btn" label="Catat yang pertama" icon={Plus} onPress={() => openForm()} />
      <Button testID="dashboard-empty-voice-btn" label="Ucapkan saja" icon={Mic} iconColor={colors.coral} onPress={() => open('/voice')} />
      <Button testID="dashboard-empty-receipt-btn" label="Foto struk" icon={Camera} iconColor={colors.lavender} onPress={() => open('/receipt')} />
    </EmptyState>
  );
}

function UnsettledPanel({ data }: { data: Dashboard }) {
  const totals = [
    { type: 'RECEIVABLE', label: 'Piutang', color: colors.yellow, amount: data.cashflow.unpaidReceivableTotal },
    { type: 'DEBT', label: 'Hutang', color: colors.coral, amount: data.cashflow.unpaidDebtTotal },
  ] as const;
  return (
    <Panel title="Belum lunas" testID="dashboard-debt-card">
      <View style={[styles.pair, { marginBottom: 6 }]}>
        {totals.map(({ type, label, color, amount }) => (
          <Pressable key={type} testID={`kpi-card-${type.toLowerCase()}`} accessibilityRole="button" onPress={() => openTransactions({ type })} style={({ pressed }) => [styles.debtTotal, pressed && { opacity: 0.7 }]}>
            <T size={14} color={colors.soft}>{label}</T>
            <Balance weight="bold" size={16} fit color={color} value={amount} />
          </Pressable>
        ))}
      </View>
      <DebtList debts={data.unsettledTransactions.filter((tx) => !isWaitingForMe(tx))} limit={VISIBLE_DEBTS} />
    </Panel>
  );
}

function SpendingPanel({ data: { spendingByCategory, month } }: { data: Dashboard }) {
  const shares = toShares(spendingByCategory);
  if (shares.length === 0) return null;
  const top = shares.slice(0, VISIBLE_CATEGORIES);
  const rest = shares.slice(VISIBLE_CATEGORIES).reduce((sum, item) => sum + item.share, 0);
  return (
    <Panel
      title="Uang keluar ke mana?"
      testID="dashboard-spending"
      action={<TextLink testID="spending-link" label="Grafik" onPress={() => open({ pathname: '/summary', params: { month } })} />}
    >
      <View style={styles.bar}>
        {top.map((item) => <View key={item.key} style={{ flex: item.share, backgroundColor: item.color }} />)}
        <View style={{ flex: rest, backgroundColor: colors.line }} />
      </View>
      {top.map((item) => (
        <Pressable key={item.key} testID={`dashboard-spending-${item.key}`} disabled={!item.categoryId} onPress={() => openTransactions({ categoryId: item.categoryId!, month })}>
          <SpendingRow item={item} />
        </Pressable>
      ))}
    </Panel>
  );
}

function PeopleLinks({ friendCount }: { friendCount: number }) {
  const { couple, coupleMode, friendRequests } = useApp();
  const links: ReactNode[] = [
    <MenuLink
      key="friends"
      testID="dashboard-open-friends-link"
      icon={Users}
      title="Teman"
      text={friendCount > 0 ? `${friendCount} teman terhubung` : 'Tambah teman supaya hutang tercatat di kedua sisi'}
      badge={friendRequests}
      onPress={() => open('/friends')}
    />,
  ];
  if (coupleMode && !couple) {
    links.push(<MenuLink key="couple" testID="dashboard-open-couple-link" icon={HeartHandshake} title="Undang pasangan" text="Bagi pengeluaran dan punya dompet bersama" onPress={() => open('/couple')} />);
  }
  return <Menu>{links}</Menu>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  request: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 14, backgroundColor: colors.raised },
  requestIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  wallet: { flexBasis: '45%', flexGrow: 1, minWidth: 0, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  allWallets: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 4, marginBottom: -8, alignSelf: 'flex-start' },
  flow: { flex: 1, minWidth: 0, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, gap: 2 },
  net: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 8, paddingHorizontal: 4 },
  debtTotal: { flex: 1, minWidth: 0, borderRadius: 16, backgroundColor: colors.raised, paddingHorizontal: 14, paddingVertical: 10 },
  bar: { flexDirection: 'row', gap: 2, height: 16, borderRadius: 6, overflow: 'hidden', marginBottom: 8 },
});
