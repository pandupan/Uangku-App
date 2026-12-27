import type { Option } from '@/components/fields';
import { WalletIcon } from '@/components/icons';
import { rupiah } from '@/lib/format';
import type { Category, PartnerWallet, Wallet } from '@/lib/types';

export const walletOptions = (wallets: Wallet[]): Option[] =>
  wallets.map((w) => ({ value: w.id, label: w.name, subtitle: rupiah(w.balance), icon: <WalletIcon icon={w.icon} type={w.type} size="sm" /> }));

/** Saldo dompet pasangan tidak ditampilkan. */
export const partnerWalletOptions = (wallets: PartnerWallet[]): Option[] =>
  wallets.map((w) => ({ value: w.id, label: w.name, subtitle: w.isSharedWithPartner ? 'Dibagikan' : 'Dompet pasangan', icon: <WalletIcon icon={w.icon} type={w.type} size="sm" /> }));

export const categoryOptions = (categories: Category[]): Option[] => categories.map((c) => ({ value: c.id, label: c.name, dot: c.color }));
