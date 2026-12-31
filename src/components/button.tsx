import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import { useRef, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { colors, sticker, TOUCH } from '@/theme';
import { T } from './text';

const tap = () => {
  if (Platform.OS === 'android') void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click);
};

/** `quiet` dan `danger` polos. Sisanya stiker: satu yang kuning adalah aksi utama layar. */
const TONES = {
  primary: { background: colors.yellow, text: colors.ink },
  mint: { background: colors.mint, text: colors.ink },
  white: { background: colors.white, text: colors.ink },
  lavender: { background: colors.lavenderSoft, text: colors.ink },
  quiet: { background: colors.raised, text: colors.cream },
  danger: { background: colors.raised, text: colors.coral },
} as const;

type ButtonProps = {
  label: string;
  onPress: () => void;
  tone?: keyof typeof TONES;
  icon?: LucideIcon;
  iconColor?: string;
  /** Gambar sebagai ganti ikon, misalnya logo. */
  art?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  /** Isi lebar yang tersisa di dalam baris tombol. */
  fill?: boolean;
  testID?: string;
};

const DOUBLE_TAP_MS = 400;

/** Tombol stiker turun menutup bayangannya saat ditekan. */
export function Button({ label, onPress, tone = 'quiet', icon: Icon, iconColor, art, loading, disabled, fill, testID }: ButtonProps) {
  const { background, text } = TONES[tone];
  const flat = tone === 'quiet' || tone === 'danger';
  const blocked = disabled || loading;
  const lastPress = useRef(0);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!blocked, busy: !!loading }}
      disabled={blocked}
      onPress={() => {
        // Ketukan ganda bisa datang sebelum `loading` tampil, padahal menyimpan cukup sekali.
        const now = Date.now();
        if (now - lastPress.current < DOUBLE_TAP_MS) return;
        lastPress.current = now;
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.button, !flat && sticker.sm, { backgroundColor: background }, fill && styles.fill, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {loading ? <ActivityIndicator size="small" color={text} /> : Icon ? <Icon size={18} color={iconColor ?? text} strokeWidth={2.4} /> : art}
      <T weight="extrabold" color={text} center style={{ flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

/** Tombol berdampingan dengan lebar sama. */
export function ButtonRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

type IconButtonProps = { icon: LucideIcon; label: string; onPress: () => void; color?: string; background?: string; disabled?: boolean; testID?: string };

export function IconButton({ icon: Icon, label, onPress, color = colors.cream, background = colors.raised, disabled, testID }: IconButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, { backgroundColor: background }, pressed && { opacity: 0.6 }, disabled && styles.disabled]}
    >
      <Icon size={20} color={color} strokeWidth={2.2} />
    </Pressable>
  );
}

/** Tautan teks kuning di dalam halaman. */
export function TextLink({ label, onPress, color = colors.yellow, center, testID }: { label: string; onPress: () => void; color?: string; center?: boolean; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="link" hitSlop={8} onPress={onPress} style={({ pressed }) => [styles.link, center && { alignSelf: 'center' }, pressed && { opacity: 0.6 }]}>
      <T weight="bold" color={color}>{label}</T>
    </Pressable>
  );
}

type ChipProps = { label: string; selected?: boolean; onPress: () => void; icon?: ReactNode; trailing?: ReactNode; fill?: boolean; testID?: string };

export function Chip({ label, selected = false, onPress, icon, trailing, fill, testID }: ChipProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && { backgroundColor: colors.yellow }, fill && styles.fill, pressed && !selected && { opacity: 0.7 }]}
    >
      {icon}
      <T weight="bold" size={14} color={selected ? colors.ink : colors.cream} numberOfLines={fill ? 2 : 1} center style={{ flexShrink: 1 }}>{label}</T>
      {trailing}
    </Pressable>
  );
}

export type ChipOption<V extends string> = { value: V; label: string; icon?: ReactNode; testID?: string };

/** Pilihan tunggal berbentuk chip. `fill` membaginya rata selebar wadah, untuk 2 sampai 4 pilihan. */
export function ChipGroup<V extends string>({ options, value, onChange, fill }: { options: readonly ChipOption<V>[]; value: V | null; onChange: (value: V) => void; fill?: boolean }) {
  return (
    <View style={fill ? styles.row : styles.wrap}>
      {options.map((option) => (
        <Chip key={option.value} testID={option.testID} label={option.label} icon={option.icon} fill={fill} selected={option.value === value} onPress={() => onChange(option.value)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: TOUCH, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 2, borderColor: 'transparent' },
  fill: { flex: 1, minWidth: 0, paddingHorizontal: 8 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: '0px 0px 0px #111111' },
  disabled: { opacity: 0.55 },
  row: { flexDirection: 'row', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, maxWidth: '100%', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: colors.raised },
});
