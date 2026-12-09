# Absensi Rumah (versi gratis: Vercel + Supabase)

Aplikasi absensi, gaji, dan titipan belanja asisten rumah tangga.
Web dan API jalan di **Vercel** (Hobby, gratis), data disimpan di **Supabase** (Postgres, gratis).
Tidak perlu beli server atau domain: alamatnya otomatis `nama-proyek.vercel.app`.

> Catatan jujur: kode ini sudah diuji di laptop (tes API, tampilan di browser, dan Postgres asli),
> tapi belum pernah dijalankan di akun Vercel/Supabase sungguhan. Kalau ada yang macet saat deploy,
> lihat bagian "Kalau ada masalah" di bawah.

## Yang perlu disiapkan
- Akun [Supabase](https://supabase.com) dan akun [Vercel](https://vercel.com) (bisa daftar pakai GitHub atau email)
- Node.js 22 di laptop (sudah ada)

## 1. Buat database di Supabase
1. Supabase → **New project**. Pilih region **Southeast Asia (Singapore)**. Catat **database password** yang kamu buat.
2. Setelah project jadi, klik tombol **Connect** di bagian atas → pilih **Transaction pooler** → salin alamatnya
   (bentuknya `postgresql://postgres.xxxx:[YOUR-PASSWORD]@...pooler.supabase.com:6543/postgres`).
3. Ganti `[YOUR-PASSWORD]` dengan password database tadi (tanpa tanda kurung siku).
   Kalau password mengandung simbol seperti `@` atau `#`, tulis sebagai `%40` dan `%23`, atau buat password baru yang hanya huruf dan angka.

## 2. Isi data awal dari laptop
```bash
cd absensi-rumah-vercel
npm install
cp .env.example .env
```
Buka `.env`, isi:
- `DATABASE_URL`: alamat dari langkah 1
- `SESSION_SECRET` dan `CRON_SECRET`: dua teks acak. Buat dengan
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (jalankan dua kali)
- `ADMIN_NAME`, `ADMIN_USER`: nama dan nama pengguna istri (bawaan: "Ibu" dan `ibu`)
- `ADMIN_PASSWORD` dan `OMA_PASSWORD`: kata sandi masing-masing, minimal 8 karakter

Lalu jalankan:
```bash
npm run setup
```
Ini membuat tabel dan mengisi absensi Oma 17 Nov sampai 5 Des (14 hari, Jumat 4 Des kosong, Sabtu 5 Des lembur).
Aman dijalankan ulang, data yang sudah ada tidak ditimpa. Setelah berhasil, **hapus `ADMIN_PASSWORD` dan `OMA_PASSWORD` dari `.env`**.

Mau coba dulu di laptop? `npm run dev`, buka http://localhost:3000. Kalau `DATABASE_URL` dikosongkan,
dev memakai database tiruan di folder `.devdata`, jadi Supabase tidak tersentuh.

## 3. Pasang di Vercel
Cara paling singkat (dari terminal):
```bash
npx vercel login
npx vercel            # jawab pertanyaan: link ke project baru, semua pengaturan bawaan
npx vercel env add DATABASE_URL production
npx vercel env add SESSION_SECRET production
npx vercel env add CRON_SECRET production
npx vercel --prod
```
Setiap `env add` akan meminta nilainya; tempel nilai yang sama dengan di `.env`.
Selesai, Vercel menampilkan alamat seperti `https://absensi-rumah.vercel.app`.

Alternatif lewat web: taruh folder ini di repo GitHub (file `.env` tidak ikut karena sudah di `.gitignore`),
lalu Vercel → **Add New → Project** → pilih repo → isi tiga Environment Variables di atas → **Deploy**.

Cek: buka `https://alamatmu.vercel.app/api/health` (harus muncul `{"ok":true}`), lalu masuk dengan akun admin.
Di HP, buka alamat itu lalu **Tambahkan ke layar utama**.

## Hal yang perlu kamu tahu (batas paket gratis)
- **Supabase gratis mem-pause project** yang hampir tidak ada aktivitas database selama seminggu.
  Aplikasi ini punya tugas harian (`/api/cron`) yang menyentuh database, jadi project tetap aktif.
  Kalau suatu saat terlanjur ter-pause, buka dashboard Supabase dan tekan **Restore project**.
- **Supabase gratis tidak punya backup otomatis.** Sebagai gantinya, tugas harian yang sama menyimpan
  salinan seluruh data ke tabel `app.backups` (14 hari terakhir). Itu masih di database yang sama,
  jadi **tetap unduh cadangan JSON** dari menu Pengaturan sebulan sekali dan simpan di laptop atau Google Drive.
- **Foto bukti pembayaran gaji** disimpan di tabel `app.pay_proofs` (dikecilkan di HP jadi ±150–400 KB per foto,
  maksimal 1 MB). Tabel ini dibuat otomatis saat pertama dipakai. Foto tidak ikut cadangan JSON dan `app.backups`
  supaya cadangan tetap kecil; database Supabase gratis (500 MB) cukup untuk ribuan foto.
- **Vercel Hobby khusus pemakaian pribadi non-komersial.** Aplikasi rumah tangga ini termasuk.
  Tugas terjadwal di Hobby hanya bisa sekali sehari dan jamnya bisa bergeser dalam jam yang dijadwalkan.
- Kuota gratis (500 MB database, dll.) jauh di atas kebutuhan 2 pengguna.
- Syarat paket gratis bisa berubah. Pantau email dari Vercel dan Supabase.

## Keamanan
- Tabel ada di schema `app` (bukan `public`), jadi tidak ikut terbuka lewat API otomatis Supabase, dan RLS juga dinyalakan.
- Jangan bagikan `DATABASE_URL` dan `SESSION_SECRET`. Kalau bocor: ganti password database di Supabase dan `SESSION_SECRET` di Vercel (semua orang harus login ulang).
- Login dibatasi: 5 kali salah per akun dan alamat = terkunci 10 menit.
- Pegawai hanya bisa melihat; semua perubahan ditolak server dengan kode 403.

## Update aplikasi
Edit file, lalu `npx vercel --prod` (atau push ke GitHub kalau memakai integrasi Git).

## Kalau ada masalah
| Gejala | Penyebab dan jalan keluar |
|---|---|
| "Database belum disiapkan" | `npm run setup` belum dijalankan, atau `DATABASE_URL` di Vercel menunjuk project lain |
| "Terjadi kesalahan di server" | Buka Vercel → Logs. Paling sering `DATABASE_URL` salah (pakai Transaction pooler, password sudah diganti) atau `SESSION_SECRET` kosong |
| Login selalu gagal setelah deploy | `SESSION_SECRET` belum diisi di Vercel, atau diisi kurang dari 32 karakter |
| Setup gagal "password authentication failed" | Password database salah. Di Supabase: Database → Settings → Reset password |
| Tugas harian tidak jalan | `CRON_SECRET` belum diisi di Vercel, lalu deploy ulang |

## Isi folder
- `public/` tampilan (HTML, CSS, JS, font, ikon)
- `api/[p1].js`, `api/[p1]/[p2].js`, `api/[p1]/[p2]/[p3].js` pintu masuk `/api/*` (satu file per kedalaman alamat)
- `lib/app.js` seluruh logika server; `lib/schema.js` tabel; `lib/seed.js` data awal; `lib/db.js` koneksi database
- `scripts/setup.js` siapkan database; `scripts/dev.js` server lokal
- `tests/` `npm test` menjalankan tes skema, bentuk permintaan Vercel, dan tes API

##PassDB Supabase
| HafizRahmadi21 