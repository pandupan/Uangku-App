import { router } from 'expo-router';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, HeartHandshake } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badges';
import { Button } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { EmptyState, Notice, Skeleton } from '@/components/feedback';
import { MonthSwitcher } from '@/components/fields';
import { Avatar, WalletIcon } from '@/components/icons';
import { TabScreen } from '@/components/screen';
import { T } from '@/components/text';
import { BudgetProgress } from '@/features/budget-progress';
import { CategoryDonut } from '@/features/category-donut';
import { TransactionRow } from '@/features/transaction-row';
import { TransactionSheet } from '@/features/transaction-sheet';
import { TrendChart } from '@/features/trend-chart';
import { VerifyEmail } from '@/features/verify-email';
import { currentMonth, rupiah } from '@/lib/format';
import { errorText, useDashboard } from '@/lib/queries';
import type { Dashboard, Transaction } from '@/lib/types';
import { useRefresh } from '@/lib/use-refresh';
import { colors, sticker } from '@/theme';

const MAX_WALLETS = 4;

export default function Home() {
  const [month, setMonth] = useState(currentMonth);
  const { data, error } = useDashboard(month);
  const refresh = useRefresh();
  const firstName = data?.user.name.split(' ')[0];
  return (
    <TabScreen
      eyebrow="Ringkasan Keuangan"
      title={firstName ? `Halo, ${firstName}!` : 'Halo!'}
      {...refresh}
      trailing={data ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Buka pengaturan" hitSlop={8} onPress={() => router.navigate('/settings')}>
          <Avatar name={data.user.name} image={data.user.image} size={44} />
        </Pressable>
      ) : undefined}
    >
      <MonthSwitcher month={month} onChange={setMonth} />
      <Notice tone="error" text={errorText(error)} />
      {data ? <Summary data={data} /> : error ? null : (
        <>
          <Skeleton height={230} />
          <Skeleton height={110} />
          <Skeleton height={300} />
        </>
      )}
    </TabScreen>
  );
}

function Summary({ data }: { data: Dashboard }) {
  const [verifyHidden, setVerifyHidden] = useState(false);
  const [open, setOpen] = useState<Transaction | null>(null);
  const { cashflow } = data;
  return (
    <>
      {data.user.emailVerified === false && !verifyHidden ? <VerifyEmail email={data.user.email} onDismiss={() => setVerifyHidden(true)} /> : null}
      <BalanceCard data={data} />
      <View style={styles.pair}>
        <Kpi label="Pemasukan" amount={cashflow.totalIncome} color={colors.mint} icon={ArrowDownLeft} />
        <Kpi label="Pengeluaran" amount={cashflow.totalExpense} color={colors.orange} icon={ArrowUpRight} />
      </View>
      <Card color={colors.lavender} style={styles.debts}>
        <Debt label="Piutang Belum Lunas" amount={cashflow.unpaidReceivableTotal} color={colors.yellow} />
        <Debt label="Hutang Belum Lunas" amount={cashflow.unpaidDebtTotal} color={colors.white} />
      </Card>

      <Card color={colors.navy} pattern="topo">
        <SectionTitle title="Tren Arus Kas Harian" />
        <TrendChart data={data.dailyTrend} />
      </Card>
      <Card>
        <SectionTitle title="Pengeluaran per Kategori" />
        <CategoryDonut items={data.spendingByCategory} />
      </Card>

      <Card>
        <SectionTitle title="Progres Anggaran" action={<Button compact label="Atur" color={colors.cream} onPress={() => router.navigate('/wallets')} />} />
        {data.budgets.length ? (
          <View style={{ gap: 10 }}>{data.budgets.map((b) => <BudgetProgress key={b.id} budget={b} />)}</View>
        ) : (
          <EmptyState title="Belum ada anggaran bulan ini" text="Tetapkan batas pengeluaran per kategori supaya tetap aman." action={<Button compact label="Buat Anggaran" onPress={() => router.push({ pathname: '/budget', params: { month: data.month } })} />} />
        )}
      </Card>

      <Card>
        <SectionTitle title="Transaksi Terbaru" action={<Button compact label="Lihat Semua" color={colors.cream} onPress={() => router.navigate('/transactions')} />} />
        {data.recentTransactions.length ? (
          <View style={{ gap: 10 }}>{data.recentTransactions.slice(0, 8).map((tx) => <TransactionRow key={tx.id} tx={tx} showDate onPress={setOpen} />)}</View>
        ) : (
          <EmptyState title="Belum ada transaksi" text="Catat manual atau ucapkan lewat Catat Suara." action={<Button compact label="Catat Transaksi Pertama" onPress={() => router.push('/transaction')} />} />
        )}
      </Card>
      <CoupleBanner couple={data.couple} />
      <TransactionSheet tx={open} onClose={() => setOpen(null)} />
    </>
  );
}

