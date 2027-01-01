import { router } from 'expo-router';

import { TextLink } from '@/components/button';
import { AuthForm, AuthScreen, EMAIL_FIELD, GoogleButton } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';

const FIELDS = [
  { name: 'name', label: 'Nama panggilan', placeholder: 'Dinda', autoComplete: 'given-name', type: 'text', problem: (value: string) => (value ? (value.length > 100 ? 'Namanya paling panjang 100 karakter.' : null) : 'Isi nama panggilanmu.') },
  { ...EMAIL_FIELD, name: 'email' },
  { name: 'password', label: 'Kata sandi', placeholder: 'Minimal 8 karakter', autoComplete: 'new-password', type: 'password', problem: (value: string) => (value.length < 8 ? 'Kata sandinya minimal 8 karakter.' : null) },
] as const;

export default function RegisterScreen() {
  return (
    <AuthScreen title="Kenalan dulu, yuk">
      <GoogleButton id="register" label="Daftar dengan Google" />
      <AuthForm id="register" fields={FIELDS} submitLabel="Buat akun" onSubmit={(values) => runAuth(() => authClient.signUp.email({ ...values, callbackURL: `${API_URL}/dashboard` }))} />
      <TextLink center testID="register-login-link" label="Sudah punya akun? Masuk" onPress={() => router.replace('/login')} />
    </AuthScreen>
  );
}
