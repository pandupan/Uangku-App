import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme';
import { IconButton } from './button';
import { T } from './text';

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

/** Lembar bawah untuk pilihan singkat. Tombol kembali Android menutupnya. */
export function Sheet({ open, title, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={`Tutup ${title}`} />
        <View style={[styles.panel, { paddingBottom: insets.bottom + 16, marginTop: insets.top + 24 }]}>
          <View style={styles.header}>
            <T weight="display" size={20} style={{ flex: 1 }} accessibilityRole="header">{title}</T>
            <IconButton icon={X} label="Tutup" onPress={onClose} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

type ConfirmProps = { open: boolean; title: string; onClose: () => void; children: ReactNode; actions: ReactNode };

export function ConfirmSheet({ actions, children, ...sheet }: ConfirmProps) {
  return (
    <Sheet {...sheet}>
      <View style={{ gap: 10 }}>{children}</View>
      <View style={styles.actions}>{actions}</View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  panel: { flexShrink: 1, backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 2.5, borderBottomWidth: 0, borderColor: colors.ink, paddingHorizontal: 18, paddingTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
});
