import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import { useCallback, useState, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRefresh } from '@/lib/queries';
import { colors, GUTTER } from '@/theme';
import { Button, ButtonRow, IconButton } from './button';
import { Pattern } from './pattern';
import { T } from './text';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Kembali ke tab, melewati formulir yang masih terbuka di bawahnya. */
export const goHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));

/** Tempat untuk bilah bawah dan tombol Catat di layar tab. */
export const TAB_SPACE = 112;

export function PageHeader({ title, back, actions }: { title: string; back?: boolean; actions?: ReactNode }) {
  return (
    <View style={styles.pageHeader}>
      {back ? <IconButton icon={ChevronLeft} label="Kembali" onPress={goBack} testID="back-btn" /> : null}
      <T weight="display" size={24} numberOfLines={2} style={{ flex: 1 }} accessibilityRole="header">{title}</T>
      {actions}
    </View>
  );
}

/** Menjaga jam dan ikon ponsel tetap terbaca saat isi halaman digulir ke bawahnya. */
export function StatusBarShade() {
  return <View pointerEvents="none" style={[styles.shade, { height: useSafeAreaInsets().top }]} />;
}

type ScreenProps = { title: string; children: ReactNode; /** Layar tingkat dua, dengan tombol kembali. */ back?: boolean; actions?: ReactNode; testID?: string };

/** Kerangka halaman: judul, tarik untuk memuat ulang, isi yang bisa digulir. */
export function Screen({ title, children, back, actions, testID }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = useRefresh();
  return (
    <View style={styles.root} testID={testID}>
      <Pattern name="plus" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: GUTTER, paddingBottom: insets.bottom + (back ? 32 : TAB_SPACE), gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} progressViewOffset={insets.top} colors={[colors.ink]} progressBackgroundColor={colors.yellow} />}
      >
        <PageHeader title={title} back={back} actions={actions} />
        {children}
      </ScrollView>
      <StatusBarShade />
    </View>
  );
}

/** Jalankan `handler` saat tombol kembali Android ditekan di layar ini. Hasil `true` menahan kepulangan. */
function useBackButton(handler: () => boolean) {
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => subscription.remove();
    }, [handler]),
  );
}

type FormScreenProps = {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  /** Ada isian yang belum disimpan: permintaan tutup pertama bertanya dulu. */
  dirty?: boolean;
  locked?: boolean;
  color?: string;
  testID?: string;
};

/** Halaman formulir penuh: tombol simpan tetap terlihat di atas papan ketik. */
export function FormScreen({ title, children, footer, onClose = goBack, dirty = false, locked = false, color = colors.card, testID }: FormScreenProps) {
  const insets = useSafeAreaInsets();
  const [asking, setAsking] = useState(false);
  const close = () => {
    if (locked) return;
    if (dirty && !asking) setAsking(true);
    else onClose();
  };
  useBackButton(() => {
    close();
    return true;
  });

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.root, { backgroundColor: color, paddingTop: insets.top }]} testID={testID}>
      <View style={styles.formHeader}>
        <T weight="display" size={21} style={{ flex: 1 }} accessibilityRole="header">{title}</T>
        <IconButton icon={X} label="Tutup" onPress={close} disabled={locked} testID="form-close" />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 6, paddingBottom: footer ? 20 : insets.bottom + 24, gap: 18 }}>
        {children}
      </ScrollView>
      {asking && dirty ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]} testID="discard-prompt">
          <T weight="bold" center>Tutup tanpa menyimpan?</T>
          <ButtonRow>
            <Button fill tone="danger" testID="discard-confirm-btn" label="Buang isian" onPress={onClose} />
            <Button fill tone="primary" testID="discard-keep-btn" label="Lanjut mengisi" onPress={() => setAsking(false)} />
          </ButtonRow>
        </View>
      ) : footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  shade: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.canvas },
  root: { flex: 1, backgroundColor: colors.canvas },
  pageHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  formHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER, paddingVertical: 10 },
  footer: { gap: 10, paddingHorizontal: GUTTER, paddingTop: 10 },
});
