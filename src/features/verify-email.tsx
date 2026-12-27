import { MailWarning } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Notice } from '@/components/feedback';
import { T } from '@/components/text';
import { authClient, runAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';
import { colors } from '@/theme';

export function VerifyEmail({ email, onDismiss }: { email: string; onDismiss?: () => void }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const problem = await runAuth(
      () => authClient.sendVerificationEmail({ email, callbackURL: `${API_URL}/dashboard` }),
      'Email verifikasi belum terkirim. Coba lagi nanti.',
    );
    setError(problem);
    setSent(!problem);
    setBusy(false);
  };

  return (
    <Card size="sm" color="#2B2639" style={{ gap: 12 }} testID="verify-email">
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <MailWarning size={22} color={colors.yellow} />
        <T size={13} style={{ flex: 1 }}>
          {sent
            ? `Tautan verifikasi dikirim ke ${email}. Cek kotak masuk atau folder spam.`
            : 'Email kamu belum terverifikasi. Verifikasi supaya rekap otomatis dan pemulihan akun aktif.'}
        </T>
      </View>
      <Notice tone="error" text={error} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {sent ? null : <Button compact label="Kirim Email Verifikasi" loading={busy} onPress={() => void send()} />}
        {onDismiss ? <Button compact label={sent ? 'Tutup' : 'Nanti'} color={colors.cream} onPress={onDismiss} /> : null}
      </View>
    </Card>
  );
}
