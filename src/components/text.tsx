import { Text, type TextProps } from 'react-native';

import { rupiah } from '@/lib/format';
import { usePrefs } from '@/lib/store';
import { colors, fonts, tabular } from '@/theme';

type Props = TextProps & {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
  center?: boolean;
  /** Angka sama lebar, untuk nominal. */
  money?: boolean;
  /** Tetap satu baris: hurufnya mengecil bila nominalnya panjang. */
  fit?: boolean;
};

/** Teks dengan huruf UangKU: Plus Jakarta Sans untuk isi, Fredoka (`display`) untuk judul dan nominal besar. */
export function T({ size = 15, weight = 'medium', color = colors.cream, center, money, fit, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      minimumFontScale={0.5}
      style={[
        {
          fontFamily: fonts[weight],
          fontSize: size,
          lineHeight: Math.round(size * (weight === 'display' ? 1.25 : 1.45)),
          color,
          textAlign: center ? 'center' : undefined,
        },
        money && tabular,
        style,
      ]}
      {...rest}
    />
  );
}

export const HIDDEN = 'Rp\u00A0••••••';

/** Nominal sebagai teks, atau titik-titik bila pengguna menyembunyikan saldonya. */
export function useMoney() {
  const { balanceHidden } = usePrefs();
  return (value: number, signed = false) => (balanceHidden ? HIDDEN : `${signed && value > 0 ? '+' : ''}${rupiah(value)}`);
}

/** Nominal yang ikut tersembunyi saat pengguna menekan tombol mata. */
export function Balance({ value, signed, ...rest }: Props & { value: number; signed?: boolean }) {
  const money = useMoney();
  return <T money accessibilityLabel={usePrefs().balanceHidden ? 'Saldo disembunyikan' : undefined} {...rest}>{money(value, signed)}</T>;
}
