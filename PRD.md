# PRD — StudyBuddy

> Cari temen nugas yang matkulnya sama dan jamnya cocok.

| | |
|---|---|
| Status | Draft v1, hasil sesi grilling 29 Nov 2026 |
| Pemilik | Matthew Patrick Tjoeng |
| Lingkup | MVP untuk demo/portfolio, struktur siap naik ke produksi |
| Diagram | [BPMN](docs/diagrams/studybuddy-1-bpmn.drawio.svg) · [User flow](docs/diagrams/studybuddy-2-user-flow.drawio.svg) · [Data model](docs/diagrams/studybuddy-3-data-model.drawio.svg) · sumber yang bisa diedit: [studybuddy.drawio](docs/diagrams/studybuddy.drawio) |
| Istilah | [GLOSSARY.md](GLOSSARY.md) |
| Desain | [DESIGN.md](DESIGN.md): semua keputusan desain, token, dan komponen 21st.dev |

## 1. Masalah

Mahasiswa sering pengen nugas bareng biar nggak mager, bisa saling nanya, dan ada yang ngingetin deadline. Tapi nyari orang yang lagi ngerjain tugas yang sama **dan** kosong di jam yang sama itu ribet. Biasanya harus nanya satu-satu di grup angkatan, dan jarang ada yang bales.

## 2. Tujuan

1. Dalam waktu kurang dari 2 menit sejak buka app, mahasiswa udah lihat orang (atau grup) yang ngerjain matkul yang sama di jam yang beririsan.
2. Dari match sampai sepakat ketemuan (tempat atau link) cukup lewat satu ruang chat.
3. Terasa **happy, fun, dan keren**, bukan kayak formulir kampus.
4. Pas demo, app nggak pernah keliatan kosong.

**Bukan tujuan MVP:** push notification/email, banyak kampus, aplikasi native, peta lokasi, video call bawaan, rekomendasi berbasis AI.

## 3. Pengguna

- **Utama:** mahasiswa S1 Fasilkom UI (mulai dari angkatan 2026), lebih sering buka lewat HP.
- **Demo:** dosen atau temen yang nyobain app tanpa daftar (lewat **akun demo**).

Matkul awal diambil dari SCELE pemilik (Gasal 2026/2027): Dasar-Dasar Pemrograman 1, Kalkulus 1, Matematika Diskret 1, Math101, Pengantar Sistem Dijital.

## 4. Prinsip produk (north star)

Riset ke Focusmate, Bumble BFF, Timeleft, dan beberapa app study-buddy kampus menghasilkan satu prinsip:

> **Yang dicocokkan itu rencananya (matkul + tugas + waktu), bukan kepribadian orangnya.** Interest cuma bumbu.

- **Focusmate** cuma nyocokin orang yang booking di slot waktu yang sama, dan memprioritaskan **tugas yang sama**. Kita pakai prinsip ini untuk filter dan urutan kartu.
- **Bumble BFF** pindah dari 1-on-1 ke Groups. Karena itu kita dukung Sesi grup sejak awal.
- **Timeleft** menempatkan acara di atas obrolan. Karena itu chat kita dibuat ringan dan fokus ke koordinasi.
- Interaksi swipe tetap dipakai karena seru, tapi yang di-swipe adalah **ajakan nugas**.

## 5. Fitur MVP

### F1. Masuk
- Login Google (Supabase Auth). Untuk MVP, login belum dibatasi ke domain @ui.ac.id.
- Tombol **"Coba sebagai akun demo"** langsung masuk ke user seed yang profilnya udah lengkap.

### F2. Onboarding (≤ 1 menit, 3 langkah)
1. Pilih matkul yang diambil.
2. Pilih 1–3 **stiker gaya belajar** (mis. pomodoro, suka diskusi, fokus diem-diem, night owl).
3. Bikin **Rencana Nugas** pertama, lalu langsung masuk ke deck.

Akun demo melewati onboarding.

### F3. Profil
Isinya: nama panggilan, angkatan, avatar (foto atau avatar stiker bawaan), bio singkat, matkul, mode belajar (**Online / Offline / Bebas**), stiker gaya belajar, dan koleksi **stiker kudos**.

