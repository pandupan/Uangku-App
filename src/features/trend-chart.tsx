import { useMemo, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { Chip } from '@/components/button';
import { T } from '@/components/text';
import { formatDate, rupiah, rupiahShort } from '@/lib/format';
import { buildTrend, isActive, showsLabel, trendTotals, type TrendPoint } from '@/lib/trend';
import type { DailyTrend } from '@/lib/types';
import { colors } from '@/theme';

type ChartView = 'cumulative' | 'expense' | 'table';
const VIEWS: { id: ChartView; label: string }[] = [
  { id: 'cumulative', label: 'Arus Kas' },
  { id: 'expense', label: 'Pengeluaran' },
  { id: 'table', label: 'Tabel' },
];
const HEIGHT = 170;
const AXIS = 46;
const PAD = 10;

const signed = (n: number) => (n > 0 ? `+${rupiah(n)}` : rupiah(n));
const short = (n: number) => rupiahShort(n).replace('Rp ', '');
const markColor = (p: TrendPoint) => (p.income && p.expense ? colors.yellow : p.income ? colors.mint : colors.orange);

export function TrendChart({ data }: { data: DailyTrend[] }) {
  const [view, setView] = useState<ChartView>('cumulative');
  const [picked, setPicked] = useState<string | null>(null);
  const points = useMemo(() => buildTrend(data), [data]);
  const totals = useMemo(() => trendTotals(points), [points]);
  if (points.length === 0) return <T color={colors.muted} center style={{ paddingVertical: 28 }}>Belum ada data arus kas pada bulan ini.</T>;

  const selected = points.find((p) => p.date === picked) ?? points.findLast(isActive) ?? points[points.length - 1];
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.wrap}>
        <Stat label="Masuk" value={rupiah(totals.income)} color={colors.mint} />
        <Stat label="Keluar" value={rupiah(totals.expense)} color={colors.warningText} />
        <Stat label="Selisih" value={signed(totals.net)} color={totals.net < 0 ? colors.warningText : colors.yellow} />
      </View>
      <View style={styles.wrap}>
        {VIEWS.map((v) => <Chip key={v.id} label={v.label} selected={view === v.id} onPress={() => setView(v.id)} />)}
      </View>
      {view === 'cumulative' && totals.incomeDwarfsExpense ? (
        <T size={12} color={colors.soft}>Pemasukan jauh lebih besar dari pengeluaran harian. Buka Pengeluaran supaya belanja terbaca jelas.</T>
      ) : null}
      {view === 'table' ? <Table points={points.filter(isActive)} /> : (
        <>
          {view === 'expense' && totals.maxExpense === 0
            ? <T color={colors.muted} center style={{ paddingVertical: 28 }}>Belum ada pengeluaran tercatat pada bulan ini.</T>
            : <Plot points={points} view={view} selected={selected.date} onPick={setPicked} />}
          <View style={styles.readout}>
            <T weight="bold" size={13}>{formatDate(selected.date)}</T>
            <View style={[styles.wrap, { gap: 14 }]}>
              <T size={12} color={colors.muted}>Masuk <T size={12} weight="bold" money color={colors.mint}>{rupiah(selected.income)}</T></T>
              <T size={12} color={colors.muted}>Keluar <T size={12} weight="bold" money color={colors.warningText}>{rupiah(selected.expense)}</T></T>
              <T size={12} color={colors.muted}>
                {view === 'cumulative' ? 'Kumulatif ' : 'Selisih '}
                <T size={12} weight="bold" money color={colors.yellow}>{signed(view === 'cumulative' ? selected.cumulative : selected.net)}</T>
              </T>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flexGrow: 1 }}>
      <T size={11.5} color={colors.muted}>{label}</T>
      <T weight="display" size={15} money color={color}>{value}</T>
    </View>
  );
}

