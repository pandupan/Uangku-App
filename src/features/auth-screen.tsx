import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';

import { Logo } from '@/components/brand';
import { IconButton } from '@/components/button';
import { Card } from '@/components/card';
import { Pattern } from '@/components/pattern';
import { goBack } from '@/components/screen';
import { T } from '@/components/text';
import { colors, GUTTER } from '@/theme';

type Props = { title: string; text: string; children: ReactNode; footer?: { text: string; action: string; onPress: () => void } };

/** Kerangka layar masuk, daftar, dan lupa kata sandi. */
export function AuthScreen({ title, text, children, footer }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Pattern name="dots" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.top}>
          <IconButton icon={ArrowLeft} label="Kembali" onPress={goBack} />
          <Logo size={34} />
          <T weight="display" size={20}>UangKU</T>
        </View>
        <View style={{ gap: 4 }}>
          <T weight="display" size={30} accessibilityRole="header">{title}</T>
          <T size={14} color={colors.soft}>{text}</T>
        </View>
        <Card style={{ gap: 16 }}>{children}</Card>
        {footer ? (
          <Pressable accessibilityRole="link" onPress={footer.onPress} style={styles.footer}>
            <T color={colors.soft} center>
              {footer.text} <T weight="extrabold" color={colors.yellow}>{footer.action}</T>
            </T>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.plum },
  content: { flexGrow: 1, paddingHorizontal: GUTTER, gap: 22 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  footer: { minHeight: 48, justifyContent: 'center' },
});
