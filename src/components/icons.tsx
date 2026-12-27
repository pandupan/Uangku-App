import { Image } from 'expo-image';
import {
  ArrowLeftRight, Banknote, Briefcase, Car, CircleEllipsis, CirclePlus, CreditCard, Gamepad2, Gift, HeartPulse, Landmark,
  Receipt, ShoppingBag, Smartphone, Sparkles, Tag, TrendingUp, Users, Utensils, Wallet, type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { fileUrl } from '@/lib/api';
import { sessionHeaders } from '@/lib/auth';
import { findBrand, type WalletBrand } from '@/lib/wallet-brands';
import { colors, fonts } from '@/theme';
import { T } from './text';

/** Gambar dari penyimpanan UangKU, diminta atas nama pengguna yang sedang masuk. */
export function RemoteImage({ fileKey, style, label, contain }: { fileKey: string; style?: StyleProp<ImageStyle>; label?: string; contain?: boolean }) {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    let alive = true;
    void sessionHeaders().then((h) => alive && setHeaders(h));
    return () => {
      alive = false;
    };
  }, []);
  // Sesi hanya dikirim ke server UangKU, bukan ke alamat luar seperti foto profil Google.
  const external = /^https?:\/\//.test(fileKey);
  return (
    <Image
      source={external ? { uri: fileKey } : headers ? { uri: fileUrl(fileKey), headers } : null}
      style={style}
      contentFit={contain ? 'contain' : 'cover'}
      transition={150}
      accessibilityLabel={label}
    />
  );
}

const SIZES = { xs: 22, sm: 28, md: 36, lg: 48 };

export function WalletIcon({ icon, type, size = 'md' }: { icon: string; type?: string; size?: keyof typeof SIZES }) {
  const px = SIZES[size];
  if (icon.startsWith('img:')) {
    return <RemoteImage fileKey={icon.slice(4)} style={{ width: px, height: px, borderRadius: px * 0.3, borderWidth: 1.5, borderColor: colors.ink }} />;
  }
  const b = findBrand(icon, type);
  return (
    <Svg width={px} height={px} viewBox="0 0 40 40" fill="none">
      <Rect x={2} y={2} width={36} height={36} rx={10} fill={b.bg} stroke={colors.ink} strokeWidth={2.5} />
      {brandArt(b)}
    </Svg>
  );
}

/** Kode singkat; `y` adalah titik tengah huruf. */
const code = (b: WalletBrand, y: number, size: number) => (
  <SvgText x={20} y={y + size * 0.35} textAnchor="middle" fill={b.fg} fontSize={size} fontFamily={fonts.display}>{b.code}</SvgText>
);

const outline = (width: number, art: ReactNode) => (
  <G stroke={colors.ink} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{art}</G>
);

