# Shopee Video Vault

Aplikasi web sederhana untuk menjadwalkan dan menyimpan video Shopee per akun berbasis kalender, menggunakan **React + Vite + Tailwind CSS** dan **Supabase** (Auth, Database, Storage 1 GB gratis).

## Fitur Utama
- **Login Aman** menggunakan Supabase Auth (Email & Password).
- **Multi Akun Shopee** — Kelola beberapa akun toko/affiliate Shopee dengan warna pembeda.
- **Kalender Interaktif** — Klik tanggal mana saja untuk melihat daftar video yang harus diposting pada tanggal tersebut.
- **Upload & Preview Video** — Unggah video (hingga 50 MB/file), putar preview, dan tombol **Download** langsung ke HP/laptop.
- **Caption & Link Produk** — Dilengkapi tombol **Copy** 1 klik agar tinggal paste ke aplikasi Shopee.
- **Hemat Hosting Otomatis** — Tombol **"Sudah Diposting & Hapus Video"** langsung menghapus file video dari Supabase Storage untuk menghemat kuota 1 GB, sementara status "Sudah Diposting" tetap tercatat di kalender. Tersedia juga tombol hapus massal untuk video lama yang sudah lewat tanggal.
- **Pantauan Kuota Storage** — Progress bar pemakaian storage dari batas 1 GB gratis Supabase.

---

## Cara Setup (100% Gratis)

### 1. Buat Project Supabase
1. Buka [supabase.com](https://supabase.com) dan buat akun/project baru (pilih region **Singapore** agar cepat dari Indonesia).
2. Masuk ke menu **SQL Editor** → klik **New query**.
3. Salin seluruh isi file `supabase/schema.sql`, tempel ke SQL Editor, lalu klik **Run**.
   *(Ini otomatis membuat tabel database, keamanan RLS, dan storage bucket `shopee-videos`)*
4. *(Opsional)* Agar langsung bisa login tanpa konfirmasi email, buka **Authentication → Providers → Email**, lalu matikan **Confirm email** (jika hanya dipakai sendiri).

### 2. Ambil API Key Supabase
1. Di Dashboard Supabase, buka **Project Settings → API**.
2. Salin **Project URL** dan **anon public key**.

### 3. Jalankan di Laptop (Lokal)
1. Salin file `.env.example` menjadi `.env`, lalu isi:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
2. Jalankan perintah:
   ```bash
   npm install
   npm run dev
   ```

### 4. Deploy Online Gratis ke Vercel
1. Upload folder proyek ini ke **GitHub**.
2. Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New Project**, lalu pilih repository Anda.
3. Di bagian **Environment Variables**, masukkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Klik **Deploy**. Website Anda langsung online dan bisa dibuka dari HP!
