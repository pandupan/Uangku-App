import { ImagePlus, Search } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ChipGroup } from '@/components/button';
import { Notice } from '@/components/feedback';
import { AmountInput, Field, Input, Toggle } from '@/components/fields';
import { WalletIcon } from '@/components/icons';
import { useUpload } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { ColorField } from '@/components/swatches';
import { Balance, T } from '@/components/text';
import { api } from '@/lib/api';
import { errorText, useApp, useSave } from '@/lib/queries';
import type { Wallet, WalletType } from '@/lib/types';
import { findLogo, photoIcon, photoKey, WALLET_LOGOS, WALLET_TYPES, type WalletLogo } from '@/lib/wallet-logos';
import { colors } from '@/theme';

const PERSONAL_TYPES: WalletType[] = ['CASH', 'BANK', 'EWALLET', 'INVESTMENT'];
const SEARCH_FROM = 8;

/** Logo umum seperti "Bank lain" tidak dijadikan nama dompet. */
const logoName = (logo: WalletLogo | null) => (logo && !Object.values(WALLET_TYPES).some(({ icon }) => icon === logo.id) ? logo.label : '');

export type WalletValues = Pick<Wallet, 'name' | 'type' | 'icon' | 'color' | 'balance'>;

type Props = {
  wallet?: Wallet;
  onClose?: () => void;
  /** Untuk dompet yang belum dibuat: isiannya dikembalikan, tidak dikirim ke server. */
  onDraftSave?: (values: WalletValues) => void;
};

/** Tambah dompet, atau ubah bila `wallet` diisi. */
export function WalletFormScreen({ wallet, onClose = goBack, onDraftSave }: Props) {
  const app = useApp();
  const couple = app.coupleMode && !onDraftSave ? app.couple : null;
  const [initial] = useState(() => ({
    type: wallet?.type ?? 'BANK',
    // `null` selama belum diketik: namanya mengikuti logo yang dipilih.
    name: wallet?.name ?? null,
    icon: wallet?.icon ?? WALLET_TYPES.BANK.icon,
    color: wallet?.color ?? WALLET_TYPES.BANK.color,
    balance: wallet?.balance ?? 0,
    shared: wallet?.isSharedWithPartner ?? false,
  }));
  const [form, setForm] = useState(initial);
  const change = (changes: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...changes }));
    if (save.isError) save.reset();
  };

  const { type, icon, color, balance } = form;
  const logo = photoKey(icon) ? null : findLogo(icon, type);
  const name = form.name ?? logoName(logo);
  const types = couple || wallet?.type === 'SHARED' ? [...PERSONAL_TYPES, 'SHARED' as const] : PERSONAL_TYPES;
  const canShare = !!couple?.partnerId && type !== 'SHARED';
  const upload = useUpload('wallet', (key) => change({ icon: photoIcon(key) }));
  const save = useSave(async () => {
    const values = { name: name.trim(), type, icon, color };
    if (!values.name) throw new Error('Tulis nama dompetnya dulu ya.');
    if (onDraftSave) return onDraftSave({ ...values, balance });
    const body = {
      ...values,
      // Hanya dikirim bila diubah, supaya transaksi yang masuk sementara formulir terbuka tidak tertimpa.
      ...(balance !== wallet?.balance && { balance }),
      ...(canShare && { isSharedWithPartner: form.shared }),
    };
    return wallet ? api.patch(`/api/wallets/${wallet.id}`, body) : api.post('/api/wallets', body);
  }, () => onDraftSave || onClose());

  return (
    <FormScreen
      testID="wallet-form"
      title={wallet ? 'Ubah dompet' : 'Dompet baru'}
      onClose={onClose}
      dirty={(Object.keys(form) as (keyof typeof form)[]).some((key) => (wallet || key === 'name' || key === 'balance') && form[key] !== initial[key])}
      locked={save.isPending}
      footer={
        <>
          <Notice text={errorText(save.error ?? upload.error)} testID="wallet-form-error" />
          <Button tone="primary" testID="wallet-submit-btn" label="Simpan" loading={save.isPending} disabled={upload.isPending} onPress={() => save.mutate()} />
        </>
      }
    >
      <WalletCard color={color} icon={icon} type={type} raised>
        <T weight="bold" numberOfLines={1}>{name.trim() || 'Nama dompet'}</T>
        <Balance weight="display" size={20} fit value={balance} />
      </WalletCard>
      <Field label="Jenis" hint={type === 'SHARED' ? 'Kalian berdua bisa melihat dan memakainya.' : null}>
        <ChipGroup
          value={type}
          onChange={(next) => change({ type: next, color: WALLET_TYPES[next].color, ...(logo && { icon: WALLET_TYPES[next].icon }) })}
          options={types.map((value) => ({ value, label: WALLET_TYPES[value].label, testID: `wallet-type-${value}` }))}
        />
      </Field>
      <Field label="Nama">
        <Input testID="wallet-name-input" maxLength={60} value={name} onChangeText={(text) => change({ name: text })} placeholder="Misalnya Tabungan" />
      </Field>
      <Field label="Isinya sekarang" hint={wallet && !onDraftSave ? 'Kalau diubah, saldo langsung diganti tanpa membuat catatan.' : null}>
        <AmountInput testID="wallet-balance-input" value={balance} onChange={(next) => change({ balance: next })} />
      </Field>
      <LogoField type={type} selected={logo} onChange={({ id, color: logoColor }) => change({ icon: id, color: logoColor })} />
      <Button testID="wallet-photo-btn" icon={ImagePlus} label={upload.isPending ? 'Mengunggah foto' : logo ? 'Pakai foto sendiri' : 'Ganti foto'} loading={upload.isPending} onPress={() => upload.mutate('gallery')} />
      <ColorField value={color} extra={logo?.color ?? WALLET_TYPES[type].color} onChange={(next) => change({ color: next })} />
      {canShare ? <Toggle testID="wallet-share-toggle" label={`Bagikan ke ${couple?.partnerName ?? 'pasangan'}`} text="Saldonya ikut terlihat di halaman Berdua." value={form.shared} onChange={(shared) => change({ shared })} /> : null}
    </FormScreen>
  );
}