function BalanceCard({ data }: { data: Dashboard }) {
  const wallets = data.wallets;
  return (
    <Card color={colors.yellow} pattern="kawung" style={{ gap: 14 }} testID="balance-card">
      <View>
        <T weight="extrabold" size={13} color={colors.ink}>Total Saldo Pribadi</T>
        <T testID="total-balance" weight="display" size={36} money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(data.totalPersonalBalance)}</T>
        <T weight="bold" size={12.5} color="#2F2B20" money>Arus kas bersih bulan ini: {rupiah(data.cashflow.netCashflow)}</T>
      </View>
      <View style={styles.wallets}>
        {wallets.slice(0, MAX_WALLETS).map((w) => (
          <Pressable key={w.id} accessibilityRole="button" accessibilityLabel={`${w.name}, ${rupiah(w.balance)}`} onPress={() => router.navigate('/wallets')} style={styles.wallet}>
            <WalletIcon icon={w.icon} type={w.type} size="sm" />
            <View style={{ flex: 1 }}>
              <T size={11.5} weight="bold" color="#42404D" numberOfLines={1}>{w.name}</T>
              <T size={12.5} weight="extrabold" money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(w.balance)}</T>
            </View>
          </Pressable>
        ))}
      </View>
      <Button
        compact
        label={wallets.length > MAX_WALLETS ? `Kelola ${wallets.length} Dompet` : wallets.length ? 'Kelola Dompet' : 'Tambah Dompet Pertama'}
        color={colors.ink}
        icon={ArrowRight}
        onPress={() => (wallets.length ? router.navigate('/wallets') : router.push('/wallet'))}
      />
    </Card>
  );
}

function Kpi({ label, amount, color, icon: Icon }: { label: string; amount: number; color: string; icon: typeof ArrowRight }) {
  return (
    <Card color={color} style={styles.kpi}>
      <View style={styles.kpiTop}>
        <T weight="extrabold" size={12.5} color={colors.ink}>{label}</T>
        <Icon size={18} color={colors.ink} strokeWidth={2.6} />
      </View>
      <T weight="display" size={20} money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(amount)}</T>
    </Card>
  );
}

function Debt({ label, amount, color }: { label: string; amount: number; color: string }) {
  return (
    <View style={[styles.debt, { backgroundColor: color }]}>
      <T size={11.5} weight="bold" color={colors.ink}>{label}</T>
      <T weight="display" size={16} money color={colors.ink} adjustsFontSizeToFit numberOfLines={1}>{rupiah(amount)}</T>
    </View>
  );
}

function CoupleBanner({ couple }: { couple: Dashboard['couple'] }) {
  const active = !!couple?.hasActiveSpace;
  const pending = couple?.pendingConfirmationsCount ?? 0;
  return (
    <Card color={active ? colors.plum : colors.navy} pattern={active ? 'dots' : undefined} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={[styles.heart, sticker.sm, { backgroundColor: active ? colors.yellow : colors.lavender }]}><HeartHandshake size={22} color={colors.ink} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <T weight="display" size={18}>{active ? (couple?.spaceName ?? 'Ruang Pasangan') : 'Kelola uang bareng pasangan'}</T>
          {active && couple ? (
            <>
              <T size={13} color={colors.soft} money>Uang bersama {rupiah(couple.totalSharedBalance)}</T>
              <T size={13} color={colors.soft} money>Pengeluaran bersama {rupiah(couple.totalSharedExpense)}</T>
              {couple.netDebtText ? <T size={13} color={colors.soft} money>{couple.netDebtText}</T> : null}
              {pending ? <View style={{ flexDirection: 'row' }}><Badge label={`${pending} Konfirmasi Pelunasan`} color={colors.orange} /></View> : null}
            </>
          ) : <T size={13} color={colors.soft}>Catat patungan atau atur dompet bersama tanpa mencampur dompet pribadi.</T>}
        </View>
      </View>
      <Button label="Buka Ruang Pasangan" color={colors.cream} onPress={() => router.navigate('/couple')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 14 },
  kpi: { flex: 1, gap: 10, padding: 15 },
  kpiTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  debts: { flexDirection: 'row', gap: 10, padding: 12 },
  debt: { flex: 1, padding: 11, borderRadius: 14, borderWidth: 2, borderColor: colors.ink },
  wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wallet: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 14, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white },
  heart: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
