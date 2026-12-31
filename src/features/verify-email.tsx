import { Mail } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { TextLink } from '@/components/button';
import { T } from '@/components/text';
import { useVerifyEmail } from '@/lib/auth';
import { errorText, useApp } from '@/lib/queries';
import { setPrefs, usePrefs, verifyKey } from '@/lib/store';
import { colors } from '@/theme';

/** Pengingat verifikasi email. Setelah ditutup, muncul lagi bulan depan. */
export function VerifyEmail() {
  const { user } = useApp();
  const { verifyDismissed } = usePrefs();
  const send = useVerifyEmail();
  if (!user || user.emailVerified || verifyDismissed === verifyKey(user.id)) return null;
  return (
    <View style={styles.banner} testID="dashboard-verify-email-banner">
      <Mail size={20} color={colors.yellow} />
      <View style={{ flex: 1 }}>
        <T size={14}>{send.isSuccess ? `Tautan sudah dikirim ke ${user.email}. Cek juga folder spam.` : 'Verifikasi emailmu supaya rekap dan pemulihan akun aktif.'}</T>
        {send.error ? <T size={14} color={colors.coral}>{errorText(send.error)}</T> : null}
        <View style={{ flexDirection: 'row', gap: 20 }}>
          {send.isSuccess ? null : <TextLink testID="dashboard-resend-verification-btn" label={send.isPending ? 'Mengirim...' : 'Kirim email'} onPress={() => send.isPending || send.mutate(user.email)} />}
          <TextLink testID="dashboard-dismiss-verification-btn" color={colors.cream} label={send.isSuccess ? 'Tutup' : 'Nanti'} onPress={() => setPrefs({ verifyDismissed: verifyKey(user.id) })} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: 14, backgroundColor: colors.plum, borderRadius: 20, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
});
