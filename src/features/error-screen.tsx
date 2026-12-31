import { router, type ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/brand';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/feedback';
import { colors } from '@/theme';

/** Pengganti layar yang gagal tampil, supaya aplikasinya tidak tertutup sendiri. */
export function ErrorScreen({ retry }: ErrorBoundaryProps) {
  const backHome = () => {
    router.replace('/');
    void retry();
  };
  return (
    <View style={styles.root}>
      <Logo size={88} />
      <EmptyState title="Layar ini gagal dibuka" text="Catatanmu aman. Coba buka lagi dari Beranda.">
        <Button tone="primary" testID="error-retry" label="Ke Beranda" onPress={backHome} />
      </EmptyState>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas } });
