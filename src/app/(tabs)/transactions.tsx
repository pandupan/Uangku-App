import { Download, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, ChipGroup, IconButton, TextLink } from '@/components/button';
import { EmptyState, Loading, Notice } from '@/components/feedback';
import { Input, MonthPicker } from '@/components/fields';
import { CountBadge, Panel } from '@/components/panel';
import { Pattern } from '@/components/pattern';
import { PageHeader, StatusBarShade, TAB_SPACE } from '@/components/screen';
import { T } from '@/components/text';
import { categoryLabel, FilterSheet } from '@/features/filter-sheet';
import { TransactionRow } from '@/features/transaction-row';
import { createFilters, SHEET_FILTERS, toQuery, type Filters } from '@/lib/filters';
import { dayLabel, rupiah, toYmd } from '@/lib/format';
import { DEBT_STATUS } from '@/lib/labels';
import { filterStore, open, openForm } from '@/lib/nav';
import { errorText, useApp, useFriends, useRefresh, useTransactionPages } from '@/lib/queries';
import type { Transaction, TransactionTotals } from '@/lib/types';
import { colors, GUTTER } from '@/theme';

const SEARCH_DELAY_MS = 300;

/** "UNPAID" bukan jenis catatan, tetapi paling sering dicari bersama jenis. */
const TYPE_CHIPS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'EXPENSE', label: 'Keluar' },
  { value: 'INCOME', label: 'Masuk' },
  { value: 'UNPAID', label: 'Belum lunas' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'RECEIVABLE', label: 'Piutang' },
  { value: 'DEBT', label: 'Hutang' },
] as const;
type TypeChip = (typeof TYPE_CHIPS)[number]['value'];

const setFilters = (changes: Partial<Filters>) => filterStore.set({ ...filterStore.get(), ...changes });
const resetFilters = () => filterStore.set(createFilters());

function groupByDay(transactions: Transaction[]) {
  const days: { day: string; data: Transaction[] }[] = [];
  for (const tx of transactions) {
    const day = toYmd(tx.date);
    if (days.at(-1)?.day === day) days.at(-1)!.data.push(tx);
    else days.push({ day, data: [tx] });
  }
  return days;
}

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const filters = filterStore.useValue();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { refreshing, onRefresh } = useRefresh();
  const list = useTransactionPages(toQuery(filters));
  const transactions = list.data?.pages.flatMap((page) => page.transactions) ?? [];
  const totals = list.data?.pages[0].totals;
  const chip: TypeChip = filters.type || (filters.debtStatus === 'UNPAID' ? 'UNPAID' : 'ALL');
  // "Belum lunas" sudah terlihat menyala di deretan jenis.
  const active = SHEET_FILTERS.filter((name) => filters[name] && !(name === 'debtStatus' && chip === 'UNPAID'));
  const filtered = toQuery(filters) !== toQuery(createFilters());

  const header = (
    <View style={{ gap: 12 }}>
      <PageHeader
        title="Transaksi"
        actions={
          <>
            <MonthPicker allowAll month={filters.month} onChange={(month) => setFilters({ month })} />
            <IconButton testID="open-export-btn" icon={Download} label="Unduh catatan" onPress={() => open({ pathname: '/export', params: { month: filters.month } })} />
          </>
        }
      />
      <View style={styles.row}>
        <SearchField />
        <Button testID="open-filter-btn" label="Saring" icon={SlidersHorizontal} onPress={() => setSheetOpen(true)} />
        {active.length > 0 ? <View style={styles.count}><CountBadge count={active.length} /></View> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.chips} contentContainerStyle={{ paddingHorizontal: GUTTER }}>
        <ChipGroup
          value={chip}
          onChange={(next) => setFilters({ type: next === 'ALL' || next === 'UNPAID' ? '' : next, debtStatus: next === 'UNPAID' ? next : '' })}
          options={TYPE_CHIPS.map((option) => ({ ...option, testID: `filter-pill-${option.value}` }))}
        />
      </ScrollView>
      {active.length > 0 ? <ActiveFilters filters={filters} names={active} /> : null}
      <Notice text={errorText(list.error)} onRetry={() => void list.refetch()} />
      {totals?.count ? <Totals totals={totals} /> : null}
    </View>
  );

  return (
    <View style={{ flex: 1 }} testID="transactions-page">
      <Pattern name="plus" />
      <SectionList
        testID="transactions-list"
        sections={groupByDay(transactions)}
        keyExtractor={(tx) => tx.id}
        renderItem={({ item }) => <TransactionRow tx={item} />}
        renderSectionHeader={({ section }) => <T size={14} weight="semibold" color={colors.soft} style={styles.day}>{dayLabel(section.day)}</T>}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ opacity: list.isPlaceholderData ? 0.5 : 1 }}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: GUTTER, paddingBottom: insets.bottom + TAB_SPACE }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} progressViewOffset={insets.top} colors={[colors.ink]} progressBackgroundColor={colors.yellow} />}
        onEndReachedThreshold={1}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetching && !list.isError) void list.fetchNextPage();
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          list.isPending ? (
            <View style={{ marginTop: 16 }}><Loading height={360} /></View>
          ) : list.isError ? undefined : (
            <EmptyState
              testID="transactions-empty"
              title={filtered ? 'Tidak ada yang cocok' : 'Belum ada catatan'}
              text={filtered ? 'Coba kata lain, bulan lain, atau hapus saringannya.' : 'Catatan bulan ini akan muncul di sini.'}
            >
              {filtered ? <Button testID="tx-reset-filters-btn" label="Hapus semua saringan" onPress={resetFilters} /> : null}
              <Button tone="primary" label="Catat" onPress={() => openForm()} />
            </EmptyState>
          )
        }
        ListFooterComponent={
          list.isFetchingNextPage ? <ActivityIndicator color={colors.yellow} style={{ margin: 20 }} />
          : list.hasNextPage ? <View style={{ alignSelf: 'center', marginTop: 12 }}><Button testID="load-more-btn" label="Tampilkan lebih banyak" onPress={() => void list.fetchNextPage()} /></View>
          : undefined
        }
      />
      <StatusBarShade />
      {sheetOpen ? <FilterSheet filters={filters} onClose={() => setSheetOpen(false)} onApply={setFilters} /> : undefined}
    </View>
  );
}

