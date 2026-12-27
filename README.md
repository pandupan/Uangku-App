# UangKU untuk Android

Aplikasi Android native untuk [UangKU](https://uangku-web.uangku-pandupan.workers.dev). Akun dan datanya sama dengan versi web karena keduanya memakai backend yang sama.

## Isi aplikasi

- Beranda: saldo, arus kas, tren harian, pengeluaran per kategori, anggaran
- Catat pakai suara atau manual, dengan foto struk
- Transaksi: pengeluaran, pemasukan, transfer, hutang, piutang, pencarian, ekspor CSV/JSON
- Ruang Pasangan: patungan, bayar masing-masing, pelunasan yang dikonfirmasi dua pihak
- Dompet, anggaran bulanan, kategori, profil, dan rekap email

## Teknologi

Expo SDK 58, React Native 0.88, React 19, Expo Router, TanStack Query, Better Auth, TypeScript.
Android minimum: 7.0 (API 24).

## Menjalankan

Butuh Node 22, JDK 17, dan Android SDK (paling mudah lewat Android Studio).

```bash
npm install
npm run android     # emulator atau HP dengan USB debugging
npm run typecheck
npm test
```

Secara bawaan aplikasi memakai backend produksi. Untuk backend lokal, salin `.env.example` menjadi `.env.local` lalu ubah alamatnya.

**Jangan menaruh rahasia di repo ini.** Kunci AI, email, dan Google hanya milik server. Semua nilai `EXPO_PUBLIC_*` bisa dibaca siapa pun dari dalam APK.

## Membuat APK rilis

1. Simpan kunci penandatangan di luar repo.
2. Isi `~/.gradle/gradle.properties` (di Windows: `C:\Users\<nama>\.gradle\gradle.properties`):

   ```properties
   UANGKU_STORE_FILE=D:/projects/uangku-kunci/uangku-release.keystore
   UANGKU_STORE_PASSWORD=...
   UANGKU_KEY_ALIAS=uangku
   UANGKU_KEY_PASSWORD=...
   ```

3. Naikkan `version` dan `android.versionCode` di `app.json`, lalu:

   ```bash
   npx expo prebuild --platform android
   cd android
   ./gradlew :app:assembleRelease      # Windows: gradlew.bat :app:assembleRelease
   ```

APK ada di `android/app/build/outputs/apk/release/`. Tanpa kunci di atas, build memakai kunci debug dan hanya cocok untuk percobaan.

Pembaruan hanya bisa dipasang di atas versi lama bila ditandatangani dengan kunci yang sama, jadi cadangkan kunci dan kata sandinya.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/app` | Layar, satu berkas per rute |
| `src/features` | Bagian layar yang terkait fitur |
| `src/components` | Komponen dasar bertema UangKU |
| `src/lib` | API, sesi, format, dan aturan transaksi beserta tesnya |
| `plugins` | Penandatanganan rilis untuk Gradle |

## Login Google

Belum tersedia di aplikasi karena backend perlu mengizinkannya dulu:

1. Tambahkan plugin `expo()` dari `@better-auth/expo` pada konfigurasi Better Auth.
2. Tambahkan `uangku://` ke `trustedOrigins`.

Sementara itu, pengguna yang mendaftar lewat Google bisa membuat kata sandi dari menu **Lupa kata sandi**.
