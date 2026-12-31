import { expoClient } from '@better-auth/expo/client';
import { useMutation } from '@tanstack/react-query';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { API_URL, APP_SCHEME } from './config';

/**
 * Backend UangKU memakai Better Auth dan menolak permintaan bercookie tanpa header Origin.
 * Browser mengisinya sendiri, aplikasi native tidak, jadi kita kirim alamat backend itu sendiri.
 */
export const originHeader: Record<string, string> = Platform.OS === 'web' ? {} : { Origin: API_URL };

export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: { headers: originHeader },
  plugins: [expoClient({ scheme: APP_SCHEME, storagePrefix: 'uangku', storage: SecureStore })],
});

export const { useSession } = authClient;

/** Header sesi untuk permintaan API dan gambar lampiran. */
export async function sessionHeaders(): Promise<Record<string, string>> {
  if (Platform.OS === 'web') return {};
  const cookie = await authClient.getCookie();
  return cookie ? { ...originHeader, Cookie: cookie } : { ...originHeader };
}

/** Kegagalan akun dengan pesan untuk pengguna. `field` menunjuk kolom yang perlu diperbaiki. */
export class AuthProblem extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
  }
}

/** Pesan asli server berbahasa Inggris, jadi diterjemahkan lewat kodenya. */
const PROBLEMS: Record<string, { message: string; field?: string }> = {
  INVALID_EMAIL: { field: 'email', message: 'Alamat emailnya belum benar. Cek lagi ya.' },
  INVALID_EMAIL_OR_PASSWORD: { message: 'Email atau kata sandinya salah. Kalau dulu daftar lewat Google, pakai tombol Google di atas.' },
  PASSWORD_TOO_LONG: { field: 'password', message: 'Kata sandinya terlalu panjang. Paling banyak 128 karakter.' },
  PASSWORD_TOO_SHORT: { field: 'password', message: 'Kata sandinya minimal 8 karakter.' },
  PROVIDER_NOT_FOUND: { message: 'Masuk dengan Google sedang tidak tersedia. Pakai email dulu ya.' },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { field: 'email', message: 'Email ini sudah terdaftar. Masuk saja, atau pakai email lain.' },
};

type AuthResult = { error: { code?: string; status?: number } | null };

/** Better Auth mengembalikan kegagalan, bukan melemparnya. Di sini dijadikan `AuthProblem`. */
export async function runAuth(request: () => Promise<AuthResult>, fallback = 'Belum berhasil. Coba lagi sebentar lagi ya.') {
  const { error } = await request().catch((): AuthResult => ({ error: { status: 0 } }));
  if (!error) return;
  if (!error.status) throw new AuthProblem('Tidak ada koneksi internet. Cek lalu coba lagi.');
  if (error.status === 429) throw new AuthProblem('Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.');
  const { message, field } = PROBLEMS[error.code ?? ''] ?? { message: fallback };
  throw new AuthProblem(message, field);
}

/** Membuka Google di browser, lalu kembali ke layar `callbackURL` di aplikasi. */
export async function signInWithGoogle(callbackURL: '/login' | '/register') {
  await runAuth(() => authClient.signIn.social({ provider: 'google', callbackURL, errorCallbackURL: callbackURL }));
  // Browser yang ditutup atau ditolak Google tidak dilaporkan sebagai kegagalan.
  const { data } = await authClient.getSession();
  if (!data) throw new AuthProblem('Masuk dengan Google belum selesai. Coba lagi, atau pakai email.');
}

export const linkGoogle = () =>
  runAuth(() => authClient.linkSocial({ provider: 'google', callbackURL: '/settings', errorCallbackURL: '/settings' }), 'Akun Google belum bisa dihubungkan. Coba lagi nanti.');

/** Tautan verifikasi dan kata sandi dibuka di web, karena emailnya bisa dibaca di perangkat lain. */
export const useVerifyEmail = () =>
  useMutation({ mutationFn: (email: string) => runAuth(() => authClient.sendVerificationEmail({ email, callbackURL: `${API_URL}/dashboard` }), 'Email verifikasi belum terkirim. Coba lagi nanti.') });