function LogoField({ type, selected, onChange }: { type: WalletType; selected: WalletLogo | null; onChange: (logo: WalletLogo) => void }) {
  const [query, setQuery] = useState('');
  // Dompet Bersama bisa berupa rekening atau e-wallet apa saja.
  const forType = WALLET_LOGOS.filter((logo) => logo.type === type || type === 'SHARED');
  const needle = query.trim().toLowerCase();
  const logos = WALLET_LOGOS.filter((logo) => (needle ? logo.label.toLowerCase().includes(needle) : forType.includes(logo) || logo === selected));
  return (
    <Field label="Logo">
      {forType.length > SEARCH_FROM ? <Input testID="wallet-logo-search" icon={Search} value={query} onChangeText={setQuery} placeholder="Cari bank atau e-wallet" autoCorrect={false} /> : null}
      <View style={styles.logos}>
        {logos.map((logo) => (
          <View key={logo.id} style={styles.logoCell}>
            <Pressable
              testID={`wallet-icon-option-${logo.id}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: logo === selected }}
              onPress={() => onChange(logo)}
              style={[styles.logo, logo === selected && { borderColor: colors.yellow }]}
            >
              <WalletIcon icon={logo.id} type={logo.type} />
              <T size={13} weight="semibold" center numberOfLines={2} maxFontSizeMultiplier={1.15}>{logo.label}</T>
            </Pressable>
          </View>
        ))}
      </View>
      {logos.length === 0 ? <T color={colors.muted}>Logonya belum ada. Pakai foto sendiri saja.</T> : null}
    </Field>
  );
}

/** Kartu satu dompet dengan garis atas sesuai warnanya. */
export function WalletCard({ color, icon, type, raised, children }: { color: string; icon: string; type: string; raised?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.card, { borderColor: color }, raised && { backgroundColor: colors.raised }]}>
      <WalletIcon icon={icon} type={type} size="lg" />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  logos: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  logoCell: { width: '25%', padding: 4 },
  logo: { alignItems: 'center', gap: 6, minHeight: 88, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.raised, paddingHorizontal: 2, paddingVertical: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 20, borderTopWidth: 8, padding: 16, backgroundColor: colors.card },
});
