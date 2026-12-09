# StudyBuddy

Cari temen nugas yang matkulnya sama dan jamnya cocok. Dibuat buat mahasiswa Fasilkom UI.

**Live:** https://studybuddy-ashy-mu.vercel.app — klik **Coba demo** untuk mencoba tanpa daftar.

## Fitur utama

- **Rencana**: tentukan matkul, tugas, tanggal, jam, dan mode belajar.
- **Cari**: swipe kartu teman atau Sesi grup yang matkulnya sama dan jamnya beririsan minimal 60 menit.
- **Sesi**: ruang chat realtime untuk janjian tempat atau link meet.
- **Kudos**: stiker apresiasi setelah Sesi selesai, sebagai pengganti rating bintang.

Detail produk ada di [`PRD.md`](PRD.md), istilah di [`GLOSSARY.md`](GLOSSARY.md), dan panduan tampilan di [`DESIGN.md`](DESIGN.md).

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn/ui · Motion · Supabase (Postgres, Auth, Realtime) · Vitest · Playwright.

## Menjalankan di lokal

Butuh Node.js LTS dan Docker (untuk Supabase lokal).

```bash
npm install
npx supabase start          # Supabase lokal
cp .env.example .env        # isi anon key dari `npx supabase status`
npm run db:reset            # jalankan migrasi + data referensi
npm run seed                # isi pengguna contoh
npm run dev                 # http://localhost:3000
```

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
| `npm run seed` | Isi ulang pengguna contoh |

## Struktur folder

```
src/app/              halaman (App Router): landing, masuk, daftar, onboarding, (app)/cari, sesi, rencana, profil
src/components/       komponen UI (swipe deck, kartu, modal match, form Rencana, ...)
src/lib/              klien Supabase, utilitas waktu WIB, tipe data
src/proxy.ts          menjaga sesi login dan redirect ke /masuk
supabase/migrations/  skema, fungsi Postgres, RLS, data demo
scripts/seed.ts       pengguna contoh
tests/                tes database dan end-to-end
```


