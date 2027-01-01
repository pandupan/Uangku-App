import { CircleAlert, Info } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { colors } from '@/theme';
import { Button } from './button';
import { T } from './text';

/** Pesan di dalam halaman atau lembar. Tidak tampil bila `text` kosong. */
export function Notice({ text, tone = 'danger', onRetry, testID }: { text?: string | null; tone?: 'danger' | 'info'; onRetry?: () => void; testID?: string }) {
  if (!text) return null;
  const danger = tone === 'danger';
  const ink = danger ? colors.ink : colors.cream;
  const Icon = danger ? CircleAlert : Info;
  return (
    <View testID={testID} accessibilityRole={danger ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: danger ? colors.orange : colors.plum }]}>
      <Icon size={19} color={ink} strokeWidth={2.3} />
      <T weight="semibold" color={ink} style={{ flex: 1 }}>{text}</T>
      {onRetry ? <Button testID="retry-btn" label="Coba lagi" onPress={onRetry} /> : null}
    </View>
  );
}

/** Keadaan kosong: satu kalimat ajakan dan paling banyak beberapa tombol. */
export function EmptyState({ title, text, children, testID }: { title: string; text?: string; children?: ReactNode; testID?: string }) {
  return (
    <View testID={testID} style={styles.empty}>
      <T weight="display" size={20} center>{title}</T>
      {text ? <T color={colors.soft} center>{text}</T> : null}
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </View>
  );
}

/** Kotak abu-abu selama data pertama kali dimuat. */
export function Loading({ height = 240 }: { height?: number }) {
  const opacity = useSharedValue(0.6);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View accessibilityLabel="Memuat" style={[{ height, borderRadius: 20, backgroundColor: colors.card }, animated]} />;
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 32, paddingHorizontal: 12 },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 12 },
});
