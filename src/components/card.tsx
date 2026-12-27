import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, sticker } from '@/theme';
import { Pattern, type PatternName } from './pattern';
import { T } from './text';

type CardProps = {
  children: ReactNode;
  color?: string;
  pattern?: PatternName;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Card({ children, color = colors.card, pattern, size = 'md', style, testID }: CardProps) {
  const radius = size === 'md' ? 24 : 16;
  return (
    <View testID={testID} style={[sticker[size], { backgroundColor: color, borderRadius: radius, padding: size === 'md' ? 18 : 14 }, style]}>
      {pattern ? (
        <View style={[StyleSheet.absoluteFill, { borderRadius: radius - 3, overflow: 'hidden' }]}>
          <Pattern name={pattern} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function SectionTitle({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={{ flex: 1 }}>
        <T weight="display" size={19} accessibilityRole="header">{title}</T>
        {text ? <T size={12} color={colors.muted}>{text}</T> : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
});
