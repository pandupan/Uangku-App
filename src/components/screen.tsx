import { router } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, GUTTER } from '@/theme';
import { IconButton } from './button';
import { Pattern } from './pattern';
import { T } from './text';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

type TabScreenProps = { eyebrow: string; title: string; children: ReactNode; refreshing?: boolean; onRefresh?: () => void; trailing?: ReactNode };

/** Kerangka halaman tab: judul besar, tarik untuk memuat ulang, ruang untuk tombol catat. */
export function TabScreen({ eyebrow, title, children, refreshing = false, onRefresh, trailing }: TabScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Pattern name="plus" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: GUTTER, paddingBottom: 110, gap: 18 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} progressViewOffset={insets.top} colors={[colors.ink]} progressBackgroundColor={colors.yellow} /> : undefined}
      >
        <TabHeader eyebrow={eyebrow} title={title} trailing={trailing} />
        {children}
      </ScrollView>
    </View>
  );
}

export function TabHeader({ eyebrow, title, trailing }: { eyebrow: string; title: string; trailing?: ReactNode }) {
  return (
    <View style={styles.tabHeader}>
      <View style={{ flex: 1 }}>
        <T weight="bold" size={12} color={colors.yellow}>{eyebrow}</T>
        <T weight="display" size={28} accessibilityRole="header">{title}</T>
      </View>
      {trailing}
    </View>
  );
}

type FormScreenProps = { title: string; text?: string; children: ReactNode; footer?: ReactNode; back?: boolean };

/** Halaman formulir penuh: tombol simpan tetap terlihat di atas keyboard. */
export function FormScreen({ title, text, children, footer, back }: FormScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.formHeader}>
        <IconButton icon={back ? ArrowLeft : X} label={back ? 'Kembali' : 'Tutup'} color={colors.card} onPress={goBack} />
        <View style={{ flex: 1 }}>
          <T weight="display" size={21} accessibilityRole="header">{title}</T>
          {text ? <T size={12} color={colors.muted}>{text}</T> : null}
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: GUTTER, gap: 18, paddingBottom: footer ? 24 : insets.bottom + 24 }}>
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  tabHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  formHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER, paddingVertical: 12, borderBottomWidth: 2, borderColor: colors.ink, backgroundColor: colors.plum },
  footer: { paddingHorizontal: GUTTER, paddingTop: 12, borderTopWidth: 2, borderColor: colors.ink, backgroundColor: colors.card, gap: 10 },
});
