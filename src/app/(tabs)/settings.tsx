import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Camera, ChevronRight, Download, HeartHandshake, LogOut, Send, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badges';
import { Button } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { Notice, Skeleton } from '@/components/feedback';
import { Field, Input, Toggle } from '@/components/fields';
import { Avatar } from '@/components/icons';
import { usePhotoUpload } from '@/components/photo-field';
import { TabScreen } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { T } from '@/components/text';
import { VerifyEmail } from '@/features/verify-email';
import { api } from '@/lib/api';
import { authClient, runAuth } from '@/lib/auth';
import { currentMonth, rupiah } from '@/lib/format';
import { errorText, useActiveCouple, useProfile, useSave } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useRefresh } from '@/lib/use-refresh';
import { colors, TOUCH } from '@/theme';

export default function Settings() {
  const { data, error } = useProfile();
  const refresh = useRefresh();
  const couple = useActiveCouple();
  const user = data?.user;
  return (
    <TabScreen eyebrow="Akun & Preferensi" title="Pengaturan" {...refresh}>
      <Notice tone="error" text={errorText(error)} />
      {user ? (
        <>
          <Profile key={user.id} user={user} />
          {user.emailVerified ? null : <VerifyEmail email={user.email} />}
          <Card style={{ paddingVertical: 6 }}>
            <LinkRow icon={HeartHandshake} title="Ruang Pasangan" text={couple ? (couple.partnerName ? `Bersama ${couple.partnerName}` : 'Menunggu pasangan bergabung') : 'Belum terhubung'} onPress={() => router.navigate('/couple')} />
            <View style={styles.line} />
            <LinkRow icon={Download} title="Ekspor Data" text="Unduh riwayat sebagai CSV atau JSON" onPress={() => router.push({ pathname: '/export', params: { month: currentMonth() } })} />
          </Card>
          <Recap user={user} />
        </>
      ) : error ? null : <><Skeleton height={230} /><Skeleton height={130} /></>}
      <Logout />
      <T size={12} color={colors.muted} center>UangKU {Constants.expoConfig?.version}</T>
    </TabScreen>
  );
}

function Profile({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const save = useSave((patch: Partial<User>) => api.patch('/api/profile', patch));
  const photo = usePhotoUpload('avatar', (image) => save.mutateAsync({ image }));
  const trimmed = name.trim();
  return (
    <Card style={{ gap: 16 }}>
      <View style={styles.row}>
        <Avatar name={user.name} image={user.image} size={60} />
        <View style={{ flex: 1 }}>
          <T weight="display" size={18} numberOfLines={1}>{user.name}</T>
          <T size={13} color={colors.muted} numberOfLines={1}>{user.email}</T>
          <View style={{ flexDirection: 'row', marginTop: 5 }}>
            <Badge label={user.emailVerified ? 'Email terverifikasi' : 'Email belum terverifikasi'} color={user.emailVerified ? colors.mint : colors.yellow} />
          </View>
        </View>
      </View>
      <Button label="Ganti Foto" icon={Camera} color={colors.cream} loading={photo.uploading} onPress={() => void photo.start()} />
      <Notice tone="error" text={photo.error} />
      <Field label="Nama Lengkap">
        <Input testID="profile-name" value={name} onChangeText={setName} maxLength={100} autoComplete="name" />
      </Field>
      <Notice tone="error" text={errorText(save.error)} />
      {trimmed && trimmed !== user.name ? <Button testID="profile-save" label="Simpan Nama" loading={save.isPending} onPress={() => save.mutate({ name: trimmed })} /> : null}
    </Card>
  );
}

function LinkRow({ icon: Icon, title, text, onPress }: { icon: LucideIcon; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.row, { minHeight: TOUCH + 14 }]}>
      <Icon size={21} color={colors.yellow} />
      <View style={{ flex: 1 }}>
        <T weight="bold">{title}</T>
        <T size={12.5} color={colors.muted}>{text}</T>
      </View>
      <ChevronRight size={20} color={colors.muted} />
    </Pressable>
  );
}

type Period = 'weekly' | 'monthly';
type RecapResult = { sent: boolean; error?: string; preview?: { totalIncome: number; totalExpense: number; netCashflow: number } };
const PERIODS: { id: Period; field: 'emailWeeklyRecap' | 'emailMonthlyRecap'; label: string; text: string }[] = [
  { id: 'weekly', field: 'emailWeeklyRecap', label: 'Rekap Mingguan', text: 'Ringkasan 7 hari terakhir tiap akhir pekan' },
  { id: 'monthly', field: 'emailMonthlyRecap', label: 'Rekap Bulanan', text: 'Ringkasan arus kas tiap awal bulan' },
];

function Recap({ user }: { user: User }) {
  const save = useSave((patch: Partial<User>) => api.patch('/api/profile', patch));
  const send = useSave((period: Period) => api.post<RecapResult>('/api/reports/send-recap', { period }));
  const result = send.data;
  return (
    <Card style={{ gap: 14 }}>
      <SectionTitle title="Rekap Email" text="Hanya dikirim kalau ada transaksi pada periodenya" />
      {PERIODS.map(({ id, field, label, text }) => (
        <Toggle
          key={id}
          label={label}
          text={text}
          value={(save.isPending ? save.variables?.[field] : undefined) ?? user[field] ?? true}
          disabled={save.isPending}
          onChange={(next) => save.mutate({ [field]: next })}
        />
      ))}
      <Notice tone="error" text={errorText(save.error)} />
      <View style={styles.wrap}>
        {PERIODS.map(({ id, label }) => (
          <Button key={id} compact label={`Kirim ${label}`} icon={Send} color={colors.cream} loading={send.isPending && send.variables === id} disabled={send.isPending} onPress={() => send.mutate(id)} />
        ))}
      </View>
      <Notice tone="error" text={errorText(send.error)} />
      {result ? <Notice tone={result.sent ? 'success' : 'info'} text={result.sent ? `Rekap dikirim ke ${user.email}.` : (result.error ?? 'Email belum bisa dikirim ke alamat ini.')} /> : null}
      {result?.preview ? (
        <T size={13} color={colors.soft} money>
          Masuk {rupiah(result.preview.totalIncome)} · Keluar {rupiah(result.preview.totalExpense)} · Bersih {rupiah(result.preview.netCashflow)}
        </T>
      ) : null}
    </Card>
  );
}

function Logout() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const leave = async () => {
    setBusy(true);
    setError(await runAuth(() => authClient.signOut(), 'Belum bisa keluar. Coba lagi sebentar.'));
    setBusy(false);
  };
  return (
    <>
      <Button testID="logout" label="Keluar" icon={LogOut} color={colors.orange} onPress={() => setOpen(true)} />
      <ConfirmSheet
        open={open}
        title="Keluar dari akun?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button label="Batal" color={colors.cream} disabled={busy} style={{ flex: 1 }} onPress={() => setOpen(false)} />
            <Button testID="logout-confirm" label="Keluar" color={colors.orange} loading={busy} style={{ flex: 1 }} onPress={() => void leave()} />
          </>
        }
      >
        <T color={colors.soft}>Datamu tetap aman di server. Masuk lagi kapan saja dengan email dan kata sandi.</T>
        <Notice tone="error" text={error} />
      </ConfirmSheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  line: { height: 1, backgroundColor: colors.line },
});
