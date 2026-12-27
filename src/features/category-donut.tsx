import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { T } from '@/components/text';
import { rupiah, rupiahShort } from '@/lib/format';
import type { CategorySpending } from '@/lib/types';
import { colors } from '@/theme';

const RADIUS = 56;
const LENGTH = 2 * Math.PI * RADIUS;
const MAX_ROWS = 6;

export function CategoryDonut({ items }: { items: CategorySpending[] }) {
  const [focus, setFocus] = useState<string | null>(null);
  const shown = items.filter((i) => i.amount > 0);
  const total = shown.reduce((sum, i) => sum + i.amount, 0);
  if (total <= 0) return <T color={colors.muted} center style={{ paddingVertical: 28 }}>Belum ada pengeluaran tercatat bulan ini.</T>;

  const slices = shown.map((item, i) => ({
    key: item.categoryId ?? item.name,
    item,
    start: shown.slice(0, i).reduce((sum, s) => sum + s.amount, 0) / total,
    share: item.amount / total,
  }));
  const active = slices.find((s) => s.key === focus);
  const percent = (share: number) => `${Math.round(share * 100)}%`;

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.chart} accessible accessibilityRole="image" accessibilityLabel={`Pengeluaran per kategori, total ${rupiah(total)}`}>
        <Svg width={180} height={180} viewBox="0 0 150 150">
          <Circle cx={75} cy={75} r={RADIUS} stroke={colors.ink} strokeWidth={26} fill="none" />
          {slices.map(({ key, item, start, share }) => (
            <Circle
              key={key}
              cx={75}
              cy={75}
              r={RADIUS}
              fill="none"
              stroke={item.color || colors.yellow}
              strokeWidth={key === focus ? 23 : 20}
              strokeDasharray={`${Math.max(2, share * LENGTH - 2)} ${LENGTH}`}
              strokeDashoffset={-start * LENGTH}
              opacity={focus && key !== focus ? 0.3 : 1}
              transform="rotate(-90 75 75)"
            />
          ))}
        </Svg>
        <View style={styles.center}>
          <T size={11.5} color={colors.muted} center numberOfLines={2}>{active?.item.name ?? 'Total'}</T>
          <T weight="display" size={16} money center maxFontSizeMultiplier={1.1}>{rupiahShort(active?.item.amount ?? total)}</T>
          {active ? <T size={11.5} weight="bold" color={colors.yellow}>{percent(active.share)}</T> : null}
        </View>
      </View>
      <View style={{ gap: 4 }}>
        {slices.slice(0, MAX_ROWS).map(({ key, item, share }) => (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: key === focus }} onPress={() => setFocus(key === focus ? null : key)} style={[styles.row, key === focus && { backgroundColor: colors.canvas }]}>
            <View style={[styles.dot, { backgroundColor: item.color || colors.yellow }]} />
            <T weight="bold" size={13} numberOfLines={1} style={{ flex: 1 }}>{item.name}</T>
            <T size={13} money>{rupiah(item.amount)}</T>
            <T size={12} money weight="bold" color={colors.muted} style={{ width: 38, textAlign: 'right' }}>{percent(share)}</T>
          </Pressable>
        ))}
        {slices.length > MAX_ROWS ? (
          <T size={12} color={colors.muted} style={{ paddingHorizontal: 10 }}>
            {slices.length - MAX_ROWS} kategori lain: {rupiah(slices.slice(MAX_ROWS).reduce((sum, s) => sum + s.item.amount, 0))}
          </T>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', width: 84, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42, paddingHorizontal: 10, borderRadius: 12 },
  dot: { width: 14, height: 14, borderRadius: 5, borderWidth: 1.5, borderColor: colors.ink },
});
