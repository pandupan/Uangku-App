import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { T } from '@/components/text';
import { AuthScreen } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';
import { colors } from '@/theme';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim()) return setError('Masukkan alamat email yang kamu daftarkan di UangKU.');
    setBusy(true);
    const problem = await runAuth(
      () => authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${API_URL}/reset-password` }),
      'Tautan belum terkirim. Periksa alamat email lalu coba lagi.',
    );
    setError(problem);
    setSent(!problem);
    setBusy(false);
  };

  return (
    <AuthScreen title="Atur Ulang Kata Sandi" text="Kami kirim tautan untuk membuat kata sandi baru ke emailmu.">
      {sent ? (
        <>
          <Notice tone="success" text="Jika email terdaftar, tautannya sudah dikirim." />
          <T color={colors.soft}>Buka tautan di email itu, buat kata sandi baru di halaman UangKU, lalu masuk lagi di aplikasi. Cek juga folder spam.</T>
          <Button label="Kembali ke Halaman Masuk" onPress={() => router.dismissTo('/login')} />
          <Button label="Kirim ke email lain" color={colors.cream} onPress={() => setSent(false)} />
        </>
      ) : (
        <>
          <Field label="Alamat Email">
            <Input testID="forgot-email" icon={Mail} value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} returnKeyType="send" onSubmitEditing={() => void submit()} />
          </Field>
          <Notice tone="error" text={error} />
          <Button testID="forgot-submit" label="Kirim Tautan Atur Ulang" loading={busy} onPress={() => void submit()} />
        </>
      )}
    </AuthScreen>
  );
}
