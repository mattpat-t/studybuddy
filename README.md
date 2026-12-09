# StudyBuddy

Cari temen nugas yang matkulnya sama dan jamnya cocok. Dibuat buat mahasiswa Fasilkom UI.

**Live:** https://studybuddy-ashy-mu.vercel.app — klik **Coba demo** untuk mencoba tanpa daftar.

## Fitur utama

- **Rencana**: tentukan matkul, tugas, tanggal, jam, dan mode belajar.
- **Cari**: swipe kartu teman atau Sesi grup yang matkulnya sama dan jamnya beririsan minimal 60 menit.
- **Sesi**: ruang chat realtime untuk janjian tempat atau link meet.
- **Kudos**: stiker apresiasi setelah Sesi selesai, sebagai pengganti rating bintang.

## Tampilan

| Cari | Match | Chat Sesi | Rencana baru |
|---|---|---|---|
| ![Halaman Cari](docs/screenshots/cari.png) | ![Kamu match](docs/screenshots/match.png) | ![Chat Sesi](docs/screenshots/chat.png) | ![Rencana baru](docs/screenshots/rencana.png) |

Detail produk ada di [`PRD.md`](PRD.md), istilah di [`GLOSSARY.md`](GLOSSARY.md), dan panduan tampilan di [`DESIGN.md`](DESIGN.md).

## Cara kerja pencocokan

Pencocokan dibagi dua: database menyaring, Python mengurutkan.

**1. Database menyaring kandidat.** Fungsi Postgres `deck_for()` hanya meloloskan kartu yang:

1. matkulnya sama dengan Rencana kamu,
2. jamnya beririsan **minimal 60 menit**,
3. belum pernah kamu swipe, dan
4. tidak saling blokir.

**2. Python mengurutkan dan menilai.** API Python (`api/_matching.py`) mengurutkan kartu dari **tugas yang sama**, **irisan waktu terlama**, **mode yang sama**, lalu **gaya belajar yang mirip**, menghitung **skor kecocokan 0–100**, dan menulis **alasan cocok** di kartu.

Swipe kanan ditangani fungsi `swipe()`: pada kartu orang, kalau dia sudah swipe kanan duluan, langsung terbentuk Sesi (match); pada kartu Sesi grup, kamu langsung bergabung selama anggotanya kurang dari 5.

## Akun demo

Tombol **Coba demo** membuat akun anonim lewat Supabase Auth, lalu fungsi `setup_demo_account()` menyiapkan:

- profil lengkap dengan semua matkul,
- Rencana di jam yang ramai,
- pengguna contoh yang sudah swipe kanan duluan, jadi swipe pertama bisa langsung match,
- riwayat Sesi selesai beserta kudos.

Akun demo hanya bisa melihat pengguna contoh, dan pengguna asli tidak melihat data contoh. Akun demo dibersihkan setelah lewat 24 jam.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn/ui · Motion · **Python + FastAPI** · Supabase (Postgres, Auth, Realtime) · Vitest · pytest · Playwright · Vercel.

## Backend Python (FastAPI)

Logika utama StudyBuddy ditulis dengan **Python + FastAPI** di `api/`, berjalan sebagai Vercel Function di `/api/py/*`.
Database (Supabase/Postgres) tetap menjadi penyaring dan penjaga akses lewat fungsi Postgres dan Row Level Security.

**Mesin pencocokan:** `GET /api/py/deck`
1. Halaman Cari (Next.js, server) memanggil endpoint ini dengan token login pengguna.
2. Python mengambil kandidat dari fungsi database `deck_for` memakai token itu, jadi RLS tetap berlaku.
3. `api/_matching.py` menghitung skor, mengurutkan kartu, dan menulis alasan cocok.

