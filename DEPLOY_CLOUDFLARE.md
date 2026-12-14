# Panduan Deploy Aplikasi SISKO ke Cloudflare

Aplikasi **SISKO (Sistem Informasi Sekolah)** ini dibangun sebagai Single-Page Application (SPA) menggunakan Vite + React dan sudah dilengkapi konfigurasi siap pakai untuk **Cloudflare Workers Static Assets** (`wrangler.jsonc`) maupun **Cloudflare Pages** (`public/_headers`).

---

## Persiapan Awal

1. Pastikan proyek sudah terinstal dependensinya dan dapat di-build secara lokal:
   ```bash
   npm install
   npm run build
   ```
   Hasil build statis akan masuk ke folder `dist/` (termasuk file `_headers` dan aset di `dist/src/assets/`). Routing SPA ditangani otomatis oleh `"not_found_handling": "single-page-application"` pada `wrangler.jsonc`.
2. Pastikan Anda memiliki akun Cloudflare gratis atau berbayar di [dash.cloudflare.com](https://dash.cloudflare.com).

---

## Metode 1: Deploy via GitHub / GitLab ke Cloudflare (Dashboard)

### Opsi A — Cloudflare Workers (Menggunakan `wrangler.jsonc`)
Jika Anda menghubungkan repository melalui **Workers & Pages → Create → Workers / Import a repository**:
- **Build command**: `npm run build` *(sudah otomatis dijalankan juga oleh `build.command` di `wrangler.jsonc`)*
- **Deploy command**: `npx wrangler deploy`

### Opsi B — Cloudflare Pages
Jika Anda memilih **Workers & Pages → Create → Pages → Connect to Git**:
- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment variable** (opsional): `NODE_VERSION` = `20`

Klik **Save and Deploy** dan tunggu 1–2 menit hingga URL publik aktif.

---

## Metode 2: Deploy Langsung dari Terminal via Wrangler CLI

Cocok jika Anda ingin deploy langsung dari komputer tanpa menghubungkan Git:

1. Login ke akun Cloudflare dari terminal:
   ```bash
   npx wrangler login
   ```
   Browser akan terbuka untuk mengonfirmasi otorisasi Wrangler.
2. Pilih salah satu perintah berikut di folder root proyek:
   - **Deploy ke Cloudflare Workers (Static Assets via `wrangler.jsonc`)**:
     ```bash
     npx wrangler deploy
     ```
   - **Atau deploy ke Cloudflare Pages**:
     ```bash
     npm run deploy:pages
     ```
3. Setelah selesai, terminal akan menampilkan URL publik aplikasi Anda (`*.workers.dev` atau `*.pages.dev`).

---

## Menghubungkan Domain Sekolah (`web.smkalhikmah.my.id`)

Jika muncul error **`DNS_PROBE_FINISHED_NXDOMAIN`**, artinya domain/subdomain belum memiliki catatan DNS yang mengarah ke Worker `web-smk`. Ikuti langkah berikut di **Cloudflare Dashboard**:

1. **Pastikan domain utama aktif di Cloudflare**:
   - Di Cloudflare Dashboard, cek apakah zona `smkalhikmah.my.id` sudah terdaftar dan berstatus **Active**.
   - Jika belum, klik **Add a domain** → masukkan `smkalhikmah.my.id`, lalu ganti **Nameserver** di panel registrar domain `.my.id` Anda ke dua nameserver yang diberikan Cloudflare.
2. **Pasang Custom Domain ke Worker `web-smk`**:
   - Buka **Workers & Pages** → pilih Worker **`web-smk`**.
   - Masuk ke tab **Settings** → **Domains & Routes** → klik **+ Add** → pilih **Custom domain**.
   - Masukkan **`web.smkalhikmah.my.id`** lalu klik **Add domain**.
   - Cloudflare akan otomatis membuat record DNS dan menerbitkan sertifikat SSL/HTTPS.
3. **Jika DNS tetap dikelola di registrar/cPanel luar Cloudflare**:
   - Tambahkan record DNS **CNAME** pada `smkalhikmah.my.id` dengan Name/Host **`web`** dan Target mengarah ke alamat `web-smk.<akun-anda>.workers.dev` (atau gunakan Cloudflare Custom Domain seperti langkah 1–2 agar SSL dan routing bekerja penuh).
4. **Bersihkan cache DNS perangkat**:
   - Tunggu propagasi DNS (beberapa menit hingga maksimal 24 jam setelah ubah nameserver), lalu di Windows jalankan `ipconfig /flushdns` di Command Prompt atau akses lewat mode Incognito.

---

## Akun Multi-Login Bawaan (Untuk Pengujian)

| Peran | Username | Kata Sandi | Hak Akses Utama |
| :--- | :--- | :--- | :--- |
| Administrator TU | `admin` | `admin123` | Semua modul + manajemen akun multi-login & pengaturan sekolah |
| Guru / Wali Kelas | `guru` | `guru123` | Ringkasan, lihat siswa, input absensi, input nilai & cetak rapor, pengumuman |
| Bendahara Sekolah | `bendahara` | `bendahara123` | Ringkasan, lihat siswa, tagihan SPP, catat pembayaran & cetak kwitansi |
| Siswa / Orang Tua | `siswa` | `siswa123` | Ringkasan pribadi, riwayat absensi, nilai & rapor pribadi, tagihan SPP & kwitansi |

> **Catatan Penyimpanan Data**: Saat ini seluruh data sekolah dan akun pengguna disimpan di `localStorage` browser masing-masing perangkat karena Firebase tidak diaktifkan. Untuk sinkronisasi lintas perangkat secara terpusat di produksi sekolah, Anda dapat menghubungkan Cloudflare D1 atau database cloud di tahap berikutnya.
