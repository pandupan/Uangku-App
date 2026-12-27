import { router } from 'expo-router';
import { Lock, Mail, User } from 'lucide-react-native';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input, PasswordInput } from '@/components/fields';
import { AuthScreen } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim()) return setError('Masukkan nama lengkap kamu terlebih dahulu.');
    if (!email.trim()) return setError('Masukkan alamat email yang aktif.');
    if (password.length < 8) return setError('Buat kata sandi minimal 8 karakter.');
    setBusy(true);
    setError(await runAuth(() => authClient.signUp.email({ name: name.trim(), email: email.trim(), password }), 'Pendaftaran belum berhasil. Coba lagi sebentar.'));
    setBusy(false);
  };

  return (
    <AuthScreen
      title="Buat Akun UangKU"
      text="Dompet Tunai dan 11 kategori langsung disiapkan untukmu."
      footer={{ text: 'Sudah punya akun?', action: 'Masuk sekarang', onPress: () => router.replace('/login') }}
    >
      <Field label="Nama Lengkap">
        <Input testID="register-name" icon={User} value={name} onChangeText={setName} placeholder="Andi Pratama" autoComplete="name" maxLength={100} />
      </Field>
      <Field label="Alamat Email">
        <Input testID="register-email" icon={Mail} value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
      </Field>
      <Field label="Kata Sandi" hint="Gunakan minimal 8 karakter.">
        <PasswordInput testID="register-password" icon={Lock} value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter" autoComplete="new-password" returnKeyType="go" onSubmitEditing={() => void submit()} />
      </Field>
      <Notice tone="error" text={error} />
      <Button testID="register-submit" label="Daftar & Mulai Catat" loading={busy} onPress={() => void submit()} />
    </AuthScreen>
  );
}
