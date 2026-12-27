import type { WalletType } from './types';

export type BrandGroup = 'bank' | 'ewallet' | 'investment' | 'general';

export type WalletBrand = {
  id: string;
  label: string;
  group: BrandGroup;
  bg: string;
  fg: string;
  accent: string;
  code: string;
  type: WalletType;
};

const brand = (id: string, label: string, group: BrandGroup, bg: string, fg: string, accent: string, code: string, type: WalletType): WalletBrand => ({
  id, label, group, bg, fg, accent, code, type,
});

const W = '#FFFFFF';
const K = '#111111';

/** Daftar logo dompet. `id` harus sama dengan aplikasi web karena tersimpan di server. */
export const WALLET_BRANDS: WalletBrand[] = [
  brand('bca', 'BCA', 'bank', '#005BAA', W, '#38BDF8', 'BCA', 'BANK'),
  brand('mandiri', 'Mandiri', 'bank', '#003D79', W, '#FFB700', 'MDR', 'BANK'),
  brand('bri', 'BRI', 'bank', '#00529C', W, '#F37021', 'BRI', 'BANK'),
  brand('bni', 'BNI', 'bank', '#F15A22', W, '#006677', 'BNI', 'BANK'),
  brand('bsi', 'BSI', 'bank', '#00A39D', W, '#F8AD3C', 'BSI', 'BANK'),
  brand('cimb', 'CIMB Niaga', 'bank', '#790008', W, '#ED1C24', 'CIMB', 'BANK'),
  brand('jago', 'Bank Jago', 'bank', '#FFBF00', K, '#7C3AED', 'JAGO', 'BANK'),
  brand('seabank', 'SeaBank', 'bank', '#F26722', W, '#FFE066', 'SEA', 'BANK'),
  brand('blu', 'blu BCA', 'bank', '#00B5E2', W, '#005BAA', 'blu', 'BANK'),
  brand('jenius', 'Jenius', 'bank', '#00A5E5', W, '#BAE6FD', 'JNS', 'BANK'),
  brand('permata', 'Permata', 'bank', '#1B7D4F', W, '#B7E150', 'PMT', 'BANK'),
  brand('bank', 'Bank Umum', 'bank', '#A78BFA', K, '#FAF8F4', 'BANK', 'BANK'),
  brand('gopay', 'GoPay', 'ewallet', '#00AED6', W, '#00AA13', 'GP', 'EWALLET'),
  brand('ovo', 'OVO', 'ewallet', '#4C3494', W, '#C4B5FD', 'OVO', 'EWALLET'),
  brand('dana', 'DANA', 'ewallet', '#118EEA', W, '#BAE6FD', 'DANA', 'EWALLET'),
  brand('shopeepay', 'ShopeePay', 'ewallet', '#EE4D2D', W, '#FFD54F', 'SPay', 'EWALLET'),
  brand('linkaja', 'LinkAja', 'ewallet', '#E82529', W, '#FECACA', 'LA', 'EWALLET'),
  brand('ewallet', 'E-Wallet Umum', 'ewallet', '#E85D26', W, '#FFD54F', 'EW', 'EWALLET'),
  brand('bibit', 'Bibit', 'investment', '#00AB6B', W, '#8AE8A8', 'BBT', 'INVESTMENT'),
  brand('stockbit', 'Stockbit', 'investment', '#00AA5B', W, '#D9F99D', 'SB', 'INVESTMENT'),
  brand('ajaib', 'Ajaib', 'investment', '#1860F3', W, '#93C5FD', 'AJB', 'INVESTMENT'),
  brand('bareksa', 'Bareksa', 'investment', '#2E7D32', W, '#A5D6A7', 'BRK', 'INVESTMENT'),
  brand('pluang', 'Pluang', 'investment', '#1E3A8A', W, '#38BDF8', 'PLG', 'INVESTMENT'),
  brand('ipot', 'IPOT', 'investment', '#7C3AED', W, '#DDD6FE', 'IPOT', 'INVESTMENT'),
  brand('investment', 'Saham / Sekuritas', 'investment', '#10B981', K, W, 'INV', 'INVESTMENT'),
  brand('wallet', 'Tunai', 'general', '#FFD54F', K, W, 'RP', 'CASH'),
  brand('savings', 'Tabungan', 'general', '#8AE8A8', K, W, 'TBG', 'CASH'),
  brand('shared', 'Dompet Bersama', 'general', '#A78BFA', K, '#FFD54F', '2P', 'SHARED'),
  brand('credit-card', 'Kartu Kredit', 'general', '#E85D26', W, '#FFD54F', 'CC', 'BANK'),
];

const byId = new Map(WALLET_BRANDS.map((b) => [b.id, b]));
const ALIASES: Record<string, string> = { banknote: 'wallet', building: 'bank', smartphone: 'ewallet', users: 'shared', cash: 'wallet', sekuritas: 'investment' };

export const WALLET_TYPES: Record<WalletType, { label: string; code: string; accent: string; icon: string }> = {
  CASH: { label: 'Tunai', code: 'TUNAI', accent: '#8AE8A8', icon: 'wallet' },
  BANK: { label: 'Bank', code: 'BANK', accent: '#A78BFA', icon: 'bank' },
  EWALLET: { label: 'E-Wallet', code: 'E-WALLET', accent: '#E85D26', icon: 'ewallet' },
  INVESTMENT: { label: 'Sekuritas / Investasi', code: 'INVESTASI', accent: '#60A5FA', icon: 'investment' },
  SHARED: { label: 'Dompet Bersama', code: 'BERSAMA', accent: '#FFD54F', icon: 'shared' },
};

export const walletTypeInfo = (type: string) => WALLET_TYPES[type as WalletType] ?? WALLET_TYPES.CASH;

export function findBrand(icon: string, type?: string): WalletBrand {
  const key = icon.trim().toLowerCase();
  return byId.get(ALIASES[key] ?? key) ?? byId.get(walletTypeInfo(type ?? '').icon) ?? WALLET_BRANDS[0];
}
