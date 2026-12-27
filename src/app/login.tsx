import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input, PasswordInput } from '@/components/fields';
import { T } from '@/components/text';
import { AuthScreen } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';
import { colors } from '@/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setError('Masukkan email dan kata sandi terlebih dahulu.');
    setBusy(true);
    setError(await runAuth(() => authClient.signIn.email({ email: email.trim(), password }), 'Belum bisa masuk. Coba lagi sebentar.'));
    setBusy(false);
  };

  return (
    <AuthScreen
      title="Masuk ke UangKU"
      text="Lanjutkan catatan dompet, anggaran, dan ruang pasangan kamu."
      footer={{ text: 'Belum punya akun?', action: 'Daftar gratis', onPress: () => router.replace('/register') }}
    >
      <Field label="Alamat Email">
        <Input testID="login-email" icon={Mail} value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} returnKeyType="next" />
      </Field>
      <Field
        label="Kata Sandi"
        action={
          <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/forgot-password')}>
            <T weight="bold" size={13} color={colors.yellow}>Lupa kata sandi?</T>
          </Pressable>
        }
      >
        <PasswordInput testID="login-password" icon={Lock} value={password} onChangeText={setPassword} placeholder="Masukkan kata sandi" autoComplete="current-password" returnKeyType="go" onSubmitEditing={() => void submit()} />
      </Field>
      <Notice tone="error" text={error} />
      <Button testID="login-submit" label="Masuk" loading={busy} onPress={() => void submit()} />
      <T size={12.5} color={colors.muted}>
        Biasa masuk dengan Google? Buat kata sandi dulu lewat “Lupa kata sandi?” memakai email Google kamu.
      </T>
    </AuthScreen>
  );
}
