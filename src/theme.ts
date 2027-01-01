import type { TextStyle, ViewStyle } from 'react-native';

/** Palet yang sama dengan UangKU versi web. */
export const colors = {
  canvas: '#161618',
  card: '#222226',
  raised: '#2C2C33',
  line: '#3A3A42',
  plum: '#372C44',
  white: '#FFFFFF',
  cream: '#FAF8F4',
  soft: '#D0CCDC',
  muted: '#A8A4B3',
  ink: '#111111',
  inkSoft: '#4A4656',
  yellow: '#FFD54F',
  mint: '#8AE8A8',
  /** Hanya untuk bidang warna. Teks oranye di latar gelap memakai `coral`. */
  orange: '#E85D26',
  coral: '#FF9B71',
  lavender: '#A78BFA',
  lavenderSoft: '#C4B5FD',
} as const;

/** Pilihan warna kartu dompet dan kategori. */
export const ACCENTS: Record<string, string> = {
  '#E85D26': 'Oranye',
  '#FFD54F': 'Kuning',
  '#8AE8A8': 'Hijau',
  '#60A5FA': 'Biru',
  '#A78BFA': 'Ungu',
  '#F472B6': 'Merah muda',
};

export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  display: 'Fredoka_600SemiBold',
} as const;

/** Bayangan tegas khas stiker: digeser, tanpa blur. Hanya untuk kartu utama dan tombol. */
export const sticker = {
  sm: { borderWidth: 2, borderColor: colors.ink, boxShadow: '3px 3px 0px #111111' },
  md: { borderWidth: 2.5, borderColor: colors.ink, boxShadow: '4px 4px 0px #111111' },
} satisfies Record<string, ViewStyle>;

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const GUTTER = 16;
export const TOUCH = 48;