function Plot({ points, view, selected, onPick }: { points: TrendPoint[]; view: 'cumulative' | 'expense'; selected: string; onPick: (date: string) => void }) {
  const [width, setWidth] = useState(0);
  const values = points.map((p) => (view === 'cumulative' ? p.cumulative : p.expense));
  const max = Math.max(0, ...values) * 1.12;
  const min = Math.min(0, ...values) * 1.12;
  const range = max - min || 1;
  const inner = Math.max(0, width - AXIS - PAD * 2);
  const slot = inner / points.length;
  const x = (i: number) => AXIS + PAD + slot * (i + 0.5);
  const y = (value: number) => 6 + ((max - value) / range) * (HEIGHT - 12);
  const pick = (e: GestureResponderEvent) => {
    const index = Math.floor((e.nativeEvent.locationX - AXIS - PAD) / slot);
    onPick(points[Math.min(points.length - 1, Math.max(0, index))].date);
  };
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.cumulative)}`).join('');
  const lineColor = points[points.length - 1].cumulative >= 0 ? colors.yellow : colors.orange;
  const ticks = [max, (max + min) / 2, min];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={view === 'cumulative' ? 'Grafik arus kas kumulatif harian' : 'Grafik pengeluaran harian'}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={pick}
      onResponderMove={pick}
    >
      <View style={{ height: HEIGHT }} pointerEvents="none">
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            {ticks.map((t, i) => <Line key={i} x1={AXIS} x2={width} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />)}
            {min < 0 ? <Line x1={AXIS} x2={width} y1={y(0)} y2={y(0)} stroke="rgba(250,248,244,0.4)" /> : null}
            {view === 'cumulative' ? (
              <>
                <Path d={`${line}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={lineColor} fillOpacity={0.15} />
                <Path d={line} stroke={lineColor} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" fill="none" />
                {points.map((p, i) => isActive(p) ? (
                  <Circle key={p.date} cx={x(i)} cy={y(p.cumulative)} r={p.date === selected ? 7 : 5} fill={markColor(p)} stroke={p.date === selected ? colors.cream : colors.ink} strokeWidth={2} />
                ) : null)}
              </>
            ) : (
              points.map((p, i) => p.expense > 0 ? (
                <G key={p.date}>
                  <Rect x={x(i) - Math.min(11, slot * 0.36)} width={Math.min(22, slot * 0.72)} y={y(p.expense)} height={Math.max(3, y(0) - y(p.expense))} rx={4} fill={p.date === selected ? colors.yellow : colors.orange} stroke={colors.ink} strokeWidth={1.5} />
                </G>
              ) : null)
            )}
          </Svg>
        ) : null}
        {ticks.map((t, i) => (
          <T key={i} size={10.5} money color={colors.muted} maxFontSizeMultiplier={1} style={{ position: 'absolute', left: 0, width: AXIS - 4, textAlign: 'right', top: Math.min(HEIGHT - 15, Math.max(0, y(t) - 8)) }}>{short(Math.round(t))}</T>
        ))}
      </View>
      <View style={{ height: 18 }} pointerEvents="none">
        {width > 0 ? points.map((p, i) => showsLabel(i, points.length) ? (
          <T key={p.date} size={11} center maxFontSizeMultiplier={1} weight={p.date === selected ? 'bold' : 'medium'} color={p.date === selected ? colors.yellow : colors.muted} style={{ position: 'absolute', left: x(i) - 14, width: 28 }}>{p.day}</T>
        ) : null) : null}
      </View>
    </View>
  );
}

function Table({ points }: { points: TrendPoint[] }) {
  return (
    <View>
      <View style={styles.tableRow}>
        {['Tanggal', 'Masuk', 'Keluar', 'Selisih'].map((h, i) => <T key={h} size={11.5} weight="bold" color={colors.muted} style={[styles.cell, i > 0 && styles.right]}>{h}</T>)}
      </View>
      {points.map((p) => (
        <View key={p.date} style={[styles.tableRow, styles.divider]}>
          <T size={12} weight="bold" style={styles.cell}>{formatDate(p.date).replace(/ \d{4}$/, '')}</T>
          <T size={12} money color={colors.mint} style={[styles.cell, styles.right]}>{p.income ? short(p.income) : '0'}</T>
          <T size={12} money color={colors.warningText} style={[styles.cell, styles.right]}>{p.expense ? short(p.expense) : '0'}</T>
          <T size={12} money weight="bold" color={p.net < 0 ? colors.warningText : colors.cream} style={[styles.cell, styles.right]}>{short(p.net)}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  readout: { gap: 4, padding: 12, borderRadius: 16, backgroundColor: colors.canvas, borderWidth: 2, borderColor: colors.ink },
  tableRow: { flexDirection: 'row', paddingVertical: 8, gap: 6 },
  divider: { borderTopWidth: 1, borderColor: colors.line },
  cell: { flex: 1 },
  right: { textAlign: 'right' },
});
