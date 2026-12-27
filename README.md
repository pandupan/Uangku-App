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

## Rilis otomatis

Setiap push ke `main` diuji, dibangun, ditandatangani, lalu diterbitkan di [Releases](https://github.com/pandupan/Uangku-App/releases). Nomor versinya naik sendiri: 1.0.1, 1.0.2, dan seterusnya. Untuk loncat versi, ubah `version` di `app.json`, misalnya menjadi `1.1.0`.

Perubahan yang hanya menyentuh berkas `.md`, `.env.example`, atau `.gitignore` tidak membuat rilis.

Sekali saja di awal, isi dua secret di **Settings > Secrets and variables > Actions**:

| Nama | Isi |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Isi berkas keystore dalam base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Kata sandi keystore |

Untuk menyalin keystore sebagai base64 di Windows (PowerShell):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\lokasi\uangku-release.keystore")) | Set-Clipboard
```

Cadangkan keystore dan kata sandinya di luar GitHub. Secret tidak bisa dibaca kembali, dan pembaruan hanya bisa dipasang bila memakai kunci yang sama.

## Membuat APK di komputer sendiri

```bash
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease      # Windows: gradlew.bat :app:assembleRelease
```

APK ada di `android/app/build/outputs/apk/release/`. Secara bawaan ia memakai kunci debug dan hanya cocok untuk percobaan. Untuk memakai kunci rilis, isi `UANGKU_STORE_FILE`, `UANGKU_STORE_PASSWORD`, `UANGKU_KEY_ALIAS`, dan `UANGKU_KEY_PASSWORD` di `gradle.properties` milik akun komputermu, jangan di dalam repo.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/app` | Layar, satu berkas per rute |
| `src/features` | Bagian layar yang terkait fitur |
| `src/components` | Komponen dasar bertema UangKU |
| `src/lib` | API, sesi, format, dan aturan transaksi beserta tesnya |
| `plugins` | Penandatanganan rilis untuk Gradle |
| `scripts` | Nomor versi dan tanda tangan untuk rilis otomatis |

## Login Google

Belum tersedia di aplikasi karena backend perlu mengizinkannya dulu:

1. Tambahkan plugin `expo()` dari `@better-auth/expo` pada konfigurasi Better Auth.
2. Tambahkan `uangku://` ke `trustedOrigins`.

Sementara itu, pengguna yang mendaftar lewat Google bisa membuat kata sandi dari menu **Lupa kata sandi**.
