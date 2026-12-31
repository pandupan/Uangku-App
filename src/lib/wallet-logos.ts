import type { WalletType } from './types';

export type WalletLogo = {
  /** Kunci yang tersimpan di server, jadi harus sama dengan aplikasi web. */
  id: string;
  label: string;
  /** Tulisan pendek di dalam logo. */
  code: string;
  color: string;
  textColor: string;
  /** Jenis dompet yang menawarkan logo ini. */
  type: WalletType;
};

const group = (type: WalletType, rows: [id: string, label: string, code: string, color: string, textColor?: string][]) =>
  rows.map(([id, label, code, color, textColor = '#FFFFFF']): WalletLogo => ({ id, label, code, color, textColor, type }));

export const WALLET_LOGOS: WalletLogo[] = [
  ...group('CASH', [
    ['wallet', 'Tunai', 'RP', '#FFD54F', '#111111'],
    ['savings', 'Tabungan', 'TBG', '#8AE8A8', '#111111'],
  ]),
  ...group('BANK', [
    ['bca', 'BCA', 'BCA', '#005BAA'],
    ['mandiri', 'Mandiri', 'MDR', '#003D79', '#FFB700'],
    ['bri', 'BRI', 'BRI', '#00529C'],
    ['bni', 'BNI', 'BNI', '#F15A22'],
    ['bsi', 'BSI', 'BSI', '#00A39D'],
    ['cimb', 'CIMB Niaga', 'CIMB', '#790008'],
    ['jago', 'Bank Jago', 'JAGO', '#FFBF00', '#111111'],
    ['seabank', 'SeaBank', 'SEA', '#F26722'],
    ['blu', 'blu BCA', 'blu', '#00B5E2'],
    ['jenius', 'Jenius', 'JNS', '#00A5E5'],
    ['permata', 'Permata', 'PMT', '#1B7D4F'],
    ['bank', 'Bank lain', 'BANK', '#A78BFA', '#111111'],
    ['credit-card', 'Kartu kredit', 'CC', '#E85D26'],
  ]),
  ...group('EWALLET', [
    ['gopay', 'GoPay', 'GP', '#00AED6'],
    ['ovo', 'OVO', 'OVO', '#4C3494'],
    ['dana', 'DANA', 'DANA', '#118EEA'],
    ['shopeepay', 'ShopeePay', 'SPay', '#EE4D2D'],
    ['linkaja', 'LinkAja', 'LA', '#E82529'],
    ['ewallet', 'E-wallet lain', 'EW', '#E85D26'],
  ]),
  ...group('INVESTMENT', [
    ['bibit', 'Bibit', 'BBT', '#00AB6B'],
    ['stockbit', 'Stockbit', 'SB', '#00AA5B'],
    ['ajaib', 'Ajaib', 'AJB', '#1860F3'],
    ['bareksa', 'Bareksa', 'BRK', '#2E7D32'],
    ['pluang', 'Pluang', 'PLG', '#1E3A8A'],
    ['ipot', 'IPOT', 'IPOT', '#7C3AED'],
    ['investment', 'Investasi lain', 'INV', '#10B981', '#111111'],
  ]),
  ...group('SHARED', [['shared', 'Berdua', '2P', '#A78BFA', '#111111']]),
];

/** Nama, warna awal, dan logo awal tiap jenis dompet. */
export const WALLET_TYPES: Record<WalletType, { label: string; color: string; icon: string }> = {
  CASH: { label: 'Tunai', color: '#8AE8A8', icon: 'wallet' },
  BANK: { label: 'Bank', color: '#A78BFA', icon: 'bank' },
  EWALLET: { label: 'E-wallet', color: '#E85D26', icon: 'ewallet' },
  INVESTMENT: { label: 'Investasi', color: '#60A5FA', icon: 'investment' },
  SHARED: { label: 'Dompet Bersama', color: '#FFD54F', icon: 'shared' },
};

const byId = new Map(WALLET_LOGOS.map((logo) => [logo.id, logo]));
/** Kunci dari versi lama aplikasi dan dari hasil catatan suara. */
const OLD_IDS: Record<string, string> = { banknote: 'wallet', cash: 'wallet', building: 'bank', smartphone: 'ewallet', users: 'shared', sekuritas: 'investment' };

export function findLogo(icon: string, type: string): WalletLogo {
  const id = icon.trim().toLowerCase();
  return byId.get(OLD_IDS[id] ?? id) ?? byId.get(WALLET_TYPES[type as WalletType]?.icon) ?? WALLET_LOGOS[0];
}

/** Foto sendiri disimpan sebagai "img:" diikuti kunci berkasnya. */
const PHOTO = 'img:';
export const photoIcon = (key: string) => PHOTO + key;
export const photoKey = (icon: string) => (icon.startsWith(PHOTO) ? icon.slice(PHOTO.length) : null);
