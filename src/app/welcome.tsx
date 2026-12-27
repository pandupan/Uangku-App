import { router } from 'expo-router';
import { HeartHandshake, Mic, PiggyBank, type LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Pattern } from '@/components/pattern';
import { T } from '@/components/text';
import { colors, GUTTER, sticker } from '@/theme';

const POINTS: { icon: LucideIcon; color: string; title: string; text: string }[] = [
  { icon: Mic, color: colors.orange, title: 'Catat pakai suara', text: 'Ucapkan transaksi, cek drafnya, lalu simpan.' },
  { icon: PiggyBank, color: colors.yellow, title: 'Semua dompet di satu tempat', text: 'Tunai, bank, e-wallet, sampai investasi.' },
  { icon: HeartHandshake, color: colors.lavender, title: 'Kelola uang berdua', text: 'Patungan dan pelunasan bareng pasangan.' },
];

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Pattern name="dots" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.hero}>
          <Logo size={104} />
          <T weight="display" size={44} accessibilityRole="header">UangKU</T>
          <T size={16} color={colors.soft} center>Catat uang harian semudah ngobrol, sendiri atau bareng pasangan.</T>
        </View>
        <View style={{ gap: 12 }}>
          {POINTS.map(({ icon: Icon, color, title, text }) => (
            <Card key={title} size="sm" style={styles.point}>
              <View style={[styles.icon, sticker.sm, { backgroundColor: color }]}><Icon size={21} color={colors.ink} strokeWidth={2.4} /></View>
              <View style={{ flex: 1 }}>
                <T weight="bold" size={15}>{title}</T>
                <T size={13} color={colors.muted}>{text}</T>
              </View>
            </Card>
          ))}
        </View>
        <View style={{ gap: 12 }}>
          <Button testID="welcome-register" label="Daftar Gratis" onPress={() => router.push('/register')} />
          <Button testID="welcome-login" label="Masuk" color={colors.cream} onPress={() => router.push('/login')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.plum },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: GUTTER + 4, gap: 28 },
  hero: { alignItems: 'center', gap: 10 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
