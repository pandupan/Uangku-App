import { router, usePathname } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { HeartHandshake, House, Mic, Pencil, Plus, ReceiptText, Settings, Wallet, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/text';
import { useActiveCouple } from '@/lib/queries';
import { colors, sticker } from '@/theme';

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Beranda', icon: House },
  transactions: { label: 'Transaksi', icon: ReceiptText },
  couple: { label: 'Pasangan', icon: HeartHandshake },
  wallets: { label: 'Dompet', icon: Wallet },
  settings: { label: 'Pengaturan', icon: Settings },
};

const BAR_HEIGHT = 64;

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const pending = useActiveCouple()?.pendingCount ?? 0;
  return (
    <View style={[styles.bar, { height: BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;
        const badge = route.name === 'couple' ? pending : 0;
        const Icon = tab.icon;
        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={badge ? `${tab.label}, ${badge} konfirmasi menunggu` : tab.label}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.tab}
          >
            <View style={[styles.pill, active && styles.pillActive]}>
              <Icon size={21} color={colors.ink} strokeWidth={active ? 2.6 : 2} />
              {badge ? <View style={styles.dot}><T weight="extrabold" size={10} color={colors.ink}>{badge}</T></View> : null}
            </View>
            <T weight={active ? 'extrabold' : 'semibold'} size={11} color={active ? colors.ink : colors.inkMuted} maxFontSizeMultiplier={1.15}>{tab.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const ACTIONS = [
  { label: 'Catat Suara', icon: Mic, color: colors.orange, href: '/voice', testID: 'fab-voice' },
  { label: 'Catat Manual', icon: Pencil, color: colors.mint, href: '/transaction', testID: 'fab-manual' },
] as const;

/** Tombol catat mengambang, pintu utama untuk mencatat dari tab mana pun. */
export function RecordButton() {
  const bottom = BAR_HEIGHT + useSafeAreaInsets().bottom + 16;
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: withTiming(open ? '45deg' : '0deg', { duration: 160 }) }] }));

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => back.remove();
  }, [open]);

  // Di Pengaturan tombol ini hanya menutupi sakelar.
  if (path === '/settings') return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {open ? (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)} style={StyleSheet.absoluteFill}>
          <Pressable style={styles.scrim} accessibilityLabel="Tutup menu catat" onPress={() => setOpen(false)} />
        </Animated.View>
      ) : null}
      <View style={[styles.record, { bottom }]} pointerEvents="box-none">
        {open
          ? ACTIONS.map(({ label, icon: Icon, color, href, testID }, i) => (
              <Animated.View key={href} entering={FadeInDown.duration(160).delay((1 - i) * 40)}>
                <Pressable
                  testID={testID}
                  accessibilityRole="button"
                  style={[sticker.sm, styles.action, { backgroundColor: color }]}
                  onPress={() => {
                    setOpen(false);
                    router.push(href);
                  }}
                >
                  <Icon size={19} color={colors.ink} strokeWidth={2.5} />
                  <T weight="extrabold" size={15} color={colors.ink}>{label}</T>
                </Pressable>
              </Animated.View>
            ))
          : null}
        <Pressable testID="fab" accessibilityRole="button" accessibilityLabel={open ? 'Tutup menu catat' : 'Catat transaksi'} accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={[sticker.md, styles.fab]}>
          <Animated.View style={spin}><Plus size={28} color={colors.ink} strokeWidth={3} /></Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 2.5, borderColor: colors.ink },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pill: { width: 50, height: 30, borderRadius: 999, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.yellow, borderColor: colors.ink },
  dot: { position: 'absolute', top: -7, right: 0, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  record: { position: 'absolute', right: 18, alignItems: 'flex-end', gap: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 18, borderRadius: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
});
