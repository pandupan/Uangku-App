import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { CircleAlert, CircleCheck, Download, HeartHandshake, Link2, LogOut, Mail, Pencil, RotateCcw, Users } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CoupleArt } from '@/components/brand';
import { Button, ButtonRow, IconButton, TextLink } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { Field, Input, Toggle } from '@/components/fields';
import { Avatar } from '@/components/icons';
import { Line, Menu, MenuLink, MenuRow, Panel } from '@/components/panel';
import { Screen } from '@/components/screen';
import { ConfirmSheet, Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { resetData } from '@/lib/api';
import { authClient, linkGoogle, runAuth, useVerifyEmail } from '@/lib/auth';
import { currentMonth } from '@/lib/format';
import { open } from '@/lib/nav';
import { errorText, resetCachedData, useApp, useDashboard, useProfile } from '@/lib/queries';
import { isResetConfirmed, RESET_CONFIRMATION, resetSuccessMessage } from '@/lib/reset';
import { getPrefs, openDetail, setCoupleMode, setPrefs, showToast } from '@/lib/store';
import type { CoupleInfo, User } from '@/lib/types';
import { colors } from '@/theme';

function describeRecap(user?: User): string {
  const active = [user?.emailWeeklyRecap === false ? null : 'mingguan', user?.emailMonthlyRecap === false ? null : 'bulanan'].filter(Boolean);
  return active.length > 0 ? `Dikirim ${active.join(' dan ')}` : 'Mati';
}

function describeCouple(couple: CoupleInfo | null): string {
  if (!couple) return 'Undang pasanganmu';
  return couple.partnerName ? couple.name : 'Menunggu pasanganmu bergabung';
}

export default function SettingsScreen() {
  const { user, userId, couple, coupleMode, couplePending, friendRequests } = useApp();
  const home = useDashboard(currentMonth());
  const { data: profile, refetch } = useProfile();
  const [asking, setAsking] = useState<'hide-couple' | 'logout' | 'reset' | null>(null);
  const google = useMutation({
    mutationFn: async () => {
      await linkGoogle();
      const { data } = await refetch();
      if (!data?.linkedProviders?.includes('google')) throw new Error('Akun Google belum terhubung. Coba lagi nanti.');
    },
  });
  if (!user) {
    return <Screen title="Profil">{home.error ? <Notice text={errorText(home.error)} onRetry={() => void home.refetch()} /> : <Loading height={360} />}<LogoutButton onPress={() => setAsking('logout')} />{asking ? <LogoutSheet onClose={() => setAsking(null)} /> : null}</Screen>;
  }
  const toggleCouple = (enabled: boolean) => {
    if (!enabled && couple) return setAsking('hide-couple');
    setCoupleMode(userId, enabled);
    if (enabled && !couple) open('/couple');
  };
  return (
    <Screen title="Profil" testID="settings-page">
      <ProfileCard user={user} />
      <Panel style={styles.couple}>
        <CoupleArt width={52} />
        <View style={{ flex: 1 }}>
          <Toggle testID="couple-mode-toggle" label="Mode Pasangan" text={couple?.partnerName ? `Bersama ${couple.partnerName}` : 'Atur uang berdua'} value={coupleMode} onChange={toggleCouple} />
        </View>
      </Panel>
      <Menu>
        <MenuLink testID="settings-open-friends-link" icon={Users} title="Teman" text={profile?.user.friendCode ? `Kodemu ${profile.user.friendCode}` : undefined} badge={friendRequests} onPress={() => open('/friends')} />
        {coupleMode ? (
          <>
            <Line />
            <MenuLink testID="settings-open-couple-link" icon={HeartHandshake} title="Berdua" text={describeCouple(couple)} badge={couplePending} onPress={() => open('/couple')} />
          </>
        ) : null}
      </Menu>
      <Menu>
        <MenuLink testID="settings-open-recap-link" icon={Mail} title="Rekap lewat email" text={describeRecap(profile?.user)} onPress={() => open('/recap')} />
        <Line />
        <MenuLink testID="open-export-btn" icon={Download} title="Unduh data" text="PDF, CSV, atau JSON" onPress={() => open('/export')} />
        <Line />
        <MenuRow testID="settings-google-card" icon={Link2} title="Akun Google" text="Masuk tanpa mengetik sandi">
          {profile?.linkedProviders?.includes('google') ? (
            <View style={styles.status} testID="settings-google-linked-badge">
              <CircleCheck size={18} color={colors.mint} />
              <T weight="bold" color={colors.mint}>Terhubung</T>
            </View>
          ) : (
            <Button testID="settings-link-google-btn" label="Hubungkan" loading={google.isPending} disabled={!profile} onPress={() => google.mutate()} />
          )}
        </MenuRow>
        <Notice text={errorText(google.error)} testID="settings-google-error" />
      </Menu>
      <AccountActions onReset={() => setAsking('reset')} onLogout={() => setAsking('logout')} />
      <T size={13} color={colors.muted} center>UangKU {Constants.expoConfig?.version}</T>
      {asking === 'reset' ? <ResetSheet userId={userId} onClose={() => setAsking(null)} /> : null}
      {asking === 'logout' ? <LogoutSheet onClose={() => setAsking(null)} /> : null}
      {asking === 'hide-couple' ? (
        <ConfirmSheet
          testID="couple-mode-hide-confirm"
          title="Matikan Mode Pasangan?"
          text={['Hanya tampilannya yang disembunyikan di HP ini. Catatan kalian tetap aman dan bisa dimunculkan lagi.']}
          confirmLabel="Sembunyikan"
          onClose={() => setAsking(null)}
          onConfirm={() => setCoupleMode(userId, false)}
        >
          <TextLink
            label="Mau berpisah ruang? Akhiri di halaman Berdua"
            onPress={() => {
              setAsking(null);
              open('/couple');
            }}
          />
        </ConfirmSheet>
      ) : null}
    </Screen>
  );
}

const LogoutButton = ({ onPress }: { onPress: () => void }) => <Button tone="danger" testID="settings-logout-btn" label="Keluar" icon={LogOut} onPress={onPress} />;

const AccountActions = ({ onReset, onLogout }: { onReset: () => void; onLogout: () => void }) => (
  <ButtonRow>
    <Button fill tone="danger" testID="settings-reset-btn" label="Reset Data" icon={RotateCcw} onPress={onReset} />
    <Button fill tone="danger" testID="settings-logout-btn" label="Keluar" icon={LogOut} onPress={onLogout} />
  </ButtonRow>
);

const LogoutSheet = ({ onClose }: { onClose: () => void }) => (
  <ConfirmSheet
    testID="logout-confirm"
    title="Keluar dari akun?"
    text={['Catatanmu tetap aman. Masuk lagi kapan saja.']}
    confirmLabel="Keluar"
    onClose={onClose}
    onConfirm={() => runAuth(() => authClient.signOut(), 'Belum berhasil keluar. Coba lagi ya.')}
  />
);

function ResetSheet({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [confirmation, setConfirmation] = useState('');
  const confirmed = isResetConfirmed(confirmation);
  const reset = useMutation({
    mutationFn: () => resetData(),
    onSuccess: (result) => {
      openDetail(null);
      setPrefs({
        lastWallet: {},
        coupleMode: { ...getPrefs().coupleMode, [userId]: false },
      });
      onClose();
      showToast({ message: resetSuccessMessage(result) });
      void resetCachedData();
    },
  });
  const submit = () => {
    if (!confirmed || reset.isPending) return;
    reset.mutate();
  };
  const hint = confirmation.length > 0 && !confirmed
    ? `Ketik ${RESET_CONFIRMATION} dengan huruf besar semua.`
    : 'Tindakan ini tidak bisa dibatalkan.';
  return (
    <Sheet
      testID="reset-sheet"
      title="Reset semua data?"
      onClose={onClose}
      locked={reset.isPending}
      footer={
        <>
          <Notice text={errorText(reset.error)} testID="reset-error" />
          <Button
            testID="reset-confirm-btn"
            tone="primary"
            label={reset.isPending ? 'Mereset data...' : 'Reset Data'}
            loading={reset.isPending}
            disabled={!confirmed || reset.isPending}
            onPress={submit}
          />
        </>
      }
    >
      <T color={colors.soft}>
        Semua transaksi, dompet, kategori, anggaran, dan transaksi rutinmu akan dihapus lalu dikembalikan ke Rp 0 (1 dompet Tunai Rp 0 dan 11 kategori awal).
      </T>
      <T color={colors.soft}>
        Kalau kamu sedang tergabung di Ruang Pasangan, ruang itu ikut diakhiri. Saldo dan catatan pasangan serta temanmu tetap aman.
      </T>
      <T color={colors.soft}>Akun, login email atau Google, dan daftar teman tetap aktif.</T>
      <Field label={`Ketik ${RESET_CONFIRMATION} untuk konfirmasi`} hint={hint}>
        <Input
          testID="reset-confirm-input"
          value={confirmation}
          onChangeText={(value) => {
            if (reset.isError) reset.reset();
            setConfirmation(value);
          }}
          placeholder={RESET_CONFIRMATION}
          autoCapitalize="characters"
          autoCorrect={false}
          spellCheck={false}
          editable={!reset.isPending}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </Field>
    </Sheet>
  );
}

function ProfileCard({ user }: { user: User }) {
  const verify = useVerifyEmail();
  const { emailVerified } = user;
  const color = emailVerified ? colors.mint : colors.yellow;
  const StatusIcon = emailVerified ? CircleCheck : CircleAlert;
  return (
    <Panel style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Avatar name={user.name} image={user.image} size={60} />
        <View style={{ flex: 1 }}>
          <T weight="display" size={20} testID="settings-user-name">{user.name}</T>
          <T color={colors.soft}>{user.email}</T>
          <View style={styles.status}>
            <StatusIcon size={16} color={color} />
            <T size={14} color={color}>{emailVerified ? 'Email terverifikasi' : 'Email belum terverifikasi'}</T>
          </View>
        </View>
        <IconButton testID="settings-edit-btn" icon={Pencil} label="Ubah profil" onPress={() => open('/profile')} />
      </View>
      {verify.isSuccess ? <Notice tone="info" testID="settings-verification-sent" text={`Tautan verifikasi dikirim ke ${user.email}. Cek juga folder spam.`} /> : null}
      {emailVerified || verify.isSuccess ? null : (
        <Button testID="settings-resend-verification-btn" label="Kirim ulang tautan verifikasi" loading={verify.isPending} onPress={() => verify.mutate(user.email)} />
      )}
      <Notice text={errorText(verify.error)} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  couple: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
