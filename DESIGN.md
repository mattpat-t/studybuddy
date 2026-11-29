# DESIGN — StudyBuddy

Semua keputusan desain StudyBuddy dicatat di sini supaya nggak ada yang ilang. Kalau ada keputusan baru, tulis di sini, termasuk alasannya dan tanggalnya.

| | |
|---|---|
| Arah desain | **Sticker Club** (dipilih 29 Nov 2026) |
| Brief dari pemilik | "vibesnya happy and fun, dan keren" |
| Platform | Web, mobile-first (375px dulu), Next.js |
| Dokumen terkait | [PRD.md](PRD.md) · [GLOSSARY.md](GLOSSARY.md) · [diagram](docs/diagrams/) |

---

## 1. Arah desain: Sticker Club

Konsepnya **buku catatan anak kuliah yang penuh stiker**. Latarnya krem kayak kertas. Kartu-kartunya kayak stiker die-cut (pinggiran putih tebal + bayangan lembut, sedikit miring). Ada anotasi tulisan tangan dan panah coretan, solatip di pojok, dan warna cerah tapi nggak norak.

**Kenapa ini yang dipilih:**
- Paling nyambung sama dunia nugas (buku catatan, stiker, coretan).
- Paling beda dari app dating dan dari tampilan SaaS biasa.
- Bisa fun tanpa jadi kekanak-kanakan, asal tipografinya rapi dan warnanya kekontrol.

**Rasanya harus:** hangat, playful, rapi. **Jangan sampai:** berantakan kayak scrapbook beneran, terlalu banyak efek dalam satu layar, atau kayak app anak TK.

## 2. Opsi yang sempat dipertimbangkan

Tiga opsi diajukan setelah riset di 21st.dev. Opsi B dan C nggak dipakai, tapi tetap dicatat buat referensi.

| | A. Sticker Club ✅ | B. Neo-Brutal Pop | C. Clay Candy |
|---|---|---|---|
| Vibe | Buku catatan + stiker die-cut, coretan tangan | Garis hitam tebal, bayangan offset tajam, warna terang | Claymorphism: soft 3D kayak mainan, bubbly |
| Warna | Krem + cobalt, kuning, pink, mint | Kuning, pink, biru elektrik + hitam | Oranye ceria + biru |
| Font | Fredoka + Nunito + tulisan tangan | Space Grotesk / Bricolage Grotesque | Fredoka + Nunito |
| Komponen khas | Sticker Peel, Card Fan, Sticker Footer | Brutal Button, Bento Grid | Mesh Gradient, Card Stack 3D, Animated Bento |
| Plus | Paling nyambung sama nugas, paling beda | Paling "keren" dan Gen-Z | Paling happy dan ramah |
| Minus | Harus disiplin biar nggak berantakan | Kurang hangat | Bisa kerasa kekanak-kanakan |

Tool `ui-ux-pro-max` (query: "student study buddy matching social app playful", variance 7, motion 7) sempat menyarankan **Claymorphism** + palet oranye `#F97316` / biru `#2563EB` di atas `#FFF7ED`, dengan font Fredoka/Nunito dan motion "stagger list" (300–450ms, `back.out(1.4)`). Gaya Claymorphism **tidak dipakai** karena pemilik memilih Sticker Club. Yang tetap diambil dari saran itu: pasangan font **Fredoka + Nunito** dan pola motion stagger untuk list.

## 3. Komponen dari 21st.dev

Semua komponen dicari lewat MCP 21st.dev (29 Nov 2026). **Kodenya belum diambil**: `get_component` makan kuota harian akun 21st, jadi kode diambil pas implementasi, satu-satu sesuai kebutuhan.

Cara install: `npx shadcn@latest add "https://21st.dev/r/<author>/<slug>?api_key=$API_KEY_21ST"` (API key ada di `.mcp.json` lokal, yang sengaja nggak ikut ke git).

### 3.1 Komponen inti (dipakai)

