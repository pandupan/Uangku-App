import { router } from 'expo-router';
import { Download, Search, SlidersHorizontal } from 'lucide-react-native';
import { useDeferredValue, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, IconButton } from '@/components/button';
import { EmptyState, Notice, SkeletonList } from '@/components/feedback';
import { Field, Input, MonthSwitcher, Select, Toggle } from '@/components/fields';
import { Pattern } from '@/components/pattern';
import { TabHeader } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { TransactionRow } from '@/features/transaction-row';
import { TransactionSheet } from '@/features/transaction-sheet';
import { walletOptions } from '@/features/options';
import { currentMonth, formatDateWithDay, toYmd } from '@/lib/format';
import { errorText, useActiveCouple, useCategories, useTransactions, useUsableWallets } from '@/lib/queries';
import type { Transaction, TransactionType } from '@/lib/types';
import { useRefresh } from '@/lib/use-refresh';
import { colors, GUTTER } from '@/theme';

type Filter = 'ALL' | TransactionType | 'UNPAID';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'ALL', label: 'Semua' },
  { id: 'EXPENSE', label: 'Pengeluaran' },
  { id: 'INCOME', label: 'Pemasukan' },
  { id: 'TRANSFER', label: 'Transfer' },
  { id: 'DEBT', label: 'Hutang' },
  { id: 'RECEIVABLE', label: 'Piutang' },
  { id: 'UNPAID', label: 'Belum Lunas' },
];

function groupByDay(items: Transaction[]) {
  const days = new Map<string, Transaction[]>();
  for (const tx of items) {
    const day = toYmd(tx.date);
    days.set(day, [...(days.get(day) ?? []), tx]);
  }
  return [...days].map(([day, data]) => ({ day, data }));
}

export default function Transactions() {
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState(currentMonth);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [coupleOnly, setCoupleOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [open, setOpen] = useState<Transaction | null>(null);
  const wallets = useUsableWallets();
  const categories = useCategories();
  const couple = useActiveCouple();
  const needle = useDeferredValue(search.trim());

  const params = new URLSearchParams({ limit: '100' });
  if (month !== 'ALL') params.set('month', month);
  if (filter === 'UNPAID') params.set('debtStatus', 'UNPAID');
  else if (filter !== 'ALL') params.set('type', filter);
  if (walletId) params.set('walletId', walletId);
  if (categoryId) params.set('categoryId', categoryId);
  if (coupleOnly) params.set('coupleOnly', 'true');
  if (needle) params.set('search', needle);

  const { data, error, isPending } = useTransactions(params.toString());
  const refresh = useRefresh();
  const sections = useMemo(() => groupByDay(data?.transactions ?? []), [data]);
  const extraFilters = [walletId, categoryId, coupleOnly].filter(Boolean).length;
  const resetExtras = () => {
    setWalletId('');
    setCategoryId('');
    setCoupleOnly(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Pattern name="plus" />
      <SectionList
        sections={sections}
        keyExtractor={(tx) => tx.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: GUTTER, paddingBottom: 110 }}
        refreshControl={<RefreshControl {...refresh} progressViewOffset={insets.top} colors={[colors.ink]} progressBackgroundColor={colors.yellow} />}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <TabHeader
              eyebrow="Arus Kas, Hutang & Piutang"
              title="Transaksi"
              trailing={<IconButton icon={Download} label="Ekspor data" color={colors.card} onPress={() => router.push({ pathname: '/export', params: { month: month === 'ALL' ? currentMonth() : month } })} />}
            />
            <MonthSwitcher month={month} onChange={setMonth} allowAll />
            <Input testID="transaction-search" icon={Search} value={search} onChangeText={setSearch} placeholder="Cari deskripsi atau nama kontak" returnKeyType="search" autoCorrect={false} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: -GUTTER }}>
              <IconButton icon={SlidersHorizontal} label={extraFilters ? `Filter lain, ${extraFilters} aktif` : 'Filter lain'} color={extraFilters ? colors.yellow : colors.card} iconColor={extraFilters ? colors.ink : colors.cream} onPress={() => setFiltersOpen(true)} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: GUTTER, paddingVertical: 3 }}>
                {FILTERS.map((f) => <Chip key={f.id} testID={`filter-${f.id}`} label={f.label} selected={f.id === filter} onPress={() => setFilter(f.id)} />)}
              </ScrollView>
            </View>
            <Notice tone="error" text={errorText(error)} />
          </View>
        }
        renderSectionHeader={({ section }) => <T weight="bold" size={13} color={colors.muted} style={{ marginTop: 20, marginBottom: 8 }}>{formatDateWithDay(section.day)}</T>}
        renderItem={({ item }) => <View style={{ marginBottom: 10 }}><TransactionRow tx={item} onPress={setOpen} /></View>}
        ListEmptyComponent={
          <View style={{ marginTop: 20 }}>
            {isPending ? <SkeletonList /> : error ? null : (
              <EmptyState title="Belum ada transaksi" text="Tidak ada transaksi yang cocok dengan bulan dan filter ini." action={<Button compact label="Catat Transaksi" onPress={() => router.push('/transaction')} />} />
            )}
          </View>
        }
        ListFooterComponent={data?.transactions.length === 100 ? <T size={12} color={colors.muted} center>Menampilkan 100 transaksi terbaru. Persempit dengan bulan atau pencarian.</T> : undefined}
      />

      <Sheet open={filtersOpen} title="Filter Transaksi" onClose={() => setFiltersOpen(false)}>
        <View style={{ gap: 16 }}>
          <Field label="Dompet">
            <Select title="Pilih Dompet" value={walletId} onChange={setWalletId} options={[{ value: '', label: 'Semua Dompet' }, ...walletOptions(wallets)]} />
          </Field>
          <Field label="Kategori">
            <Select title="Pilih Kategori" value={categoryId} onChange={setCategoryId} options={[{ value: '', label: 'Semua Kategori' }, ...categories.map((c) => ({ value: c.id, label: c.name, subtitle: c.kind === 'INCOME' ? 'Pemasukan' : 'Pengeluaran', dot: c.color }))]} />
          </Field>
          {couple ? <Toggle label="Hanya transaksi bersama" value={coupleOnly} onChange={setCoupleOnly} /> : null}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button label="Hapus Filter" color={colors.cream} disabled={!extraFilters} style={{ flex: 1 }} onPress={resetExtras} />
            <Button label="Tampilkan" style={{ flex: 1 }} onPress={() => setFiltersOpen(false)} />
          </View>
        </View>
      </Sheet>
      <TransactionSheet tx={open} onClose={() => setOpen(null)} />
    </View>
  );
}
