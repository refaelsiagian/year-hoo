# Panduan Setup Komunitas Year!hoo (Supabase + Google Login)

Fitur tab **Komunitas** (`/community`) sudah terintegrasi di kode. Untuk mengaktifkannya secara live dengan database, upload foto, dan akun **Admin Year!hoo**, ikuti langkah singkat berikut:

## 1. Buat Proyek di Supabase
1. Buka [supabase.com](https://supabase.com) dan buat proyek baru (paket gratis sudah cukup).
2. Masuk ke menu **SQL Editor**, salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.

## 2. Aktifkan Login Google (OAuth)
1. Di dashboard Supabase, buka **Authentication → Providers → Google**, lalu aktifkan.
2. Masukkan **Client ID** dan **Client Secret** dari Google Cloud Console.
3. Di **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (atau domain produksi nanti).
   - **Redirect URLs**: tambahkan `http://localhost:3000/auth/callback` (dan `https://domainkamu.com/auth/callback` saat deploy).

## 3. Isi Environment Variables
1. Salin file `.env.local.example` menjadi `.env.local`.
2. Ambil **Project URL** dan **anon public key** dari **Project Settings → API** di Supabase, lalu masukkan ke `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
3. Restart `npm run dev`.

## 4. Menjadikan Akun Sebagai Admin Year!hoo
1. Login terlebih dahulu di halaman `/community` menggunakan akun Google yang ingin dijadikan **Admin Year!hoo**.
2. Buka dashboard Supabase → **Table Editor → profiles**.
3. Cari baris akun tersebut, lalu ubah kolom `role` dari `user` menjadi `admin`.
4. Refresh halaman `/community` — postingan dari akun tersebut akan otomatis menampilkan badge resmi **Admin Year!hoo** dan tombol hapus moderasi.