| Fitur | Komponen | ID | Author | Link | Install slug |
|---|---|---|---|---|---|
| Deck swipe (kartu orang & grup) | **Swipe Deck**: swipe ala Tinder, drag-to-decide, keyboard, undo, render-prop generik | 23568 | ddoemonn | [21st.dev](https://21st.dev/@ddoemonn/components/swipe-deck) | `ddoemonn/swipe-deck` |
| Pilih jam X–Y | **Time Window Slider**: slider dua pegangan untuk jam mulai–selesai, tick per jam, readout "09:00 – 18:00" (port dari "Matte" slider SLtowl, MIT) | 35689 | sltowl | [21st.dev](https://21st.dev/@sltowl/components/matte-hours-slider) | `sltowl/matte-hours-slider` |
| Filter matkul / tugas, pilih stiker gaya belajar | **Chip Group**: chip yang bisa dipilih, animasi centang, "+N lagi" | 35042 | kuratlielia | [21st.dev](https://21st.dev/@kuratlielia/components/chip-group) | `kuratlielia/chip-group` |
| Momen "Kamu match!" | **Confetti**: ledakan confetti dengan efek pegas pada tombol (contoh resmi Motion) | 24692 | motiondotdev | [21st.dev](https://21st.dev/@motiondotdev/components/motion-confetti) | `motiondotdev/motion-confetti` |
| Badge matkul, stiker kudos | **Sticker Peel**: stiker die-cut yang bisa dikelupas, 5 finishing vinyl | 47447 | louisstudios | [21st.dev](https://21st.dev/@louisstudios/components/sticker-peel) | `louisstudios/sticker-peel` |
| Landing: pamer kartu calon temen | **Card Fan**: kartu dikipas, catatan tulisan tangan + panah yang menggambar sendiri, heart burst | 47117 | aashirzayd | [21st.dev](https://21st.dev/@aashirzayd/components/card-fan) | `aashirzayd/card-fan` |
| Footer landing | **Sticker Footer with Script Wordmark**: frame krem, panel cobalt, wordmark tulisan sambung, stiker die-cut | 42987 | kedhareswer | [21st.dev](https://21st.dev/@kedhareswer/components/sticker-slap-footer) | `kedhareswer/sticker-slap-footer` |

Preview:
- Swipe Deck: [gambar](https://cdn.21st.dev/ddoemonn/swipe-deck/default/preview.1785479780440-6e0b0619-0033-46d6-97fe-af4b1cc845f3.png) · [video](https://cdn.21st.dev/ddoemonn/swipe-deck/default/video.1785479780440-6e0b0619-0033-46d6-97fe-af4b1cc845f3.mp4)
- Time Window Slider: [gambar](https://cdn.21st.dev/user_registry_sltowl_1790936520448/matte-hours-slider/default/preview.1791204295584.webp) · [video](https://cdn.21st.dev/user_registry_sltowl_1790936520448/matte-hours-slider/default/video.1791204273727.mp4)
- Chip Group: [gambar](https://cdn.21st.dev/user_registry_kuratlielia_1790903117010/chip-group/default/preview.1790978073493.webp) · [video](https://cdn.21st.dev/user_registry_kuratlielia_1790903117010/chip-group/default/video.1790978068976.mp4)
- Confetti: [gambar](https://cdn.21st.dev/user_2wdgsmfD3BNOOm4oOqUDUS9IXZI/motion-confetti/default/preview.1787261886357.webp) · [video](https://cdn.21st.dev/user_2wdgsmfD3BNOOm4oOqUDUS9IXZI/motion-confetti/default/video.1787261861974.mp4)
- Sticker Peel: [gambar](https://cdn.21st.dev/user_33BVOicUp8BXVinjTnIXzbdQeeR/sticker-peel/default/preview.1795708700809.webp) · [video](https://cdn.21st.dev/user_33BVOicUp8BXVinjTnIXzbdQeeR/sticker-peel/default/video.1795708674043.mp4)
- Card Fan: [gambar](https://cdn.21st.dev/user_36t6pZEAZf0PWYkg1Q77lMUx0hD/card-fan/default/preview.1795456906219.webp) · [video](https://cdn.21st.dev/user_36t6pZEAZf0PWYkg1Q77lMUx0hD/card-fan/default/video.1795456893537.mp4)
- Sticker Footer: [gambar](https://cdn.21st.dev/user_30fkm37UoBFJx1GiK2Q4Sy8lSrO/sticker-slap-footer/default/preview.1792850765807.webp) · [video](https://cdn.21st.dev/user_30fkm37UoBFJx1GiK2Q4Sy8lSrO/sticker-slap-footer/default/video.1792850758676.mp4)

### 3.2 Cadangan (kandidat kalau komponen inti nggak cocok)

| Untuk | Komponen | ID | Link |
|---|---|---|---|
| Deck swipe | Card Stack (kuratlielia): deck draggable, swipe/throw, tombol, keyboard, undo | 35044 | [21st.dev](https://21st.dev/@kuratlielia/components/card-stack) |
| Deck swipe | Card stack (motiondotdev): stack foto, kartu atas pindah ke belakang | 24669 | [21st.dev](https://21st.dev/@motiondotdev/components/motion-card-stack) |
| Deck / landing | Card Shuffle Deck (abushaidislam7): kartu dikipas, dilempar ke kiri bawah | 46765 | [21st.dev](https://21st.dev/@abushaidislam7/components/card-shuffle-deck) |
| Deck / landing | CardStack 3D (ruixen.ui): carousel 3D fan-out + auto-advance | 9813 | [21st.dev](https://21st.dev/@ruixen.ui/components/card-stack) |
| Jam X–Y | Dual Range Slider (arihantcodes) | 925 | [21st.dev](https://21st.dev/@arihantcodes_1f7b8c4d/components/dual-range-slider) |
| Jam X–Y | Slider Radix range (jshguo) | 11891 | [21st.dev](https://21st.dev/@jshguo/components/interfaces-slider) |
| Tanggal | Date Range Picker (kuratlielia): trigger yang membesar jadi kalender 2 bulan | 35052 | [21st.dev](https://21st.dev/@kuratlielia/components/date-range-picker) |
| Chip | Filter Chip (alexander-rukin): gaya filter & pill tab dengan count | 43619 | [21st.dev](https://21st.dev/@alexander-rukin/components/chip) |
| Chip | Chip Filter single-select (amankaushik481) | 44978 | [21st.dev](https://21st.dev/@amankaushik481/components/chip-filter) |
| Confetti | ConfettiButton (ruixen.ui) | 7958 | [21st.dev](https://21st.dev/@ruixen.ui/components/confetti-button) |
| Confetti | Confetti on click (shadcnstore) | 31530 | [21st.dev](https://21st.dev/@shadcnstore/components/motion-confetti) |
| Confetti | Party Popper GSAP (pulkitxm) | 18262 | [21st.dev](https://21st.dev/@pulkitxm/components/party-popper) |
| Landing | Scroll Stacking Cards (kedhareswer): kartu foto menumpuk saat scroll | 44650 | [21st.dev](https://21st.dev/@kedhareswer/components/tilt-stack-scroll) |

### 3.3 Komponen opsi B & C (nggak dipakai, cuma catatan)

| Opsi | Komponen | ID | Link |
|---|---|---|---|
| B | Brutal Button (radiumcoders) | 13435 | [21st.dev](https://21st.dev/@radiumcoders/components/brutal-button) |
| B | bento grid 01 (avanishverma4) | 9594 | [21st.dev](https://21st.dev/@avanishverma4/components/bento-grid-01) |
| B/C | Magnified Bento (0xUrvish) | 10470 | [21st.dev](https://21st.dev/@0xUrvish/components/magnified-bento) |
| C | Mesh Gradient WebGL (adrielzimbril) | 33527 | [21st.dev](https://21st.dev/@adrielzimbril/components/mesh-gradient) |
| C | Mesh Gradient Shader (nlace-com) | 15713 | [21st.dev](https://21st.dev/@nlace-com/components/mesh-gradient-shader) |
| C | Animated Bento Features (emiralbayrak038) | 47630 | [21st.dev](https://21st.dev/@emiralbayrak038/components/animated-bento-features) |

### 3.4 Catatan pencarian
- Query yang dipakai: "swipe card stack matching", "time range slider picker", "tag chip multi select filter animated", "confetti celebration button", "sticker scrapbook playful cards", "neobrutalism playful hero", "bento grid animated fun", "animated gradient mesh background".
- Pencarian **tema** di 21st ("playful colorful theme", "pastel bright theme", "vibrant") **hasilnya kosong**. Karena itu palet di bawah disusun sendiri dan kontrasnya dicek manual.
- Tiap komponen 21st yang dipasang **wajib di-restyle** pakai token di §4. Jangan biarkan warna atau font bawaan komponen bocor ke UI.

## 4. Design tokens

Semua warna lewat CSS variable (format shadcn/Tailwind). Jangan nulis hex langsung di komponen.

### 4.1 Warna: light (utama)

| Token | Hex | Pakai untuk |
|---|---|---|
| `--background` | `#FFF8EC` | Latar "kertas" krem |
| `--card` | `#FFFFFF` | Permukaan kartu/stiker |
| `--foreground` / `--ink` | `#1F2A44` | Teks utama, outline stiker, ikon |
| `--muted-foreground` | `#5B6478` | Teks sekunder, meta |
| `--primary` (cobalt) | `#2F5BEA` | CTA utama, link, fokus, tombol swipe kanan |
| `--primary-foreground` | `#FFFFFF` | Teks di atas cobalt |
| `--sunny` | `#FFD23F` | Highlight, badge "Tugas sama!", stiker |
| `--bubblegum` | `#FF7AA2` | Aksen Sesi, heart, kudos |
| `--mint` | `#7ED9A6` | Status sukses, Profil |
| `--tangerine` | `#FF8A3D` | Aksen tambahan, matkul PSD |
| `--destructive` | `#C62828` | Blokir/laporkan, error |
| `--border` | `#1F2A44` | Outline 2px gaya stiker |
| Tint: `--cobalt-50` `#DCE5FF`, `--pink-50` `#FFE1EA`, `--sunny-50` `#FFF1CC`, `--mint-50` `#DDF6E7` | | Latar section, chip tidak aktif, lajur diagram |

Teks di atas warna aksen (kuning, pink, mint, tangerine) **selalu pakai ink** `#1F2A44`, bukan putih.

### 4.2 Warna: dark

| Token | Hex |
|---|---|
| `--background` | `#141A2B` (navy malam, kayak buku catatan di meja gelap) |
| `--card` | `#1E2640` |
| `--foreground` | `#F4EEDF` |
| `--muted-foreground` | `#A9B1C6` |
| `--primary` | `#8FA8FF` (teks di atasnya: `#141A2B`) |
| Aksen | Kuning, pink, mint, dan tangerine tetap sama, teks di atasnya tetap ink gelap |

### 4.3 Kontras (sudah dicek, WCAG)

| Pasangan | Rasio | |
|---|---|---|
| ink di atas krem | 13.50 | ✅ AAA |
| muted di atas krem / putih | 5.62 / 5.93 | ✅ AA |
| putih di atas cobalt | 5.52 | ✅ AA |
| cobalt di atas krem (link) | 5.23 | ✅ AA |
| ink di atas kuning / pink / mint / tangerine | 9.87 / 5.81 / 8.39 / 6.08 | ✅ AA |
| ink di atas semua tint | ≥ 11.3 | ✅ AAA |
| putih di atas destructive `#C62828` | ≥ 5.6 | ✅ AA. Merah lama `#D93636` cuma 4.39 di atas krem, jadi diganti |
| dark: teks `#F4EEDF` di atas `#141A2B` | 14.96 | ✅ AAA |
| dark: muted `#A9B1C6` / primary `#8FA8FF` | 8.08 / 7.60 | ✅ AAA |

### 4.4 Warna stiker per matkul

| Matkul | Warna | Singkatan di stiker |
|---|---|---|
| Dasar-Dasar Pemrograman 1 | cobalt `#2F5BEA` (teks putih) | DDP 1 |
| Kalkulus 1 | sunny `#FFD23F` | Kalkulus |
| Matematika Diskret 1 | bubblegum `#FF7AA2` | MatDis |
| Math101 | mint `#7ED9A6` | Math101 |
| Pengantar Sistem Dijital | tangerine `#FF8A3D` | PSD |

Warna ini disimpan di kolom `courses.warna_stiker` dan dipakai konsisten di kartu, chip, dan badge.

### 4.5 Tipografi

| Peran | Font | Bobot | Catatan |
|---|---|---|---|
| Display / judul | **Fredoka** | 500–700 | Bulat, ramah |
| Teks & UI | **Nunito** | 400–700 | Mudah dibaca di HP |
| Aksen tulisan tangan | **Caveat** | 500–700 | **Cuma** buat anotasi, panah, catatan kecil. Jangan buat paragraf atau label penting |

Dimuat lewat `next/font/google` (self-hosted, tanpa layout shift).

Skala (mobile → desktop): `xs 12` · `sm 14` · `base 16` · `lg 18` · `xl 20` · `2xl 24` · `3xl 30` · `4xl 36→48` (hero). Line-height teks 1.5, judul 1.15. Teks body minimal 16px.

### 4.6 Bentuk, garis, bayangan

| Token | Nilai | Pakai untuk |
|---|---|---|
| `--radius-sm` | 10px | Chip, input |
| `--radius-md` | 16px | Tombol, kartu kecil |
| `--radius-lg` | 24px | Kartu deck, sheet |
| `--radius-pill` | 999px | Badge, tombol pill |
| Outline stiker | `2px solid var(--ink)` | Kartu, tombol, chip aktif |
| Die-cut | Pinggiran putih `6px` di luar outline | Stiker (badge matkul, kudos, gaya belajar) |
| `--shadow-sticker` | `0 2px 0 var(--ink), 0 8px 18px rgb(31 42 68 / 0.12)` | Kartu dan stiker: kesan nempel di kertas |
| `--shadow-press` | `0 1px 0 var(--ink)` | Tombol saat ditekan (turun 1px) |

**Kemiringan stiker:** −3° sampai +3°, ditentukan dari id supaya stabil (nggak berubah tiap render). Kartu deck yang paling atas selalu 0° supaya tetap terbaca.

### 4.7 Spasi & layout
- Skala spasi kelipatan 4: `4 8 12 16 24 32 48 64`.
- Gutter mobile 16px. Lebar konten app maks 480px, ditengah di desktop dengan latar kertas penuh. Landing bisa lebar sampai 1200px.
- Breakpoint: 375 (dasar), 768, 1024, 1440. Nggak boleh ada scroll horizontal.
- Bottom nav tinggi 64px + safe-area inset. Tombol **+ Rencana** di tengah, bentuknya stiker bulat cobalt yang sedikit naik.

### 4.8 Motion

| Token | Nilai |
|---|---|
| `--dur-fast` | 150ms (hover, tekan) |
| `--dur-base` | 250ms (chip, toast masuk) |
| `--dur-slow` | 400ms (sheet, modal) |
| Easing masuk | `cubic-bezier(0.34, 1.56, 0.64, 1)` (sedikit mantul) |
| Easing keluar | `cubic-bezier(0.4, 0, 1, 1)`. Keluar selalu lebih cepat dari masuk |
| Spring swipe | Motion `type: "spring", stiffness: 300, damping: 26` |

- **Swipe:** kartu ikut jari dan miring ±12° sesuai arah. Lepas lewat 120px atau velocity tinggi = keputusan. Kurang dari itu, kartu balik ke tengah. Label stiker "AJAK!" (cobalt) atau "LEWAT" (abu) muncul sesuai arah.
- **Match:** confetti pakai warna aksen palet, durasi < 1.5 detik, lalu modal masuk dengan mantul.
- **List:** stagger 60ms per item, 300–450ms, mulai dari `opacity 0, y 16, scale .96`.
- **Stiker kudos:** animasi "ditempel" (scale 1.15 → 1 + rotasi kecil).
- **`prefers-reduced-motion`:** confetti dimatikan (diganti badge "Match!" statis), swipe jadi fade/slide pendek, tanpa rotasi dan mantul.

### 4.9 Ikon & ilustrasi
- Ikon UI: **Lucide** (SVG, stroke 2px, ukuran 20/24). **Emoji nggak dipakai sebagai ikon.**
- Emoji boleh muncul sebagai **isi teks** (chip balasan cepat "Otw! 🏃"), tapi selalu dengan label teks.
- Stiker kudos dan stiker gaya belajar dibuat sebagai **ilustrasi SVG** gaya stiker, bukan emoji. Emoji di PRD cuma placeholder konsep.
- Avatar seed: **ilustrasi** (mis. DiceBear gaya "notionists"/"adventurer"), **bukan foto orang asli**.
- Doodle dekoratif (panah, bintang, garis bawah coretan, solatip) berupa SVG inline dengan `aria-hidden="true"`.

## 5. Elemen khas Sticker Club

1. **Kartu deck = stiker besar:** outline ink 2px, radius 24, bayangan stiker, avatar bulat dengan pinggiran putih. Di atasnya badge matkul (warna §4.4), di bawahnya chip gaya belajar.
2. **Alasan cocok** ditulis pakai Caveat dengan panah coretan, mis. "← sama-sama TI-4 · bareng 3 jam".
3. **Kartu grup** dibedain pakai solatip kuning di pojok atas, tumpukan avatar, dan label "3/5 orang".
4. **Badge "Tugas sama!"** berupa stiker kuning miring.
5. **Kertas:** latar krem dengan tekstur titik/garis halus (CSS, opacity ≤ 4%) supaya teks tetap jelas.
6. **Empty state:** ilustrasi stiker sedih kecil + saran yang bisa langsung diklik, bukan cuma teks.

## 6. Pemetaan per layar

| Layar | Komponen & catatan |
|---|---|
| Landing | Hero dengan Card Fan (kartu calon temen + anotasi tulisan tangan), "Cara kerja" 3 stiker bernomor, CTA cobalt **Coba demo** + tombol outline **Masuk**, Sticker Footer |
| Masuk | Kartu stiker di tengah, tombol Google + tombol demo |
| Onboarding 1–3 | Progress 3 titik stiker. Chip Group (matkul, gaya belajar). Form Rencana (lihat bawah) |
| Cari | Swipe Deck (kartu orang & grup), tombol bulat ✕ / ↶ / ✓ di bawah deck (min 56px), filter matkul pakai Chip Group di atas |
| Form Rencana | Select matkul → tugas, tanggal (Date picker), **Time Window Slider** (langkah 30 menit), segmented Online/Offline/Bebas, input lokasi |
| Modal Match | Confetti + dua avatar yang "ditempel" saling tumpang, CTA **Chat sekarang** / **Lanjut swipe** |
| Sesi | Tab Akan datang / Selesai, kartu Sesi bergaya tiket |
| Detail Sesi + Chat | Kartu Sesi di-pin, bubble chat (punya sendiri cobalt, punya orang lain putih ber-outline), chip balasan cepat, menu ⋯ |
| Kudos | Bottom sheet, grid stiker kudos (Sticker Peel), satu pilihan per anggota |
| Profil | Header avatar + nama, stiker matkul, stiker gaya belajar, **koleksi kudos** kayak halaman album stiker |

## 7. Aturan UX & aksesibilitas (wajib)

Diambil dari checklist `ui-ux-pro-max` dan `impeccable`:
- Kontras teks ≥ 4.5:1 (lihat §4.3), dan fokus keyboard selalu kelihatan (ring cobalt 3px, offset 2px).
- Target sentuh ≥ 44×44px, jarak antar target ≥ 8px.
- Swipe **selalu punya alternatif** tombol dan keyboard (← lewati, → ajak, Ctrl+Z undo). Jangan bergantung ke gesture doang.
- Label form selalu kelihatan (bukan cuma placeholder), dan error muncul di dekat field.
- Ikon tanpa teks wajib punya `aria-label`. Hitungan badge diumumkan lewat `aria-live`.
- Hormati `prefers-reduced-motion` (§4.8).
- Gambar pakai WebP/AVIF lewat `next/image`, ruangnya dipesan duluan (CLS < 0.1).
- `cursor-pointer` dan state hover/active/disabled di semua elemen yang bisa diklik.
- Uji di 375, 768, 1024, dan 1440px.

## 8. Suara & copy

- Bahasa Indonesia santai dengan sapaan **"kamu"**. Hangat dan singkat, nggak lebay.
- Istilah ikut [GLOSSARY.md](GLOSSARY.md): Rencana, Sesi, Ajakan, Match, Stiker kudos.
- Contoh: "Kamu match! 🎉", "Belum ada yang cocok. Coba geser jamnya?", "Ajakan terkirim. Tunggu dia swipe balik ya", "Sesi penuh, cari yang lain yuk".
- Pesan error harus menjelaskan apa yang terjadi dan apa yang bisa dilakukan, nggak cuma "Terjadi kesalahan".

## 9. Konvensi diagram

Diagram di `docs/diagrams/` pakai warna yang sama dengan app:
- Lajur BPMN: Mahasiswa = sunny tint, Sistem = cobalt tint, Temen nugas = pink tint. Gateway = kuning.
- User flow: kuning = masuk & onboarding, biru = Cari, pink = Sesi, hijau = Profil. Kotak putus-putus = modal/sheet/toast.
- Sumber yang bisa diedit: `studybuddy.drawio`. File `.drawio.svg` bisa dibuka di browser dan tetap bisa diedit di draw.io.

## 10. Log keputusan

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 29 Nov 2026 | Arah desain **Sticker Club** (bukan Neo-Brutal Pop / Clay Candy) | Paling nyambung dengan nugas dan paling beda. Dipilih pemilik |
| 29 Nov 2026 | Font Fredoka + Nunito + Caveat (aksen) | Fredoka/Nunito disarankan ui-ux-pro-max untuk vibe playful. Caveat buat nuansa coretan tangan |
| 29 Nov 2026 | Palet krem + ink navy + cobalt/kuning/pink/mint/tangerine | Pencarian tema di 21st kosong, jadi palet disusun sendiri dan kontrasnya dicek |
| 29 Nov 2026 | Merah destructive `#C62828` (bukan `#D93636`) | `#D93636` cuma 4.39:1 di atas krem |
| 29 Nov 2026 | Yang di-swipe = Rencana (ajakan nugas), bukan profil | North star dari riset Focusmate, Bumble BFF, dan Timeleft (lihat PRD §4) |
| 29 Nov 2026 | Kudos berupa stiker, bukan rating bintang | Nyambung sama tema, dan rating ke temen terasa nggak enak |
| 29 Nov 2026 | Avatar seed berupa ilustrasi, bukan foto | Privasi, dan konsisten dengan gaya stiker |
| 29 Nov 2026 | Mobile-first, konten app maks 480px | Mahasiswa nyari temen nugas lewat HP |

## 11. Yang masih terbuka

- Logo dan wordmark StudyBuddy (rencana: wordmark Fredoka + stiker buku kecil).
- Set ilustrasi stiker kudos dan gaya belajar: digambar sendiri atau pakai pack berlisensi.
- Kode komponen 21st belum diambil (§3). Kalau kuota habis atau hasilnya nggak cocok, pakai kandidat di §3.2 atau bikin sendiri pakai Motion.