function SearchField() {
  const { search } = filterStore.useValue();
  const [text, setText] = useState(search);
  const applied = useRef(search);

  // Saringan juga bisa berubah dari tautan di layar lain.
  useEffect(() => {
    if (search === applied.current) return;
    applied.current = search;
    setText(search);
  }, [search]);

  useEffect(() => {
    const next = text.trim();
    if (next === applied.current) return;
    const timer = setTimeout(() => {
      applied.current = next;
      setFilters({ search: next });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <View style={{ flex: 1 }}>
      <Input
        testID="transactions-search-input"
        icon={Search}
        accessibilityLabel="Cari catatan"
        placeholder="Cari catatan"
        returnKeyType="search"
        maxLength={100}
        value={text}
        onChangeText={setText}
        trailing={text ? <IconButton icon={X} label="Kosongkan pencarian" background="transparent" onPress={() => setText('')} testID="search-clear" /> : null}
      />
    </View>
  );
}

/** Saringan yang sedang berlaku, masing-masing bisa dilepas satu per satu. */
function ActiveFilters({ filters, names }: { filters: Filters; names: (typeof SHEET_FILTERS)[number][] }) {
  const { categories, wallets } = useApp();
  const { data } = useFriends(!!filters.friendId);
  const category = categories.find((item) => item.id === filters.categoryId);
  const labels = {
    walletId: wallets.find((item) => item.id === filters.walletId)?.name ?? 'Dompet',
    categoryId: category ? categoryLabel(category, categories) : 'Kategori',
    debtStatus: filters.debtStatus && DEBT_STATUS[filters.debtStatus],
    friendId: data?.friends.find(({ user }) => user.id === filters.friendId)?.user.name ?? 'Teman',
    coupleOnly: 'Berdua',
  };
  const empty = createFilters();
  return (
    <View style={styles.active}>
      {names.map((name) => (
        <Chip key={name} testID={`active-filter-${name}`} label={labels[name]} trailing={<X size={16} color={colors.cream} />} onPress={() => setFilters({ [name]: empty[name] })} />
      ))}
      <TextLink testID="clear-filters-btn" label="Hapus saringan" onPress={() => setFilters(Object.fromEntries(names.map((name) => [name, empty[name]])))} />
    </View>
  );
}

function Totals({ totals }: { totals: TransactionTotals }) {
  const rows = [
    { label: 'Masuk', sign: '+', value: totals.income, color: colors.mint },
    { label: 'Keluar', sign: '-', value: totals.expense, color: colors.cream },
  ].filter((row) => row.value > 0);
  return (
    <Panel testID="transactions-totals" style={{ paddingVertical: 14 }}>
      {rows.length > 0 ? (
        <View style={[styles.row, { marginBottom: 6 }]}>
          {rows.map(({ label, sign, value, color }) => (
            <View key={label} style={{ flex: 1 }}>
              <T color={colors.soft}>{label}</T>
              <T weight="bold" money fit color={color}>{sign}{rupiah(value)}</T>
            </View>
          ))}
        </View>
      ) : null}
      <T size={14} color={colors.soft}>{totals.count.toLocaleString('id-ID')} catatan</T>
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  count: { position: 'absolute', top: -8, right: -4 },
  chips: { marginHorizontal: -GUTTER, flexGrow: 0 },
  active: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  day: { marginTop: 18, marginBottom: 2 },
});