function brandArt(b: WalletBrand): ReactNode {
  const a = b.accent;
  const line = { stroke: a, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  switch (b.id) {
    case 'bca':
      return <><Path {...line} d="M27 7C31 10 33 14.5 33 19" strokeOpacity={0.65} strokeWidth={2.4} /><Path {...line} d="M23 9.5C26 11.5 28 14.5 28 18" strokeOpacity={0.45} strokeWidth={2} />{code(b, 22.5, 12.5)}</>;
    case 'mandiri':
      return <><Path {...line} d="M7 14C13 9 20 9 26 13.5C29 15.8 32 14.5 34.5 11.5" strokeWidth={3.2} />{code(b, 26.5, 11)}</>;
    case 'bri':
      return <><Path d="M26 4H35V13L26 4Z" fill={a} />{code(b, 21.5, 12.5)}</>;
    case 'bni':
      return <><Rect x={14} y={6.5} width={12} height={6} rx={2} fill={a} />{code(b, 24, 12.5)}</>;
    case 'bsi':
      return <><Circle cx={30} cy={10} r={3.4} fill={a} />{code(b, 22.5, 12.5)}</>;
    case 'cimb':
      return <><Path d="M5 10L14 10L10 15L5 15Z" fill={a} />{code(b, 23.5, 10)}</>;
    case 'jago':
      return <><Path {...line} d="M13 28C16 31.5 24 31.5 27 28" strokeWidth={2.8} />{code(b, 18.5, 10)}</>;
    case 'seabank':
      return <><Path {...line} d="M8 29C12 26 16 32 20 29C24 26 28 32 32 29" strokeWidth={2.4} />{code(b, 18, 12)}</>;
    case 'blu':
      return <><Circle cx={30} cy={11} r={3.2} fill={a} />{code(b, 22.5, 13.5)}</>;
    case 'jenius':
      return <><Circle cx={11} cy={10} r={2.1} fill={a} /><Circle cx={17} cy={10} r={2.1} fill="#FFF" />{code(b, 24, 11.5)}</>;
    case 'permata':
      return <><Path d="M20 6L26 11.5L20 17L14 11.5Z" fill={a} />{code(b, 27, 10.5)}</>;
    case 'gopay':
      return <><Circle cx={20} cy={12.5} r={4.2} stroke="#FFF" strokeWidth={2.5} /><Circle cx={20} cy={12.5} r={1.7} fill={a} />{code(b, 26.5, 12)}</>;
    case 'ovo':
      return <><Circle cx={20} cy={20} r={13.5} stroke={a} strokeOpacity={0.45} strokeWidth={2} />{code(b, 20.5, 12.5)}</>;
    case 'dana':
      return <><Path {...line} d="M8 12C13 9 18 14 23 11.5C27 9.5 30 11 32 12.5" strokeWidth={2.4} />{code(b, 24.5, 10)}</>;
    case 'shopeepay':
      return <><Path {...line} d="M15 11.5C15 8.8 17.2 7 20 7C22.8 7 25 8.8 25 11.5" strokeWidth={2.4} />{code(b, 23.5, 10)}</>;
    case 'linkaja':
      return <><Rect x={12} y={7.5} width={16} height={7} rx={3.5} stroke={a} strokeWidth={2.2} />{code(b, 25.5, 12.5)}</>;
    case 'bibit':
      return <><Path d="M20 16C20 10.5 24 8 28.5 8.5C28 13 25 16 20 16Z" fill={a} /><Path d="M20 16C20 11.5 16.5 9.5 12.5 10C13 13.8 15.8 16 20 16Z" fill="#FFF" />{code(b, 27, 10.5)}</>;
    case 'stockbit':
      return <><Path {...line} d="M11 16L16.5 11.5L21 14L28.5 8.5" strokeWidth={2.5} />{code(b, 26.5, 12.5)}</>;
    case 'ajaib':
      return <><Path {...line} d="M13 14.5L20 8L27 14.5" strokeWidth={2.8} />{code(b, 26, 11.5)}</>;
    case 'bareksa':
      return <><Rect x={12} y={10.5} width={3.5} height={6} rx={1.2} fill={a} /><Rect x={18.2} y={7.5} width={3.5} height={9} rx={1.2} fill="#FFF" /><Rect x={24.5} y={5.5} width={3.5} height={11} rx={1.2} fill={a} />{code(b, 27, 10.5)}</>;
    case 'pluang':
      return <><Circle cx={20} cy={12} r={4.5} stroke={a} strokeWidth={2.4} />{code(b, 26.5, 11)}</>;
    case 'ipot':
      return <><Circle cx={13} cy={11} r={2.2} fill={a} /><Circle cx={20} cy={11} r={2.2} fill="#FFF" /><Circle cx={27} cy={11} r={2.2} fill={a} />{code(b, 25, 10.5)}</>;
    case 'bank':
      return outline(2.3, <><Path d="M9.5 16L20 9.5L30.5 16H9.5Z" fill="#FAF8F4" /><Path d="M13 16V26M20 16V26M27 16V26M9.5 28.5H30.5" /></>);
    case 'ewallet':
      return outline(2.2, <><Rect x={13} y={10} width={14} height={20} rx={3.5} fill="#FAF8F4" /><Circle cx={20} cy={19} r={3.2} fill={a} /><Path d="M18 26.5H22" /></>);
    case 'investment':
      return outline(2.3, <Path d="M10 27.5H30M11 23L17 17L21.5 20.5L29 12M24 12H29V17" />);
    case 'wallet':
      return outline(2.2, <><Rect x={9.5} y={12.5} width={21} height={16} rx={3.5} fill="#FAF8F4" /><Path d="M23.5 18H30.5V23H23.5C22.1 23 21 21.9 21 20.5C21 19.1 22.1 18 23.5 18Z" fill={colors.mint} /></>);
    case 'savings':
      return <><Circle cx={20} cy={20} r={9.5} fill="#FAF8F4" stroke={colors.ink} strokeWidth={2.2} /><SvgText x={20} y={24} textAnchor="middle" fill={colors.ink} fontSize={10.5} fontFamily={fonts.display}>Rp</SvgText></>;
    case 'shared':
      return outline(2.2, <><Circle cx={15} cy={16} r={4} fill={colors.yellow} /><Circle cx={25} cy={16} r={4} fill={colors.mint} /><Path d="M9.5 28C10.5 24 13 22.5 15.5 22.5C18 22.5 20 24 20.5 28" fill={colors.yellow} /><Path d="M19.5 28C20 24 22 22.5 24.5 22.5C27 22.5 29.5 24 30.5 28" fill={colors.mint} /></>);
    case 'credit-card':
      return outline(2.2, <><Rect x={9} y={12} width={22} height={16} rx={3.2} fill="#FAF8F4" /><Path d="M9.5 17.5H30.5" /><Rect x={13} y={21.5} width={5} height={3.2} rx={1} fill={a} /></>);
    default:
      return code(b, 20.5, 11);
  }
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils, car: Car, 'shopping-bag': ShoppingBag, receipt: Receipt, 'gamepad-2': Gamepad2, 'heart-pulse': HeartPulse,
  briefcase: Briefcase, sparkles: Sparkles, gift: Gift, 'plus-circle': CirclePlus, 'circle-ellipsis': CircleEllipsis, banknote: Banknote,
  building: Landmark, bank: Landmark, smartphone: Smartphone, ewallet: Smartphone, 'credit-card': CreditCard, users: Users, shared: Users,
  transfer: ArrowLeftRight, investment: TrendingUp, 'trending-up': TrendingUp, wallet: Wallet,
};

export function CategoryIcon({ name, color, size = 42 }: { name?: string | null; color?: string | null; size?: number }) {
  const Icon = CATEGORY_ICONS[name ?? ''] ?? Tag;
  return (
    <View style={[styles.category, { width: size, height: size, backgroundColor: color || colors.yellow }]}>
      <Icon size={size * 0.45} color={colors.ink} strokeWidth={2.4} />
    </View>
  );
}

const AVATAR_COLORS = [colors.yellow, colors.mint, colors.lavender, colors.orange];

export function Avatar({ name, image, size = 40 }: { name: string; image?: string | null; size?: number }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0]?.[0] ?? '?')).toUpperCase();
  const hue = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_COLORS.length;
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: AVATAR_COLORS[hue] }]}>
      <T weight="display" size={size * 0.38} color={colors.ink}>{initials}</T>
      {image ? <RemoteImage fileKey={image} style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  category: { borderRadius: 13, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatar: { borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
