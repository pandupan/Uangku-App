import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { goBack } from '@/components/screen';
import { AuthForm, AuthScreen, EMAIL_FIELD } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';

const FIELDS = [{ ...EMAIL_FIELD, name: 'email' }] as const;

/** Tautannya dibuka di web. Setelah kata sandi baru tersimpan, pengguna masuk lagi di sini. */
export default function ForgotPasswordScreen() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <AuthScreen title="Buat kata sandi baru" lead="Kami kirim tautannya ke emailmu.">
      {sentTo ? (
        <>
          <Notice tone="info" testID="forgot-success" text={`Kalau ${sentTo} terdaftar, tautannya sudah kami kirim. Cek kotak masuk dan folder spam ya.`} />
          <Button tone="primary" label="Kembali ke halaman masuk" onPress={goBack} />
          <Button testID="forgot-again" label="Kirim ke email lain" onPress={() => setSentTo(null)} />
        </>
      ) : (
        <AuthForm
          id="forgot"
          fields={FIELDS}
          submitLabel="Kirim tautan"
          onSubmit={async ({ email }) => {
            await runAuth(() => authClient.requestPasswordReset({ email, redirectTo: `${API_URL}/reset-password` }));
            setSentTo(email);
          }}
        />
      )}
    </AuthScreen>
  );
}