### F4. Rencana Nugas
- Isian: matkul, tugas (dari daftar per matkul, atau "Belajar umum / UAS"), tanggal, jam mulai sampai jam selesai (slider dua pegangan), mode, dan catatan lokasi (teks bebas, mis. "Perpus Fasilkom lt. 2").
- Bisa dibikin dari tab mana pun lewat tombol **+ Rencana**.
- Satu user boleh punya beberapa Rencana aktif.

### F5. Cari (deck swipe)
- Deck isinya **kartu orang** (Rencana milik orang lain) dan **kartu grup** (Sesi yang lagi terbuka).
- **Syarat wajib** muncul di deck: matkul sama, jam beririsan **≥ 1 jam**, belum pernah di-swipe, dan tidak saling blokir.
- **Urutan kartu:** tugas sama › irisan waktu paling panjang › mode sama › gaya belajar mirip.
- Tiap kartu menampilkan **alasan cocok**, mis. "Sama-sama TI-4 · bareng 3 jam".
- Swipe kiri = lewati. Swipe kanan:
  - **Kartu orang:** kirim ajakan. Kalau orangnya udah swipe kanan duluan, langsung **match**: confetti, lalu Sesi baru terbentuk. Kalau belum, muncul toast "Ajakan terkirim".
  - **Kartu grup:** langsung gabung ke Sesi selama anggotanya masih < 5.
- Bisa pakai tombol dan keyboard juga, dan ada undo untuk swipe terakhir.
- **Empty state:** "Belum ada yang cocok" plus saran (geser jam, ganti mode, atau bikin Sesi terbuka sendiri).

### F6. Sesi + chat
- Sesi terbentuk dari match 1-on-1 atau dibuat terbuka untuk grup (maks **5 anggota**).
- Pemilik Sesi bisa menyalakan **"Terbuka buat grup"**. Setelah itu Sesi muncul sebagai kartu grup di deck orang lain.
- **Chat per Sesi** (Supabase Realtime) yang cuma kebuka setelah match atau setelah gabung:
  - kartu detail Sesi (waktu, tempat/link meet) di-pin di atas;
  - chip balasan cepat: "Otw! 🏃", "Telat 10 menit", "Udah di lokasi";
  - menu ⋯ untuk blokir atau laporkan.
- Tab Sesi dibagi dua: **Akan datang** dan **Selesai**.

### F7. Kudos setelah Sesi
- Setelah jam Sesi lewat, tiap anggota bisa ngasih **satu stiker kudos** ke anggota lain (mis. "Penjelas handal 🧠", "Tepat waktu ⏰", "Bawa snack 🍪").
- Stiker yang diterima masuk ke koleksi di Profil. Nggak ada rating bintang.

### F8. Notifikasi in-app
Toast "Kamu match!" atau "Kamu gabung Sesi!", dan badge merah di tab Sesi kalau ada match atau chat baru. Push dan email belum masuk MVP.

### F9. Landing page
Hero bergaya Sticker Club, cara kerja dalam 3 langkah, tombol **Coba demo** dan **Masuk**.

### F10. Keamanan dasar
Blokir (orang yang diblokir nggak muncul lagi di deck dan nggak bisa chat) dan laporkan (disimpan untuk ditinjau manual). Semua tabel pakai Row Level Security.

## 6. Navigasi

Bottom nav: **Cari · Sesi · + Rencana · Profil**. Alur lengkapnya ada di [user flow](docs/diagrams/studybuddy-2-user-flow.drawio.svg).

## 7. Aturan bisnis

| ID | Aturan |
|---|---|
| R1 | Kartu muncul di deck hanya kalau matkulnya sama dengan Rencana aktif user dan jamnya beririsan ≥ 60 menit. |
| R2 | Match 1-on-1 butuh dua swipe kanan. Swipe kanan yang kedua memicu pembuatan Sesi secara atomik (satu transaksi). |
| R3 | Gabung Sesi grup gagal kalau anggota sudah 5. Kartunya hilang dari deck begitu penuh. |
| R4 | Sesi yang dibuat dari match mengambil waktu irisan kedua Rencana, dengan mode = mode yang sama (kalau salah satu "Bebas", pakai mode yang lain). |
| R5 | Rencana yang udah jadi Sesi statusnya berubah jadi "match" dan nggak muncul lagi di deck. |
| R6 | Kudos cuma bisa dikasih setelah jam selesai Sesi, sekali per pasangan pemberi-penerima per Sesi. |
| R7 | User yang saling blokir nggak pernah saling lihat di deck, di Sesi grup baru, maupun di chat. |

