import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, Pattern as SvgPattern, Rect } from 'react-native-svg';

const DARK = 'rgba(17,17,17,0.08)';

const TILES = {
  /** Batik kawung untuk kartu saldo. */
  kawung: {
    w: 48,
    h: 48,
    art: (
      <>
        <Ellipse cx={24} cy={12} rx={6} ry={10} stroke={DARK} strokeWidth={1.5} fill="none" />
        <Ellipse cx={24} cy={36} rx={6} ry={10} stroke={DARK} strokeWidth={1.5} fill="none" />
        <Ellipse cx={12} cy={24} rx={10} ry={6} stroke={DARK} strokeWidth={1.5} fill="none" />
        <Ellipse cx={36} cy={24} rx={10} ry={6} stroke={DARK} strokeWidth={1.5} fill="none" />
        <Circle cx={24} cy={24} r={2.5} fill={DARK} />
      </>
    ),
  },
  dots: { w: 20, h: 20, art: <Circle cx={10} cy={10} r={1.3} fill="rgba(255,255,255,0.18)" /> },
  plus: {
    w: 32,
    h: 32,
    art: <Path d="M16 12v8M12 16h8" stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} strokeLinecap="round" />,
  },
  topo: {
    w: 240,
    h: 120,
    art: (
      <>
        <Path d="M-10 90C50 60 110 115 175 82C210 65 230 95 250 78" stroke="rgba(167,139,250,0.16)" strokeWidth={1.5} fill="none" />
        <Path d="M-10 110C55 82 115 130 185 98C215 84 232 108 250 96" stroke="rgba(167,139,250,0.12)" strokeWidth={1.5} fill="none" />
        <Path d="M130 -8C155 24 195 16 225 42C238 52 245 45 252 58" stroke="rgba(167,139,250,0.14)" strokeWidth={1.5} fill="none" />
      </>
    ),
  },
};

export type PatternName = keyof typeof TILES;

/** Motif latar yang mengisi penuh induknya. Induk perlu `overflow: 'hidden'` bila bersudut bulat. */
export function Pattern({ name }: { name: PatternName }) {
  const id = `p${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { w, h, art } = TILES[name];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <SvgPattern id={id} width={w} height={h} patternUnits="userSpaceOnUse">
            {art}
          </SvgPattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
