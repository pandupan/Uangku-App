import { Text, type TextProps } from 'react-native';

import { colors, fonts, tabular } from '@/theme';

type Props = TextProps & {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
  center?: boolean;
  /** Angka sama lebar, untuk nominal. */
  money?: boolean;
};

/** Teks dengan huruf UangKU: Plus Jakarta Sans untuk isi, Fredoka (`display`) untuk judul dan nominal. */
export function T({ size = 14, weight = 'medium', color = colors.cream, center, money, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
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