## 8. Desain: Sticker Club

Ringkasan di bawah. Detail lengkapnya (token warna, kontras, tipografi, motion, daftar lengkap komponen 21st.dev beserta ID/link/install, opsi yang ditolak, dan log keputusan) ada di **[DESIGN.md](DESIGN.md)**.

- **Vibe:** buku catatan anak kuliah yang penuh stiker. Happy, fun, keren.
- **Warna:** latar krem, teks navy tua, aksen cobalt, kuning, pink, mint, dan tangerine. Tiap matkul punya warna stiker sendiri.
- **Tipografi:** Fredoka untuk judul, Nunito untuk teks, Caveat untuk aksen tulisan tangan.
- **Komponen 21st.dev:** Swipe Deck (deck), Time Window Slider (jam X–Y), Chip Group (filter matkul/tugas), Confetti (match), Sticker Peel (badge matkul/kudos), Card Fan (landing), Sticker Footer.
- **Wajib:** mobile-first (375px dulu), target sentuh ≥ 44px, kontras teks ≥ 4.5:1, ikon pakai SVG (bukan emoji), dan menghormati `prefers-reduced-motion` (confetti dan animasi swipe diganti transisi sederhana).

## 9. Data seed

Tujuannya: demo **nggak pernah kosong**. Script `npm run seed` bisa dijalanin ulang, dan semua tanggal **relatif ke hari ini**.

- 5 matkul + daftar tugas per matkul yang mirip SCELE (mis. "TI-4 Integral Tentu", "Pre-Class Quiz 13", "Lab DDP", "Belajar umum / UAS").
- ~40 mahasiswa fiktif: nama Indonesia, avatar ilustrasi (bukan foto orang asli), gaya belajar dan mode yang beragam.
- Rencana aktif yang tersebar di 14 hari ke depan, di jam pagi, sore, dan malam.
- ~8 Sesi grup terbuka dengan 2–4 anggota.
- ~5 user yang **udah swipe kanan ke akun demo**, jadi swipe pertama di demo langsung kena match.
- 1–2 Sesi lama lengkap dengan riwayat chat dan kudos, supaya tab Sesi dan Profil udah ada isinya.

## 10. Tech stack

| Bagian | Pilihan |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS + shadcn/ui + komponen 21st.dev |
| Animasi | Motion |
| Backend | Supabase cloud: Postgres, Auth (Google), Realtime (chat), Storage (avatar) |
| Akses data | `@supabase/ssr` + RLS. Logika matching ada di fungsi Postgres (`deck_for`, `swipe`, `join_session`) |
| Form | react-hook-form + zod |
| Tanggal | date-fns, locale `id` |
| Seed | Script TypeScript + Faker (`id_ID`) |
| Deploy | Vercel |

Model datanya ada di [diagram data model](docs/diagrams/studybuddy-3-data-model.drawio.svg).

## 11. Ukuran keberhasilan (untuk demo)

- Pengguna baru selesai onboarding dalam < 60 detik.
- Akun demo dapet match pertama dalam ≤ 3 swipe.
- Deck nggak pernah kosong untuk akun demo di 14 hari ke depan.
- Skor Lighthouse mobile untuk Accessibility ≥ 95 dan Performance ≥ 85.

## 12. Backlog (setelah MVP)

Login dibatasi ke email @ui.ac.id, push/email reminder sebelum Sesi, jadwal mingguan berulang, favorit (bisa langsung booking dengan orang yang sama, ala Focusmate), banyak kampus, impor matkul dari SCELE, streak nugas, dan moderasi laporan.

## 13. Pertanyaan terbuka

- Nama domain dan logo StudyBuddy.
- Akun Supabase dan Vercel harus dibuat sendiri oleh pemilik proyek.
