import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line as SvgLine, Path, Rect } from 'react-native-svg';

import { ChipGroup, TextLink } from '@/components/button';
import { Line } from '@/components/panel';
import { Balance, T } from '@/components/text';
import { formatShare, roundUp, toDays, toShares, type Day, type Share } from '@/lib/charts';
import { dayLabel, formatDate, rupiah, rupiahShort } from '@/lib/format';
import { openTransactions } from '@/lib/nav';
import { usePrefs } from '@/lib/store';
import type { CategorySpending, DailyTrend } from '@/lib/types';
import { colors } from '@/theme';

const PLOT_HEIGHT = 176;
const AXIS_WIDTH = 44;

type PlotProps = { days: Day[]; picked: Day; onPick: (date: string) => void };

/** Arus kas satu bulan sebagai garis, batang, atau tabel. */
export function CashflowChart({ month, trend }: { month: string; trend: DailyTrend[] }) {
  const [view, setView] = useState<'total' | 'expense' | 'table'>('total');
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const days = toDays(trend, month);
  const activeDays = days.filter((day) => day.income > 0 || day.expense > 0);
  const lastActive = activeDays.at(-1);
  if (!lastActive) return <T color={colors.muted}>Belum ada catatan di bulan ini.</T>;

  const picked = days.find((day) => day.date === pickedDate) ?? lastActive;
  const plot = { days, picked, onPick: setPickedDate };
  return (
    <View style={{ gap: 14 }}>
      <ChipGroup
        fill
        value={view}
        onChange={setView}
        options={[
          { value: 'total', label: 'Arus kas', testID: 'cashflow-tab-cumulative' },
          { value: 'expense', label: 'Keluar', testID: 'cashflow-tab-expense' },
          { value: 'table', label: 'Tabel', testID: 'cashflow-tab-table' },
        ]}
      />
      {view === 'total' ? <TotalLine {...plot} /> : null}
      {view === 'expense' ? <ExpenseBars {...plot} /> : null}
      {view === 'table' ? <CashflowTable days={activeDays} /> : <DayDetail day={picked} sinceFirst={view === 'total'} />}
    </View>
  );
}

function TotalLine(props: PlotProps) {
  const totals = props.days.map((day) => day.total);
  const max = roundUp(Math.max(0, ...totals));
  const min = -roundUp(-Math.min(0, ...totals));
  return (
    <DayPlot {...props} max={max} min={min}>
      {({ toX, toY }) => {
        const line = totals.map((value, index) => `L${toX(index + 0.5)} ${toY(value)}`).join('').slice(1);
        return (
          <>
            <Path d={`M${toX(0.5)} ${toY(0)}L${line}L${toX(totals.length - 0.5)} ${toY(0)}Z`} fill={colors.yellow} fillOpacity={0.12} />
            <Path d={`M${line}`} stroke={colors.yellow} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Circle cx={toX(props.days.indexOf(props.picked) + 0.5)} cy={toY(props.picked.total)} r={6} fill={colors.yellow} stroke={colors.card} strokeWidth={2} />
          </>
        );
      }}
    </DayPlot>
  );
}

function ExpenseBars(props: PlotProps) {
  const spent = props.days.map((day) => day.expense).filter((value) => value > 0);
  if (spent.length === 0) return <T color={colors.muted}>Belum ada uang keluar di bulan ini.</T>;
  const highest = Math.max(...spent);
  const average = Math.round(spent.reduce((sum, value) => sum + value, 0) / spent.length);
  return (
    <>
      <DayPlot {...props} max={roundUp(highest)} min={0}>
        {({ toX, toY }) =>
          // Ujung bawah batang sengaja melewati garis dasar supaya hanya ujung atasnya yang membulat.
          props.days.map((day, index) =>
            day.expense > 0 ? (
              <Rect
                key={day.date}
                x={toX(index + 0.15)}
                y={toY(day.expense)}
                width={toX(0.7)}
                height={PLOT_HEIGHT - toY(day.expense) + 10}
                rx={3}
                fill={day === props.picked ? colors.coral : colors.orange}
              />
            ) : null,
          )
        }
      </DayPlot>
      <T size={14} color={colors.muted}>
        Rata-rata <Balance size={14} color={colors.muted} value={average} /> per hari belanja, paling besar <Balance size={14} color={colors.muted} value={highest} />.
      </T>
    </>
  );
}

type Scale = { /** Posisi mendatar, dihitung dalam hari. */ toX: (day: number) => number; toY: (value: number) => number };

