import { useMutation } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { CircleCheck, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/text';
import { errorText } from '@/lib/queries';
import { showToast, toastStore, type ToastContent } from '@/lib/store';
import { colors, sticker } from '@/theme';

const TOAST_MS = 7000;

/** Pemberitahuan sebentar di atas bilah bawah, dipanggil lewat `showToast`. */
export function Toast() {
  const toast = toastStore.useValue();
  // Di formulir catat, tempatnya dipakai papan angka. Muncul lagi setelah formulirnya ditutup.
  const covered = usePathname() === '/transaction';
  return toast && !covered ? <Content toast={toast} /> : null;
}

function Content({ toast }: { toast: ToastContent }) {
  const bottom = useSafeAreaInsets().bottom + 100;
  const action = useMutation({ mutationFn: async () => toast.action?.run(), onSuccess: () => toastStore.get() === toast && showToast(null) });
  const { isPending, reset } = action;

  useEffect(() => {
    if (isPending) return;
    const timer = setTimeout(() => showToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [isPending, toast]);
  useEffect(reset, [reset, toast]);

  return (
    <View testID="toast" accessibilityLiveRegion="polite" style={[sticker.md, styles.toast, { bottom }]}>
      <CircleCheck size={20} color={colors.ink} strokeWidth={2.4} />
      <T weight="bold" color={colors.ink} style={{ flex: 1 }}>{errorText(action.error) ?? toast.message}</T>
      {toast.action ? (
        <Pressable testID="toast-action" accessibilityRole="button" disabled={isPending} onPress={() => action.mutate()} style={styles.button}>
          {isPending ? <ActivityIndicator size="small" color={colors.ink} /> : <T weight="extrabold" color={colors.ink} style={{ textDecorationLine: 'underline' }}>{toast.action.label}</T>}
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Tutup pemberitahuan" onPress={() => showToast(null)} style={styles.button}>
        <X size={17} color={colors.ink} strokeWidth={2.6} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.mint, borderRadius: 16, paddingLeft: 14, paddingRight: 4, paddingVertical: 4 },
  button: { minWidth: 44, minHeight: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
});
