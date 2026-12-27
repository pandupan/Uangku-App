import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle cx={32} cy={32} r={30} fill="#FFF" />
      <Circle cx={32} cy={32} r={26} fill={colors.yellow} stroke={colors.ink} strokeWidth={3.5} />
      <Circle cx={32} cy={32} r={20} stroke={colors.ink} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 4" />
      <Circle cx={19} cy={35} r={3.5} fill={colors.orange} fillOpacity={0.55} />
      <Circle cx={45} cy={35} r={3.5} fill={colors.orange} fillOpacity={0.55} />
      <Circle cx={24} cy={27} r={3.2} fill={colors.ink} />
      <Circle cx={40} cy={27} r={3.2} fill={colors.ink} />
      <Circle cx={25} cy={25.8} r={1.1} fill="#FFF" />
      <Circle cx={41} cy={25.8} r={1.1} fill="#FFF" />
      <Path d="M24 36.5C26.5 41 37.5 41 40 36.5" stroke={colors.ink} strokeWidth={3.2} strokeLinecap="round" />
      <Path d="M32 6L34.5 11.5L40 14L34.5 16.5L32 22L29.5 16.5L24 14L29.5 11.5L32 6Z" transform="translate(15 -4) scale(0.55)" fill={colors.mint} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

/** Dua koin dengan hati, maskot Ruang Pasangan. */
export function CoupleArt({ width = 120 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 96) / 140} viewBox="0 0 140 96" fill="none">
      <Circle cx={46} cy={58} r={28} fill={colors.yellow} stroke={colors.ink} strokeWidth={3.5} />
      <Circle cx={38} cy={54} r={3} fill={colors.ink} />
      <Circle cx={54} cy={54} r={3} fill={colors.ink} />
      <Path d="M39 63C42 67 50 67 53 63" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={94} cy={58} r={28} fill={colors.mint} stroke={colors.ink} strokeWidth={3.5} />
      <Circle cx={86} cy={54} r={3} fill={colors.ink} />
      <Circle cx={102} cy={54} r={3} fill={colors.ink} />
      <Path d="M87 63C90 67 98 67 101 63" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
      <Path d="M70 42C70 42 56 32 56 22C56 16.5 60.5 13 65 13C67.8 13 69.2 14.5 70 16.5C70.8 14.5 72.2 13 75 13C79.5 13 84 16.5 84 22C84 32 70 42 70 42Z" fill={colors.orange} stroke={colors.ink} strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}
