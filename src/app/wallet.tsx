import { useLocalSearchParams } from 'expo-router';
import { ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badges';
import { Button, Chip } from '@/components/button';
import { Card } from '@/components/card';
import { Notice, SkeletonList } from '@/components/feedback';
import { Field, Input, MoneyInput, Toggle } from '@/components/fields';
import { WalletIcon } from '@/components/icons';
import { usePhotoUpload } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { Swatches } from '@/components/swatches';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { groupDigits, parseAmount, rupiah } from '@/lib/format';
import { errorText, useActiveCouple, useSave, useWallets } from '@/lib/queries';
import type { Wallet, WalletType } from '@/lib/types';
import { WALLET_BRANDS, WALLET_TYPES, walletTypeInfo, type BrandGroup } from '@/lib/wallet-brands';
import { colors } from '@/theme';

const GROUPS: { id: BrandGroup; label: string }[] = [
  { id: 'bank', label: 'Bank' },
  { id: 'ewallet', label: 'E-Wallet' },
  { id: 'investment', label: 'Investasi' },
  { id: 'general', label: 'Umum' },
];

export default function WalletScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, error } = useWallets();
  const editing = data?.wallets?.find((w) => w.id === id) ?? null;
  if (id && !editing) {
    const message = errorText(error) ?? (data ? 'Dompet tidak ditemukan.' : null);
    return <FormScreen title="Ubah Dompet">{message ? <Notice tone="error" text={message} /> : <SkeletonList />}</FormScreen>;
  }
  return <WalletForm editing={editing} />;
}

function WalletForm({ editing }: { editing: Wallet | null }) {
  const couple = useActiveCouple();
  const [name, setName] = useState(editing?.name ?? '');
  const [type, setType] = useState<WalletType>(editing?.type ?? 'BANK');
  const [icon, setIcon] = useState(editing?.icon || (editing ? walletTypeInfo(editing.type).icon : 'bca'));
  const [balance, setBalance] = useState(editing ? groupDigits(String(Math.max(0, editing.balance))) : '');
  const [balanceTouched, setBalanceTouched] = useState(false);
  const [color, setColor] = useState(editing?.color || walletTypeInfo(editing?.type ?? 'BANK').accent);
  const [shared, setShared] = useState(editing?.isSharedWithPartner ?? false);
  const [group, setGroup] = useState<BrandGroup>(WALLET_BRANDS.find((b) => b.id === icon)?.group ?? 'bank');
  const [problem, setProblem] = useState<string | null>(null);
  const photo = usePhotoUpload('wallet', (key) => setIcon(`img:${key}`));
  const types = (Object.keys(WALLET_TYPES) as WalletType[]).filter((t) => t !== 'SHARED' || couple || type === 'SHARED');

  const pickType = (next: WalletType) => {
    const info = walletTypeInfo(next);
    setType(next);
    setColor(info.accent);
    if (!icon.startsWith('img:')) setIcon(info.icon);
  };
  const pickBrand = (id: string) => {
    setIcon(id);
    const brand = WALLET_BRANDS.find((b) => b.id === id);
    if (editing || !brand || type === 'SHARED') return;
    if (brand.type !== 'SHARED' || couple) setType(brand.type);
  };

  const save = useSave(() => {
    const body = {
      name: name.trim(),
      type,
      color,
      icon,
      isSharedWithPartner: type === 'SHARED' || shared,
      // Saldo hanya dikirim bila memang diubah, supaya transaksi yang baru masuk tidak tertimpa.
      ...(!editing || balanceTouched ? { balance: parseAmount(balance) } : {}),
    };
    return editing ? api.patch(`/api/wallets/${editing.id}`, body) : api.post('/api/wallets', body);
  });
  const submit = () => {
    const invalid = name.trim() ? null : 'Nama dompet wajib diisi.';
    setProblem(invalid);
    if (!invalid) save.mutate(undefined, { onSuccess: goBack });
  };
  const shownBalance = editing && !balanceTouched ? editing.balance : parseAmount(balance);

  return (
    <FormScreen
      back
      title={editing ? 'Ubah Dompet' : 'Tambah Dompet'}
      footer={
        <>
          <Notice tone="error" text={problem ?? errorText(save.error)} />
          <Button testID="wallet-save" label={editing ? 'Simpan Dompet' : 'Tambah Dompet'} loading={save.isPending} disabled={photo.uploading} onPress={submit} />
        </>
      }
    >
      <Card color={colors.navy} pattern="topo" style={styles.preview}>
        <WalletIcon icon={icon} type={type} size="lg" />
        <View style={{ flex: 1 }}>
          <T weight="bold" numberOfLines={1}>{name.trim() || 'Nama Dompet'}</T>
          <T weight="display" size={20} money>{rupiah(shownBalance)}</T>
        </View>
        <Badge label={walletTypeInfo(type).label} color={color} />
      </Card>
      <Field label="Nama Dompet">
        <Input testID="wallet-name" value={name} onChangeText={setName} placeholder="Mis. BCA Utama, GoPay" maxLength={60} />
      </Field>
      <Field label="Tipe Dompet">
        <View style={styles.wrap}>
          {types.map((t) => <Chip key={t} testID={`wallet-type-${t}`} label={WALLET_TYPES[t].label} selected={t === type} onPress={() => pickType(t)} />)}
        </View>
      </Field>
      <Field label={editing ? 'Saldo Saat Ini' : 'Saldo Awal'} hint={editing ? 'Mengubah saldo di sini tidak tercatat sebagai transaksi.' : null}>
        <MoneyInput
          testID="wallet-balance"
          value={balance}
          onChange={(v) => {
            setBalance(v);
            setBalanceTouched(true);
          }}
        />
      </Field>
      <Field label="Logo">
        <View style={{ gap: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 3, paddingRight: 4 }}>
            {GROUPS.map((g) => <Chip key={g.id} label={g.label} selected={g.id === group} color={colors.lavenderSoft} onPress={() => setGroup(g.id)} />)}
          </ScrollView>
          <View style={styles.wrap}>
            {WALLET_BRANDS.filter((b) => b.group === group).map((b) => (
              <Pressable key={b.id} testID={`brand-${b.id}`} accessibilityRole="radio" accessibilityState={{ checked: b.id === icon }} accessibilityLabel={b.label} onPress={() => pickBrand(b.id)} style={[styles.brand, b.id === icon && { borderColor: colors.yellow }]}>
                <WalletIcon icon={b.id} size="md" />
                <T size={11} weight="bold" center numberOfLines={1}>{b.label}</T>
              </Pressable>
            ))}
          </View>
          <Button compact label="Pakai Foto Sendiri" icon={ImagePlus} color={colors.cream} loading={photo.uploading} style={{ alignSelf: 'flex-start' }} onPress={() => void photo.start()} />
          <Notice tone="error" text={photo.error} />
        </View>
      </Field>
      <Field label="Warna Kartu"><Swatches value={color} onChange={setColor} /></Field>
      {couple && type !== 'SHARED' ? <Toggle label="Bagikan ke Pasangan" text="Saldo dompet ini terlihat di Ruang Pasangan" value={shared} onChange={setShared} /> : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  brand: { width: 76, alignItems: 'center', gap: 5, paddingVertical: 9, paddingHorizontal: 4, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.card },
});
