# Panduan Deploy Aplikasi SISKO ke Cloudflare

Aplikasi **SISKO (Sistem Informasi Sekolah)** ini dibangun sebagai Single-Page Application (SPA) menggunakan Vite + React dan sudah dilengkapi konfigurasi siap pakai untuk **Cloudflare Pages** maupun **Cloudflare Workers Static Assets** (`wrangler.jsonc`, `public/_redirects`, `public/_headers`).

---

## Persiapan Awal

1. Pastikan proyek sudah terinstal dependensinya dan dapat di-build secara lokal:
   ```bash
   npm install
   npm run build
   ```
   Hasil build statis akan masuk ke folder `dist/` (termasuk file `_redirects`, `_headers`, dan gambar di `dist/src/assets/`).
2. Pastikan Anda memiliki akun Cloudflare gratis atau berbayar di [dash.cloudflare.com](https://dash.cloudflare.com).

---

## Metode 1: Deploy via GitHub / GitLab ke Cloudflare Pages (Paling Mudah)

1. **Unggah Kode ke Repository Git** (GitHub atau GitLab).
2. Masuk ke **Cloudflare Dashboard** → pilih **Workers & Pages** → klik **Create** → pilih tab **Pages** → **Connect to Git**.
3. Pilih repository aplikasi **SISKO** Anda, lalu klik **Begin setup**.
4. Isi pengaturan build berikut:
   - **Project name**: `sisko-akademik` (atau nama sekolah Anda)
   - **Production branch**: `main`
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Di bagian **Environment variables** (opsional jika diperlukan):
   - `NODE_VERSION`: `20`
6. Klik **Save and Deploy**. Dalam 1–2 menit, aplikasi dapat diakses melalui URL `https://sisko-akademik.pages.dev`.

---

## Metode 2: Deploy Langsung dari Terminal via Wrangler CLI

Cocok jika Anda ingin deploy langsung dari komputer tanpa menghubungkan Git:

1. Login ke akun Cloudflare dari terminal:
   ```bash
   npx wrangler login
   ```
   Browser akan terbuka untuk mengonfirmasi otorisasi Wrangler.
2. Pilih salah satu perintah berikut di folder root proyek:
   - **Deploy ke Cloudflare Pages**:
     ```bash
     npm run deploy:pages
     ```
   - **Atau deploy ke Cloudflare Workers (Static Assets menggunakan `wrangler.jsonc`)**:
     ```bash
     npm run deploy:cf
     ```
3. Setelah selesai, terminal akan menampilkan URL publik aplikasi Anda (`*.pages.dev` atau `*.workers.dev`).

---

## Menghubungkan Domain Sekolah (Custom Domain)

1. Buka proyek **SISKO** Anda di **Cloudflare Dashboard** → **Custom domains**.
2. Klik **Set up a custom domain**, masukkan domain/subdomain sekolah (misal: `sisko.sman1hn.sch.id`).
3. Cloudflare akan otomatis membuat record DNS CNAME dan menerbitkan sertifikat SSL/HTTPS gratis.

---

## Akun Multi-Login Bawaan (Untuk Pengujian)

| Peran | Username | Kata Sandi | Hak Akses Utama |
| :--- | :--- | :--- | :--- |
| Administrator TU | `admin` | `admin123` | Semua modul + manajemen akun multi-login & pengaturan sekolah |
| Guru / Wali Kelas | `guru` | `guru123` | Ringkasan, lihat siswa, input absensi, input nilai & cetak rapor, pengumuman |
| Bendahara Sekolah | `bendahara` | `bendahara123` | Ringkasan, lihat siswa, tagihan SPP, catat pembayaran & cetak kwitansi |
| Siswa / Orang Tua | `siswa` | `siswa123` | Ringkasan pribadi, riwayat absensi, nilai & rapor pribadi, tagihan SPP & kwitansi |

> **Catatan Penyimpanan Data**: Saat ini seluruh data sekolah dan akun pengguna disimpan di `localStorage` browser masing-masing perangkat karena Firebase tidak diaktifkan. Untuk sinkronisasi lintas perangkat secara terpusat di produksi sekolah, Anda dapat menghubungkan Cloudflare D1 atau database cloud di tahap berikutnya.
