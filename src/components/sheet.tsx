import { useMutation } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { errorText } from '@/lib/queries';
import { colors } from '@/theme';
import { Button, IconButton } from './button';
import { Notice } from './feedback';
import { T } from './text';

type SheetProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Tidak bisa ditutup selama sedang menyimpan. */
  locked?: boolean;
  /** Matikan bila isinya sudah punya daftar yang bisa digulir sendiri. */
  scroll?: boolean;
  testID?: string;
};

/** Lembar bawah untuk pilihan dan rincian. Tombol kembali Android menutupnya. */
export function Sheet({ title, onClose, children, footer, locked, scroll = true, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!locked) onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={`Tutup ${title}`} />
        <View testID={testID} style={[styles.panel, { paddingBottom: insets.bottom + 16, marginTop: insets.top + 24 }]}>
          <View style={styles.header}>
            <T weight="display" size={20} style={{ flex: 1 }} accessibilityRole="header">{title}</T>
            <IconButton icon={X} label="Tutup" onPress={close} disabled={locked} testID="sheet-close" />
          </View>
          {scroll ? <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView> : children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

type ConfirmProps = {
  title: string;
  text: string[];
  confirmLabel: string;
  /** Lembar tertutup sendiri bila berhasil. */
  onConfirm: () => unknown;
  onClose: () => void;
  children?: ReactNode;
  testID: string;
};

/** Menjelaskan akibat sebuah tindakan sebelum dijalankan. */
export function ConfirmSheet({ title, text, confirmLabel, onConfirm, onClose, children, testID }: ConfirmProps) {
  const action = useMutation({ mutationFn: async () => onConfirm(), onSuccess: onClose });
  return (
    <Sheet
      title={title}
      onClose={onClose}
      locked={action.isPending}
      footer={<Button testID={testID} tone="primary" label={confirmLabel} loading={action.isPending} onPress={() => action.mutate()} />}
    >
      {text.map((paragraph) => <T key={paragraph} color={colors.soft}>{paragraph}</T>)}
      {children}
      <Notice text={errorText(action.error)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },
  panel: { flexShrink: 1, backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 2.5, borderBottomWidth: 0, borderColor: colors.ink, paddingHorizontal: 18, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  footer: { gap: 10, paddingTop: 16 },
});
