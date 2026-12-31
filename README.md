# UangKU untuk Android

Aplikasi Android native untuk [UangKU](https://uangku-web.uangku-pandupan.workers.dev). Akun dan datanya sama dengan versi web karena keduanya memakai backend yang sama.

## Isi aplikasi

- **Beranda**: uangmu sekarang, uang masuk dan keluar, hutang yang belum lunas, anggaran, dan catatan terakhir
- **Catat** dengan papan angka, suara, atau foto struk. Suara juga bisa membuat dompet, kategori, dan pelunasan
- **Transaksi**: cari, saring, ubah, hapus (bisa dibatalkan), unduh PDF, CSV, atau JSON
- **Dompet**: logo bank dan e-wallet, transfer, arsip, anggaran, kategori, dan transaksi rutin
- **Teman**: berteman lewat kode atau QR, hutang piutang yang tercatat di dua akun
- **Berdua**: patungan, Dompet Bersama, dan pelunasan yang dikonfirmasi dua pihak. Bisa disembunyikan dari Profil
- **Akun**: masuk dengan email atau Google, rekap lewat email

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
| `src/features` | Bagian layar yang terkait satu fitur |
| `src/components` | Komponen dasar bertema UangKU |
| `src/lib` | API, sesi, format, dan aturan transaksi beserta tesnya |
| `plugins` | Penandatanganan rilis untuk Gradle |
| `scripts` | Nomor versi dan tanda tangan untuk rilis otomatis |

Yang perlu diketahui sebelum mengubah kode:

- Hampir semua layar memakai satu permintaan, `GET /api/dashboard`. Hasil terakhirnya disimpan di HP supaya Beranda langsung berisi saat dibuka.
- Setiap penyimpanan lewat `useSave`, yang memuat ulang semua data. Satu catatan bisa mengubah saldo, anggaran, dan Berdua sekaligus.
- Aturan hitungan ada di `src/lib` tanpa komponen, jadi bisa dites dengan `npm test`.
- Warna, huruf, dan ukuran hanya diambil dari `src/theme.ts`.

## Backend yang dibutuhkan

Versi 1.1 ke atas butuh UangKu-Web dengan API yang menyertakan `undoToken`, `nextCursor`, dan `archivedWallets`. Login Google juga butuh plugin `expo()` dan `uangku://` di `trustedOrigins`, keduanya sudah ada di versi web yang sama. **Tayangkan webnya dulu**, baru gabungkan perubahan aplikasi ke `main`.
