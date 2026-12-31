import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { House, Plus, ReceiptText, UserRound, WalletMinimal, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountBadge } from '@/components/panel';
import { T } from '@/components/text';
import { createFilters } from '@/lib/filters';
import { filterStore, openForm } from '@/lib/nav';
import { useApp } from '@/lib/queries';
import { colors, sticker } from '@/theme';

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Beranda', icon: House },
  transactions: { label: 'Transaksi', icon: ReceiptText },
  wallets: { label: 'Dompet', icon: WalletMinimal },
  settings: { label: 'Profil', icon: UserRound },
};

/** Bilah bawah dengan tombol Catat di tengah, pintu utama untuk mencatat dari tab mana pun. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { coupleMode, couplePending, friendRequests } = useApp();
  const waiting = friendRequests + (coupleMode ? couplePending : 0);

  const tabs = state.routes.map((route, index) => {
    const { label, icon: Icon } = TABS[route.name];
    const active = state.index === index;
    const badge = route.name === 'settings' ? waiting : 0;
    return (
      <Pressable
        key={route.key}
        testID={`tab-${route.name}`}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={badge ? `${label}, ${badge} menunggu` : label}
        style={styles.tab}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (active || event.defaultPrevented) return;
          // Saringan dari tautan "Keluar" atau "Dompet ini" tidak terbawa saat tab dibuka dari menu.
          if (route.name === 'transactions') filterStore.set(createFilters());
          navigateToTab(route.key);
        }}
      >
        <View style={[styles.pill, active && { backgroundColor: colors.yellow }]}>
          <Icon size={22} color={colors.ink} strokeWidth={2} />
          {badge ? <View style={styles.badge}><CountBadge count={badge} /></View> : null}
        </View>
        <T weight="bold" size={12} color={colors.ink} maxFontSizeMultiplier={1.15}>{label}</T>
      </Pressable>
    );
  });
  tabs.splice(
    2,
    0,
    <View key="record" style={styles.tab}>
      <Pressable testID="record" accessibilityRole="button" accessibilityLabel="Catat transaksi" onPress={() => openForm()} style={({ pressed }) => [sticker.sm, styles.record, pressed && { transform: [{ translateY: 2 }] }]}>
        <Plus size={28} color={colors.ink} strokeWidth={3} />
      </Pressable>
    </View>,
  );
  return <View style={[styles.bar, { paddingBottom: insets.bottom + 6 }]}>{tabs}</View>;
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: colors.white, borderTopWidth: 2.5, borderColor: colors.ink, paddingTop: 8, paddingHorizontal: 4 },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  pill: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -7, right: -5 },
  record: { width: 62, height: 62, borderRadius: 31, marginTop: -36, borderWidth: 2.5, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
});
