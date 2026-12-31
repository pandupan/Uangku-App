import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, sticker } from '@/theme';
import { Pattern, type PatternName } from './pattern';
import { T } from './text';

type PanelProps = { title?: string; action?: ReactNode; children?: ReactNode; color?: string; style?: StyleProp<ViewStyle>; testID?: string };

/** Kotak polos untuk satu pertanyaan pengguna. */
export function Panel({ title, action, children, color = colors.card, style, testID }: PanelProps) {
  return (
    <View testID={testID} style={[styles.panel, { backgroundColor: color }, style]}>
      {title ? <SectionTitle title={title} action={action} /> : null}
      {children}
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.title}>
      <T weight="display" size={18} style={{ flex: 1 }} accessibilityRole="header">{title}</T>
      {action}
    </View>
  );
}

/** Kartu bergaris tebal, hanya untuk isi utama sebuah layar. */
export function StickerCard({ children, color, pattern, style, testID }: { children: ReactNode; color: string; pattern?: PatternName; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <View testID={testID} style={[sticker.md, styles.sticker, { backgroundColor: color }, style]}>
      {pattern ? <View style={styles.pattern}><Pattern name={pattern} /></View> : null}
      {children}
    </View>
  );
}

type RowProps = { icon: LucideIcon; title: string; text?: string; children?: ReactNode; testID?: string };

function RowBody({ icon: Icon, title, text, children }: RowProps) {
  return (
    <>
      <Icon size={22} color={colors.cream} strokeWidth={2} />
      <View style={{ flex: 1 }}>
        <T weight="bold">{title}</T>
        {text ? <T size={14} color={colors.muted}>{text}</T> : null}
      </View>
      {children}
    </>
  );
}

/** Baris menu: ikon, judul, penjelasan singkat, panah. */
export function MenuLink({ badge, onPress, testID, ...row }: Omit<RowProps, 'children'> & { badge?: number; onPress: () => void }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <RowBody {...row}>
        {badge ? <CountBadge count={badge} /> : null}
        <ChevronRight size={20} color={colors.muted} />
      </RowBody>
    </Pressable>
  );
}

/** Baris seperti `MenuLink`, tetapi dengan tombol atau keterangan sendiri di kanan. */
export function MenuRow({ testID, ...row }: RowProps) {
  return <View testID={testID} style={styles.row}><RowBody {...row} /></View>;
}

export function Menu({ children }: { children: ReactNode }) {
  return <Panel style={{ paddingVertical: 6 }}>{children}</Panel>;
}

export const Line = () => <View style={styles.line} />;

export function CountBadge({ count }: { count: number }) {
  return (
    <View style={styles.badge} accessibilityLabel={`${count} menunggu`}>
      <T weight="extrabold" size={12} color={colors.ink} money maxFontSizeMultiplier={1.1}>{count}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 20, padding: 18 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, marginTop: -8, marginBottom: 6 },
  sticker: { borderRadius: 24, padding: 18 },
  pattern: { ...StyleSheet.absoluteFill, borderRadius: 21, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10 },
  line: { height: 1, backgroundColor: colors.line },
  badge: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
});