/** Bidang grafik dengan satu kolom per tanggal. Tanggal dipilih dengan menekan atau menggeser jari. */
function DayPlot({ children, days, max, min, picked, onPick }: PlotProps & { children: (scale: Scale) => ReactNode; max: number; min: number }) {
  const { balanceHidden } = usePrefs();
  const [width, setWidth] = useState(0);
  const pickedIndex = days.indexOf(picked);
  const toX = (day: number) => (day / days.length) * width;
  const toY = (value: number) => ((max - value) / (max - min || 1)) * PLOT_HEIGHT;
  // Label yang terlalu dekat dengan garis nol dilewati supaya tidak bertumpuk.
  const ticks = [max, 0, min].filter((value, index) => index === 1 || Math.abs(toY(value) - toY(0)) > 18);
  const labelStep = Math.ceil(days.length / 6);
  const pickIndex = (index: number) => onPick(days[Math.min(days.length - 1, Math.max(0, index))].date);
  const pickAt = (event: GestureResponderEvent) => pickIndex(Math.floor((event.nativeEvent.locationX / width) * days.length));

  return (
    <View style={{ flexDirection: 'row', gap: 8, paddingTop: 8 }}>
      <View style={{ width: AXIS_WIDTH, height: PLOT_HEIGHT }} importantForAccessibility="no-hide-descendants">
        {ticks.map((value) => (
          <T key={value} size={12} color={colors.muted} money numberOfLines={1} maxFontSizeMultiplier={1} style={{ position: 'absolute', right: 0, top: toY(value) - 9 }}>
            {balanceHidden ? '•••' : rupiahShort(value).replace(/Rp\s/, '')}
          </T>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <View
          testID="cashflow-plot"
          style={{ height: PLOT_HEIGHT }}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Pilih tanggal"
          accessibilityValue={{ text: `${dayLabel(picked.date)}, ${balanceHidden ? 'nominal disembunyikan' : `masuk ${rupiah(picked.income)}, keluar ${rupiah(picked.expense)}`}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => pickIndex(pickedIndex + (nativeEvent.actionName === 'increment' ? 1 : -1))}
          onStartShouldSetResponder={() => true}
          onResponderGrant={pickAt}
          onResponderMove={pickAt}
        >
          {width > 0 ? (
            <Svg width={width} height={PLOT_HEIGHT} pointerEvents="none">
              {ticks.map((value) => <SvgLine key={value} x1={0} x2={width} y1={toY(value)} y2={toY(value)} stroke={colors.line} />)}
              <Rect x={toX(pickedIndex)} width={toX(1)} height={PLOT_HEIGHT} rx={4} fill={colors.cream} fillOpacity={0.1} />
              {children({ toX, toY })}
            </Svg>
          ) : null}
        </View>
        <View style={{ height: 20, marginTop: 4 }} importantForAccessibility="no-hide-descendants">
          {days.map((day, index) =>
            index % labelStep === 0 ? (
              <T key={day.date} size={12} color={colors.muted} money center maxFontSizeMultiplier={1} style={{ position: 'absolute', width: 24, left: toX(index + 0.5) - 12 }}>{index + 1}</T>
            ) : null,
          )}
        </View>
      </View>
    </View>
  );
}

function DayDetail({ day, sinceFirst }: { day: Day; sinceFirst: boolean }) {
  const rows = [
    { label: 'Masuk', value: day.income },
    { label: 'Keluar', value: day.expense },
    sinceFirst ? { label: 'Selisih sejak tanggal 1', value: day.total, signed: true } : { label: 'Selisih', value: day.income - day.expense, signed: true },
  ];
  return (
    <View style={styles.day} testID="cashflow-day">
      <T weight="bold">{dayLabel(day.date)}</T>
      {rows.map(({ label, ...amount }) => (
        <View key={label} style={styles.between}>
          <T color={colors.soft}>{label}</T>
          <Balance weight="bold" {...amount} />
        </View>
      ))}
    </View>
  );
}

function CashflowTable({ days }: { days: Day[] }) {
  const { balanceHidden } = usePrefs();
  const sum = (key: 'income' | 'expense') => days.reduce((total, day) => total + day[key], 0);
  const amounts = ({ income, expense }: Pick<Day, 'income' | 'expense'>) =>
    [income, expense, income - expense].map((value) => (balanceHidden ? '••••••' : rupiah(value).replace(/Rp\s/, '')));
  const rows = [
    ['Tanggal', 'Masuk', 'Keluar', 'Selisih'],
    ...days.map((day) => [formatDate(day.date).slice(0, -5), ...amounts(day)]),
    ['Total', ...amounts({ income: sum('income'), expense: sum('expense') })],
  ];
  return (
    <View testID="cashflow-table">
      <T size={14} color={colors.muted}>{days.length} hari dengan catatan, dalam Rupiah</T>
      {rows.map((cells, index) => (
        <View key={cells[0]}>
          {index > 1 ? <Line /> : null}
          <View style={styles.tableRow}>
            {cells.map((cell, column) => (
              <T
                key={column}
                size={14}
                money
                fit={column > 0}
                weight={index === rows.length - 1 ? 'bold' : 'medium'}
                color={index === 0 ? colors.muted : colors.cream}
                style={column > 0 ? { flex: 1, textAlign: 'right' } : { width: 54 }}
              >
                {cell}
              </T>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const DONUT_SIZE = 176;
const STROKE = 28;
const RADIUS = (DONUT_SIZE - STROKE) / 2;
const RING = 2 * Math.PI * RADIUS;

/** Uang keluar per kategori. Tekan satu baris untuk menyorot bagiannya. */
export function SpendingDonut({ items, month }: { items: CategorySpending[]; month: string }) {
  const { balanceHidden } = usePrefs();
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const shares = toShares(items);
  if (shares.length === 0) return <T color={colors.muted}>Belum ada uang keluar di bulan ini.</T>;

  const picked = shares.find((item) => item.key === pickedKey);
  const amount = picked?.amount ?? shares.reduce((sum, item) => sum + item.amount, 0);
  let start = 0;
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.donut}>
        <Svg width={DONUT_SIZE} height={DONUT_SIZE} style={{ transform: [{ rotate: '-90deg' }] }}>
          {shares.map((item) => {
            const offset = -start * RING;
            start += item.share;
            return (
              <Circle
                key={item.key}
                cx={DONUT_SIZE / 2}
                cy={DONUT_SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={item.color}
                strokeOpacity={picked && picked !== item ? 0.3 : 1}
                strokeWidth={STROKE}
                strokeDasharray={[Math.max(1, item.share * RING - 2), RING]}
                strokeDashoffset={offset}
              />
            );
          })}
        </Svg>
        <View style={styles.donutText} pointerEvents="none">
          <T size={14} color={colors.muted} center numberOfLines={2} maxFontSizeMultiplier={1.1}>{picked?.name ?? 'Total'}</T>
          <T weight="bold" money center maxFontSizeMultiplier={1.1}>{balanceHidden ? 'Rp •••' : rupiahShort(amount)}</T>
          {picked ? <T size={14} color={colors.soft} maxFontSizeMultiplier={1.1}>{formatShare(picked.share)}</T> : null}
        </View>
      </View>
      <View>
        {shares.map((item) => (
          <View key={item.key}>
            <Pressable
              testID={`spending-${item.key}`}
              accessibilityRole="button"
              accessibilityState={{ selected: item === picked }}
              onPress={() => setPickedKey(item === picked ? null : item.key)}
              style={[styles.shareButton, item === picked && { backgroundColor: colors.raised }]}
            >
              <SpendingRow item={item} />
            </Pressable>
            {item === picked && item.categoryId ? (
              <TextLink testID={`spending-open-${item.key}`} label="Lihat catatannya" onPress={() => openTransactions({ categoryId: item.categoryId!, month })} />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Isi satu baris kategori: warna, nama, persen, dan nominal. */
export function SpendingRow({ item }: { item: Share }) {
  return (
    <View style={styles.share}>
      <View style={[styles.dot, { backgroundColor: item.color }]} />
      <T weight="semibold" style={{ flex: 1 }}>{item.name}</T>
      <T color={colors.muted} money>{formatShare(item.share)}</T>
      <Balance weight="bold" value={item.amount} style={{ minWidth: 100, textAlign: 'right' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  day: { backgroundColor: colors.raised, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 3 },
  between: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  tableRow: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  donut: { width: DONUT_SIZE, height: DONUT_SIZE, alignSelf: 'center' },
  donutText: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: STROKE + 12 },
  shareButton: { marginHorizontal: -8, paddingHorizontal: 8, borderRadius: 12 },
  share: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  dot: { width: 12, height: 12, borderRadius: 4 },
});
