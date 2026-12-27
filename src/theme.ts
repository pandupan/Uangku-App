import type { TextStyle, ViewStyle } from 'react-native';

/** Palet yang sama dengan UangKU versi web. */
export const colors = {
  canvas: '#161618',
  card: '#222226',
  cardRaised: '#2C2C33',
  plum: '#372C44',
  navy: '#1E1C36',
  white: '#FFFFFF',
  cream: '#FAF8F4',
  ink: '#111111',
  muted: '#A8A4B3',
  soft: '#D0CCDC',
  inkMuted: '#524E5E',
  yellow: '#FFD54F',
  orange: '#E85D26',
  mint: '#8AE8A8',
  lavender: '#A78BFA',
  lavenderSoft: '#C4B5FD',
  warningText: '#FF9B71',
  line: '#343440',
} as const;

/** Pilihan warna kartu dompet dan kategori. */
export const ACCENTS = ['#FFD54F', '#8AE8A8', '#E85D26', '#A78BFA', '#60A5FA', '#F472B6'];

export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  display: 'Fredoka_700Bold',
} as const;

/** Bayangan tegas khas stiker: digeser, tanpa blur. */
export const sticker = {
  sm: { borderWidth: 2, borderColor: colors.ink, boxShadow: '2px 2px 0px #111111' },
  md: { borderWidth: 2.5, borderColor: colors.ink, boxShadow: '4px 4px 0px #111111' },
} satisfies Record<string, ViewStyle>;

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const GUTTER = 16;
export const TOUCH = 48;
