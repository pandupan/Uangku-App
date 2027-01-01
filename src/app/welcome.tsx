import { HeartHandshake, Mic, Wallet } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand';
import { Button } from '@/components/button';
import { Pattern } from '@/components/pattern';
import { T } from '@/components/text';
import { open } from '@/lib/nav';
import { colors, GUTTER } from '@/theme';

const POINTS = [
  { icon: Mic, color: colors.coral, title: 'Catat pakai suara', text: 'Bilang saja, nanti kamu cek sebelum disimpan.' },
  { icon: Wallet, color: colors.yellow, title: 'Semua dompet di satu tempat', text: 'Tunai, bank, e-wallet, sampai investasi.' },
  { icon: HeartHandshake, color: colors.lavender, title: 'Bisa berdua', text: 'Patungan dan pelunasan bareng pasangan atau teman.' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Pattern name="dots" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.hero}>
          <Logo size={104} />
          <T weight="display" size={42} accessibilityRole="header">UangKU</T>
          <T size={17} color={colors.soft} center>Catat uang harian, semudah cerita ke teman.</T>
        </View>
        <View style={{ gap: 20 }}>
          {POINTS.map(({ icon: Icon, color, title, text }) => (
            <View key={title} style={styles.point}>
              <Icon size={26} color={color} />
              <View style={{ flex: 1 }}>
                <T weight="bold" size={16}>{title}</T>
                <T color={colors.soft}>{text}</T>
              </View>
            </View>
          ))}
        </View>
        <View style={{ gap: 12 }}>
          <Button tone="primary" testID="welcome-register" label="Daftar gratis" onPress={() => open('/register')} />
          <Button testID="welcome-login" label="Masuk" onPress={() => open('/login')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.plum },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: GUTTER + 4, gap: 32 },
  hero: { alignItems: 'center', gap: 10 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
