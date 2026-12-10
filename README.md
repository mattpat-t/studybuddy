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

## Penerapan hal baru di luar materi kelas

Materi kelas mencakup Python dasar sampai **OOP**. Untuk StudyBuddy kami mempelajari dan menerapkan hal-hal berikut, dan semuanya **dipakai di fungsi inti aplikasi** (mencari teman lewat deck Cari dan menyimpan Rencana), bukan contoh terpisah.

### Di bagian Python

| # | Hal baru | Kategori | Diterapkan untuk | File |
|---|---|---|---|---|
| 1 | **FastAPI** | Framework web | Membuat API: routing dengan decorator `@app.get` / `@app.post`, parameter `Query`, `Header`, `Body` yang divalidasi otomatis (misalnya `limit` 1–100), `HTTPException`, `JSONResponse`, dan dokumentasi API otomatis (OpenAPI) di [`/api/py/docs`](https://studybuddy-ashy-mu.vercel.app/api/py/docs) | `api/index.py` |
| 2 | **REST API & HTTP** | Konsep API | Endpoint `GET /api/py/deck` dan `POST /api/py/rencana` yang bertukar data **JSON**, memakai **status code** yang bermakna (201 tersimpan, 401 belum login, 422 isian salah, 502 database bermasalah) dan header `Authorization: Bearer <token>` | `api/index.py` |
| 3 | **Database PostgreSQL (Supabase)** | Database | Python membaca dan menulis database lewat REST: `select` tabel, `insert` Rencana baru, dan memanggil fungsi database `deck_for` (`rpc`). Klien HTTP-nya ditulis sendiri dengan `urllib.request` + `json` (tanpa SDK) | `api/_supabase.py`, `scripts/seed.py` |
| 4 | **Autentikasi & keamanan data** | Keamanan | Token login pengguna (JWT dari Supabase Auth) diteruskan ke database, jadi **Row Level Security** tetap berlaku: Python hanya bisa membaca/menulis data milik pengguna itu. Id dicek dengan **regex UUID** sebelum dikirim ke database, dan permintaan tanpa token ditolak 401 | `api/index.py`, `api/_supabase.py` |
| 5 | **Algoritma pencocokan & pengurutan** | Algoritma | Skor kecocokan **berbobot 0–100** (tugas 40, irisan waktu 35, mode 15, gaya belajar 10), pengurutan multi-kriteria dengan **`sort(key=...)` berbasis tuple**, dan penghapusan kartu ganda dengan `set` | `api/_matching.py` |
| 6 | **Validasi data & custom exception** | Penanganan error | Aturan form Rencana (matkul ada, tugas milik matkul itu dan belum lewat deadline, tanggal ≤ 14 hari, jam kelipatan 30 menit, durasi ≥ 1 jam, lokasi ≤ 80 huruf) dengan **regex** dan exception buatan sendiri `RencanaTidakValid` yang membawa pesan per kotak isian | `api/_rencana.py` |
| 7 | **Tanggal & zona waktu** | Library standar lanjutan | `datetime`, `timezone`, `timedelta`: konversi jam **WIB ↔ UTC**, "hari ini" menurut WIB, dan batas deadline tugas | `api/_rencana.py`, `scripts/seed.py` |
| 8 | **Integrasi Python ↔ web (Next.js)** | Integrasi | Halaman Cari dan form Rencana di web memanggil API Python. `next.config.ts` meneruskan `/api/py/*` ke Python; kalau API Python mati, web memakai jalur cadangan sehingga aplikasi tetap jalan | `src/lib/match-engine.ts`, `src/components/rencana-form.tsx`, `next.config.ts` |
| 9 | **Deploy serverless & server ASGI** | Deployment | Di produksi, Python berjalan sebagai **Vercel Function** (cek: [`/api/py/health`](https://studybuddy-ashy-mu.vercel.app/api/py/health)). Di laptop, API dijalankan dengan server **ASGI uvicorn** (`npm run dev:py`) | `api/index.py`, `requirements.txt` |
| 10 | **Pengujian otomatis (pytest)** | Testing | **53 tes**: `fixture`, `monkeypatch` untuk mengganti database dengan versi palsu, `@pytest.mark.parametrize`, dan **`TestClient`** FastAPI untuk menguji endpoint tanpa server sungguhan | `tests/py/` |
| 11 | **Data sintetis yang bisa diulang** | Otomasi | Seed 40 mahasiswa fiktif dengan `random.Random(2026)` (hasil selalu sama, jadi bisa diuji), `@dataclass`, `pathlib`, `subprocess` (membaca `npx supabase status`), dan pembaca file `.env` | `scripts/seed.py` |
| 12 | **Manajemen dependensi** | Tooling | `requirements.txt` (yang dipakai Vercel) dipisah dari `requirements-dev.txt` (uvicorn, pytest, httpx, python-dotenv) supaya server produksi hanya memasang yang perlu | `requirements.txt`, `requirements-dev.txt` |

### Di bagian lain (pendukung)

| Hal baru | Diterapkan untuk |
|---|---|
| **Next.js, React, TypeScript** | Tampilan web: halaman, komponen, dan swipe deck |
| **PostgreSQL lanjutan** | Fungsi database (`deck_for`, `swipe`, `join_session`), transaksi atomik saat match, dan Row Level Security di semua tabel (`supabase/migrations/`) |
| **Realtime (WebSocket)** | Chat Sesi yang langsung muncul tanpa refresh |
| **Playwright + axe** | Tes end-to-end alur demo dan cek aksesibilitas di layar HP |
| **GitHub Actions** | Workflow terjadwal harian supaya database gratis tidak dijeda (`.github/workflows/`) |

### Alur integrasi ke fungsi inti

```
Halaman Cari  ──GET /api/py/deck──────►  FastAPI (api/index.py)
                                            ├─ rpc deck_for (token user, RLS) ─► PostgreSQL
                                            └─ _matching.py: skor 0–100, urutan, alasan cocok
              ◄────── kartu terurut + skor + "sama-sama UAS · bareng 3 jam" ──────┘

Form Rencana  ──POST /api/py/rencana───►  FastAPI
                                            ├─ _rencana.py: validasi + WIB→UTC
                                            └─ insert plans (token user, RLS) ─► PostgreSQL
              ◄────── 201 tersimpan / 422 pesan per kotak ────────────────────────┘
```

**Cara membuktikan:** buka [`/api/py/docs`](https://studybuddy-ashy-mu.vercel.app/api/py/docs) untuk dokumentasi API yang dibuat otomatis oleh FastAPI, dan jalankan `npm run test:py` untuk menjalankan 53 tes Python.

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
