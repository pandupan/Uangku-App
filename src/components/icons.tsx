import { Image } from 'expo-image';
import {
  ArrowLeftRight, Banknote, Briefcase, Building2, Car, CircleEllipsis, CirclePlus, CreditCard, Gamepad2, Gift, HandCoins, HeartPulse,
  Receipt, ShoppingBag, Smartphone, Sparkles, Tag, TrendingUp, Users, Utensils, Wallet, type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { fileUrl } from '@/lib/api';
import { sessionHeaders } from '@/lib/auth';
import { findLogo, photoKey } from '@/lib/wallet-logos';
import { colors } from '@/theme';
import { T } from './text';

type RemoteImageProps = { fileKey: string; style?: StyleProp<ImageStyle>; label?: string; contain?: boolean; onError?: () => void };

/** Gambar dari penyimpanan UangKU, diminta atas nama pengguna yang sedang masuk. */
export function RemoteImage({ fileKey, style, label, contain, onError }: RemoteImageProps) {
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
      onError={onError}
    />
  );
}

const SIZES = { xs: 22, sm: 28, md: 36, lg: 48 };

/** Logo bank atau e-wallet: kotak berwarna dengan kode singkatnya, atau foto pilihan pengguna. */
export function WalletIcon({ icon, type, size = 'md' }: { icon: string; type: string; size?: keyof typeof SIZES }) {
  const px = SIZES[size];
  const box = { width: px, height: px, borderRadius: px * 0.28 };
  const photo = photoKey(icon);
  if (photo) return <RemoteImage fileKey={photo} style={box} />;
  const { code, color, textColor } = findLogo(icon, type);
  return (
    <View style={[box, { backgroundColor: color, alignItems: 'center', justifyContent: 'center' }]}>
      <T weight="extrabold" size={px * (code.length === 2 ? 0.38 : code.length === 3 ? 0.31 : 0.25)} color={textColor} maxFontSizeMultiplier={1}>{code}</T>
    </View>
  );
}

const DOMAIN_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils, car: Car, 'shopping-bag': ShoppingBag, receipt: Receipt, 'gamepad-2': Gamepad2, 'heart-pulse': HeartPulse,
  briefcase: Briefcase, sparkles: Sparkles, gift: Gift, 'plus-circle': CirclePlus, 'circle-ellipsis': CircleEllipsis, banknote: Banknote,
  building: Building2, bank: Building2, smartphone: Smartphone, ewallet: Smartphone, 'credit-card': CreditCard, users: Users, shared: Users,
  loan: HandCoins, transfer: ArrowLeftRight, investment: TrendingUp, 'trending-up': TrendingUp, wallet: Wallet,
};

/** Ikon kategori atau jenis catatan. Nama yang tidak dikenal memakai label. */
export function DomainIcon({ name, color = colors.cream, size = 20 }: { name?: string | null; color?: string; size?: number }) {
  const Icon = DOMAIN_ICONS[name ?? ''] ?? Tag;
  return <Icon size={size} color={color} strokeWidth={2.2} />;
}

/** Ikon di dalam kotak. Tanpa `background`, ikonnya yang berwarna. */
export function IconBox({ name, color = colors.yellow, background }: { name?: string | null; color?: string; background?: string }) {
  return (
    <View style={[styles.box, { backgroundColor: background ?? colors.raised }]}>
      <DomainIcon name={name} color={background ? colors.ink : color} />
    </View>
  );
}

/** Foto profil, atau huruf pertama nama bila belum ada foto. */
export function Avatar({ name, image, size = 44 }: { name: string; image?: string | null; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <T weight="display" size={size * 0.42} color={colors.ink} maxFontSizeMultiplier={1}>{name.trim().charAt(0).toUpperCase() || '?'}</T>
      {image ? <RemoteImage fileKey={image} style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