**Simpan Rencana:** `POST /api/py/rencana`
1. Form Rencana mengirim isian mentah (matkul, tugas, tanggal, jam, mode, lokasi). Semua pengecekan isian dilakukan di Python.
2. `api/_rencana.py` memvalidasi isian: kotak wajib terisi, matkul ada, tugas milik matkul itu dan belum lewat deadline, tanggal dalam 14 hari, jam sesuai slider (06.00–24.00, kelipatan 30 menit, minimal 1 jam, belum lewat), lokasi maksimal 80 huruf.
3. Kalau valid, Python menyimpan Rencana dengan token pengguna (RLS memastikan hanya bisa menulis milik sendiri). Kalau tidak, API membalas 422 dengan pesan per kotak, dan form langsung menggulir ke kotak pertama yang belum benar.

Kalau API Python tidak bisa dihubungi, halaman Cari memakai urutan dari database dan form Rencana mengecek isian di browser lalu menyimpan langsung ke database, jadi aplikasi tetap jalan.

| File | Isi |
|---|---|
| `api/index.py` | Endpoint FastAPI: `/api/py/health`, `/api/py/deck`, `/api/py/rencana` (dokumentasi: `/api/py/docs`) |
| `api/_matching.py` | Skor, urutan, dan alasan cocok (fungsi murni) |
| `api/_rencana.py` | Validasi Rencana dan konversi jam WIB ke UTC (fungsi murni) |
| `api/_supabase.py` | Klien REST Supabase (stdlib) |
| `scripts/seed.py` | Data demo: mahasiswa fiktif, Rencana, Sesi grup |
| `tests/py/` | pytest: pencocokan, validasi Rencana, endpoint API (TestClient), data seed |

## Menjalankan di lokal

Butuh Node.js LTS, Python 3.10+, dan Docker (untuk Supabase lokal).

```bash
npm install
python -m pip install -r requirements-dev.txt
npx supabase start          # Supabase lokal
cp .env.example .env        # isi anon key dari `npx supabase status`
npm run db:reset            # jalankan migrasi + data referensi
npm run seed                # isi pengguna contoh (Python)
npm run dev:py              # terminal 1: API Python di http://127.0.0.1:8000
npm run dev                 # terminal 2: http://localhost:3000
```

Next.js meneruskan `/api/py/*` ke API Python. Mau memakai Supabase cloud? Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (key anon/publishable) di `.env.local`; `npm run dev:py` juga membaca file ini.

## Mengisi ulang data contoh di Supabase cloud

Rencana pengguna contoh memakai tanggal relatif dari hari seed dijalankan, jadi data ini kedaluwarsa setelah beberapa hari dan deck **Coba demo** bisa kosong. Jalankan ulang sebelum demo atau presentasi:

1. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env` (Supabase → Project Settings → API Keys).
2. Jalankan `npm run seed`. Pengguna contoh lama dihapus lalu dibuat ulang; akun asli tidak disentuh.

> Jangan commit `.env`. Service role key melewati semua aturan RLS.

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run test:unit` | Unit test |
| `npm run test:db` | Tes aturan database (butuh Supabase lokal) |
| `npm run test:e2e` | Tes end-to-end Playwright |
| `npm run dev:py` | API Python (FastAPI) di port 8000 |
| `npm run test:py` | Tes Python (pytest) |
| `npm run seed` | Isi ulang pengguna contoh (`scripts/seed.py`) |

## Struktur folder

```
api/                  backend Python (FastAPI): endpoint, pencocokan, validasi Rencana
src/app/              halaman (App Router): landing, masuk, daftar, onboarding, (app)/cari, sesi, rencana, profil
src/components/       komponen UI (swipe deck, kartu, modal match, form Rencana, ...)
src/lib/              klien Supabase, penghubung ke API Python, utilitas waktu WIB, tipe data
src/proxy.ts          menjaga sesi login dan redirect ke /masuk
supabase/migrations/  skema, fungsi Postgres, RLS, data demo
scripts/seed.py       pengguna contoh (Python)
tests/                tes Python (py), database (db), dan end-to-end (e2e)
```
<<<<<<< HEAD
=======



>>>>>>> 8d14ea480a9cb6024326f4911c04be8aced64f6c
