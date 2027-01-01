# UangKU untuk Android

Aplikasi Android native untuk [UangKU](https://uangku.pandupangestu.my.id). Akun dan datanya sama dengan versi web karena keduanya terhubung ke backend UangKu-Web yang sama.

> **Alamat backend produksi:** `https://uangku.pandupangestu.my.id` (diatur di `src/lib/config.ts` dan `.env.example`).

## Unduh APK

APK resmi untuk pengguna Android tersedia di halaman [Releases](https://github.com/pandupan/Uangku-App/releases):

1. Unduh berkas `UangKU-<versi>.apk` terbaru lewat HP Android (minimal **Android 7.0 / API 24**).
2. Buka berkas APK lalu izinkan pemasangan dari sumber tersebut bila diminta.
3. Versi lama akan diperbarui langsung tanpa kehilangan sesi masuk, selama memakai kunci rilis yang sama.

## Fitur (v1.2+)

- **Beranda**: saldo saat ini, ringkasan uang masuk dan keluar, hutang piutang yang belum lunas, anggaran, grafik ringkas, dan catatan terakhir.
- **Catat transaksi**: input cepat dengan papan angka khusus, rekam suara, atau foto struk. Input suara juga mendukung pembuatan dompet, kategori, dan pelunasan.
- **Transaksi**: pencarian, saringan lengkap (jenis, dompet, kategori, status hutang, bulan), ubah, hapus dengan tombol **Batalkan** (menggunakan `undoSnapshot`), dan ekspor PDF, CSV, atau JSON.
- **Dompet & anggaran**: logo bank dan e-wallet, transfer antar dompet, arsip dompet, batas anggaran bulanan, kategori kustom, serta transaksi rutin.
- **Teman**: tambah teman lewat kode atau QR, catat hutang piutang yang terhubung di dua akun.
- **Berdua (Mode Pasangan)**: patungan, Dompet Bersama, dan pelunasan dengan konfirmasi dua pihak. Tampilannya bisa disembunyikan atau diaktifkan kembali dari menu **Profil**.
- **Akun & keamanan**: masuk/daftar dengan email atau Google, kirim ulang tautan verifikasi email, atur rekap mingguan/bulanan lewat email, dan hubungkan akun Google dari **Profil**.
- **Reset Data**: tombol **Reset Data** di sebelah **Keluar** pada tab **Profil** untuk menghapus seluruh transaksi, dompet, kategori, anggaran, dan transaksi rutin kembali ke Rp 0 (1 dompet **Tunai** Rp 0 + 11 kategori awal) dengan konfirmasi mengetik `RESET`. Akun, login, Google, dan daftar teman tetap aktif. Jika sedang tergabung di Ruang Pasangan, ruang tersebut ikut diakhiri tanpa mengubah saldo maupun catatan pasangan.

## Teknologi

- Expo SDK 58, React Native 0.88, React 19, TypeScript 6
- Expo Router (`typedRoutes` dan `reactCompiler` aktif)
- TanStack Query v5 dan Better Auth (`@better-auth/expo`)
- Target platform: Android (minimum API 24 / Android 7.0) dan pratinjau Web

## Menyiapkan lingkungan pengembangan

Pastikan sudah terpasang:

- **Node.js 22** (selaras dengan CI rilis di `.github/workflows/rilis.yml`)
- **JDK 17**
- **Android SDK** (paling praktis lewat Android Studio), dengan `ANDROID_HOME` terpasang di `PATH`

Pasang dependensi lalu jalankan pemeriksaan dan aplikasi:

```bash
npm install
npm run typecheck   # periksa tipe TypeScript
npm test            # jalankan unit test helper di src/lib dan scripts
npm run android     # bangun dan jalankan di emulator atau HP (USB debugging aktif)
```

Perintah lain yang tersedia:

```bash
npm start           # jalankan Metro dev server
npm run web         # jalankan pratinjau web lewat Expo
```

## Konfigurasi lingkungan

Secara bawaan aplikasi memakai alamat backend produksi dari `DEFAULT_API_URL` di `src/lib/config.ts`. Untuk menguji backend lokal atau staging:

1. Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Di Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Ubah nilai `EXPO_PUBLIC_API_URL` tanpa garis miring di akhir, misalnya `http://10.0.2.2:3000` untuk emulator Android yang mengakses server lokal di komputer.

**Jangan pernah menaruh rahasia di repo ini.** Kunci AI, email, database, dan Google Client Secret hanya boleh berada di server. Semua variabel `EXPO_PUBLIC_*` akan ikut terbaca di dalam APK.

## Login Google dan syarat backend

Versi 1.2 ke atas membutuhkan backend **UangKu-Web** (`https://uangku.pandupangestu.my.id`) dengan dukungan berikut:

- **Endpoint transaksi**: `undoSnapshot` (hapus/pulihkan transaksi), `nextCursor` (paginasi riwayat), dan `archivedWallets` (daftar dompet arsip).
- **Endpoint reset data**: `POST /api/profile/reset` dengan body `{ "confirmation": "RESET" }` (batas 5 permintaan per menit per pengguna).
- **Autentikasi Google**: plugin `expo()` pada Better Auth serta skema `uangku://` pada `trustedOrigins`. Di Google Cloud Console, pastikan **Authorized JavaScript Origin** dan **Authorized Redirect URI** (`<URL_BACKEND>/api/auth/callback/google`) sesuai dengan alamat backend aktif yang dipakai aplikasi.

**Urutan rilis:** pastikan perubahan backend **UangKu-Web** sudah tayang di produksi lebih dulu sebelum menggabungkan pembaruan aplikasi Android ke `main`.

## Rilis otomatis (GitHub Actions)

Setiap push ke branch `main` akan menjalankan alur `.github/workflows/rilis.yml`:

1. Menjalankan `npm ci`, `npm run typecheck`, dan `npm test`.
2. Menghitung versi berikutnya lewat `scripts/next-version.mjs` dari tag `vX.Y.Z` tertinggi dan `version` di `app.json`. Untuk loncat versi (misalnya ke `1.2.0`), naikkan `expo.version` di `app.json`. Nilai `versionCode` diambil otomatis dari jumlah commit agar selalu naik.
3. Membangun APK release (`armeabi-v7a`, `arm64-v8a`, `x86_64`) dengan `expo prebuild` dan Gradle.
4. Menandatangani APK di job terpisah menggunakan `scripts/sign-apk.sh`, memeriksa sidik jari SHA-256 sertifikat, lalu menerbitkan rilis baru di GitHub Releases beserta checksum SHA-256 berkas APK.

Perubahan yang hanya menyentuh berkas `**.md`, `.env.example`, atau `.gitignore` tidak memicu rilis baru.

Untuk menyiapkan repositori baru sekali di awal, tambahkan dua secret di **Settings > Secrets and variables > Actions**:

| Nama secret | Isi |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Isi berkas keystore rilis dalam format base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Kata sandi keystore |

Di Windows PowerShell, salin keystore sebagai base64 dengan perintah:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\lokasi\uangku-release.keystore")) | Set-Clipboard
```

Cadangkan berkas keystore dan kata sandinya di luar GitHub. Secret tidak dapat dibaca kembali, dan pengguna tidak bisa memasang pembaruan bila APK ditandatangani dengan kunci yang berbeda.

## Membuat APK secara lokal

```bash
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease      # Windows: gradlew.bat :app:assembleRelease
```

Hasil build berada di `android/app/build/outputs/apk/release/`. Tanpa properti rilis, Gradle memakai debug keystore sehingga hanya cocok untuk pengujian.

Untuk menandatangani build lokal dengan kunci rilis (melalui `plugins/with-release-signing.js`), isi properti berikut di `~/.gradle/gradle.properties` (jangan taruh di dalam repo):

- `UANGKU_STORE_FILE`
- `UANGKU_STORE_PASSWORD`
- `UANGKU_KEY_ALIAS`
- `UANGKU_KEY_PASSWORD`

## Struktur proyek

| Folder | Isi |
| --- | --- |
| `src/app` | Layar aplikasi berbasis Expo Router (satu berkas per rute) |
| `src/features` | Bagian layar per fitur (catat, rincian transaksi, Berdua, toast, dll.) |
| `src/components` | Komponen UI dasar bertema UangKU (`Button`, `Sheet`, `Field`, `Input`, dll.) |
| `src/lib` | Klien API, sesi auth, query cache, store, format, dan helper murni beserta unit test |
| `plugins` | Config plugin Expo untuk penandatanganan rilis Gradle |
| `scripts` | Skrip penentuan versi (`next-version.mjs`) dan penandatanganan APK (`sign-apk.sh`) |

Catatan penting saat mengembangkan kode:

- Hampir seluruh layar mengambil data awal dari satu permintaan `GET /api/dashboard`. Hasil terakhirnya disimpan di cache lokal agar Beranda langsung terisi saat dibuka.
- Perubahan data memakai `useSave` untuk memuat ulang seluruh query terkait karena satu transaksi bisa memengaruhi saldo, anggaran, dan Ruang Pasangan sekaligus.
- Logika perhitungan dan validasi diletakkan di `src/lib` tanpa impor komponen UI agar mudah diuji dengan `npm test`.
- Warna, font, dan ukuran dasar diambil terpusat dari `src/theme.ts`.
