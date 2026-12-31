import { router } from 'expo-router';

import { TextLink } from '@/components/button';
import { AuthForm, AuthScreen, EMAIL_FIELD, GoogleButton } from '@/features/auth-screen';
import { authClient, runAuth } from '@/lib/auth';
import { open } from '@/lib/nav';

const FIELDS = [
  { ...EMAIL_FIELD, name: 'email' },
  { name: 'password', label: 'Kata sandi', placeholder: 'Kata sandimu', autoComplete: 'current-password', type: 'password', problem: (value: string) => (value ? null : 'Isi kata sandimu.') },
] as const;

export default function LoginScreen() {
  return (
    <AuthScreen title="Masuk ke UangKU">
      <GoogleButton id="login" label="Masuk dengan Google" />
      <AuthForm id="login" fields={FIELDS} submitLabel="Masuk" onSubmit={(values) => runAuth(() => authClient.signIn.email(values))}>
        <TextLink testID="login-forgot-link" label="Lupa kata sandi?" onPress={() => open('/forgot-password')} />
      </AuthForm>
      <TextLink center testID="login-register-link" label="Belum punya akun? Daftar gratis" onPress={() => router.replace('/register')} />
    </AuthScreen>
  );
}
