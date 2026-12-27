import { CircleAlert, CircleCheck, NotebookPen, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { colors, sticker } from '@/theme';
import { T } from './text';

type Tone = 'error' | 'success' | 'info';
const TONES: Record<Tone, { bg: string; ink: string; icon?: LucideIcon }> = {
  error: { bg: colors.orange, ink: colors.ink, icon: CircleAlert },
  success: { bg: colors.mint, ink: colors.ink, icon: CircleCheck },
  info: { bg: '#2B2639', ink: colors.cream },
};

/** Pesan singkat di dalam halaman. Tidak tampil bila `text` kosong. */
export function Notice({ text, tone = 'info' }: { text?: string | null; tone?: Tone }) {
  if (!text) return null;
  const { bg, ink, icon: Icon } = TONES[tone];
  return (
    <View accessibilityRole={tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[sticker.sm, styles.notice, { backgroundColor: bg }]}>
      {Icon ? <Icon size={18} color={ink} strokeWidth={2.4} /> : null}
      <T weight={tone === 'info' ? 'medium' : 'bold'} size={13} color={ink} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}

export function EmptyState({ title, text, action, icon: Icon = NotebookPen }: { title: string; text: string; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Icon size={22} color={colors.yellow} /></View>
      <T weight="bold" size={15} center>{title}</T>
      <T size={13} color={colors.muted} center>{text}</T>
      {action ? <View style={{ marginTop: 8 }}>{action}</View> : null}
    </View>
  );
}

export function Skeleton({ height, width = '100%', radius = 24 }: { height: number; width?: DimensionValue; radius?: number }) {
  const opacity = useSharedValue(0.45);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.9, { duration: 800 }), -1, true));
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[{ height, width, borderRadius: radius, backgroundColor: colors.cardRaised }, animated]} />;
}

export function SkeletonList({ count = 4, height = 84 }: { count?: number; height?: number }) {
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Memuat">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={height} radius={18} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 11 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 28, paddingHorizontal: 18, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  emptyIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
});
