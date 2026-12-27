import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, sticker, TOUCH } from '@/theme';
import { T } from './text';

const tap = () => {
  if (Platform.OS === 'android') void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click);
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  color?: string;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Tombol stiker: saat ditekan, tombol turun menutup bayangannya. */
export function Button({ label, onPress, color = colors.yellow, icon: Icon, loading, disabled, compact, style, testID }: ButtonProps) {
  const blocked = disabled || loading;
  const ink = color === colors.ink || color === colors.canvas || color === colors.card ? colors.cream : colors.ink;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!blocked, busy: !!loading }}
      disabled={blocked}
      hitSlop={compact ? 6 : 0}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        sticker.sm,
        styles.button,
        { backgroundColor: color, minHeight: compact ? 38 : TOUCH, paddingHorizontal: compact ? 14 : 20 },
        pressed && styles.pressed,
        blocked && !loading && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={ink} /> : Icon ? <Icon size={compact ? 15 : 18} color={ink} strokeWidth={2.5} /> : null}
      <T weight="extrabold" size={compact ? 12.5 : 14.5} color={ink} center style={{ flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  iconColor?: string;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
};

export function IconButton({ icon: Icon, label, onPress, color = colors.canvas, iconColor = colors.cream, disabled, loading, testID }: IconButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, { backgroundColor: color, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}
    >
      {loading ? <ActivityIndicator size="small" color={iconColor} /> : <Icon size={17} color={iconColor} strokeWidth={2.4} />}
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; color?: string; style?: StyleProp<ViewStyle>; testID?: string };

export function Chip({ label, selected, onPress, color = colors.yellow, style, testID }: ChipProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? color : colors.canvas }, selected && sticker.sm, style]}
    >
      <T weight="bold" size={13} color={selected ? colors.ink : colors.cream} center>{label}</T>
    </Pressable>
  );
}

export function ButtonRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 8 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: '0px 0px 0px #111111' },
  icon: { width: 38, height: 38, borderRadius: 13, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 15, borderRadius: 999, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
