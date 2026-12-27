import { expoClient } from '@better-auth/expo/client';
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

const AUTH_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'Email atau kata sandi belum cocok. Periksa kembali lalu coba lagi.',
  INVALID_EMAIL: 'Alamat email belum benar. Periksa kembali penulisannya.',
  USER_ALREADY_EXISTS: 'Email ini sudah terdaftar. Silakan masuk.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Email ini sudah terdaftar. Silakan masuk.',
  PASSWORD_TOO_SHORT: 'Buat kata sandi minimal 8 karakter.',
  PASSWORD_TOO_LONG: 'Kata sandi terlalu panjang.',
  EMAIL_NOT_VERIFIED: 'Email kamu belum terverifikasi. Buka tautan di email dari UangKU dulu.',
};

type AuthError = { code?: string; message?: string; status?: number };

export function authErrorMessage(error: AuthError, fallback: string): string {
  if (error.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  return (error.code && AUTH_MESSAGES[error.code]) || error.message || fallback;
}

/** Jalankan satu permintaan akun. Mengembalikan pesan untuk pengguna bila gagal, atau null bila berhasil. */
export async function runAuth(request: () => Promise<{ error: AuthError | null }>, fallback: string): Promise<string | null> {
  try {
    const { error } = await request();
    return error ? authErrorMessage(error, fallback) : null;
  } catch {
    return 'Tidak dapat terhubung. Periksa koneksi internet lalu coba lagi.';
  }
}
