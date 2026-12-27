import { Redirect } from 'expo-router';

/** Tautan yang tidak dikenal kembali ke halaman utama. */
export default function NotFound() {
  return <Redirect href="/" />;
}
