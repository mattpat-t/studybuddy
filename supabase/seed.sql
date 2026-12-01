-- Reference data (runs on `supabase db reset`). People, Rencana and Sesi come from `npm run seed`.

insert into public.courses (kode, nama, singkatan, warna_stiker) values
  ('DDP1', 'Dasar-Dasar Pemrograman 1', 'DDP 1', 'cobalt'),
  ('KALK1', 'Kalkulus 1', 'Kalkulus', 'sunny'),
  ('MATDIS1', 'Matematika Diskret 1', 'MatDis', 'bubblegum'),
  ('MATH101', 'Math101', 'Math101', 'mint'),
  ('PSD', 'Pengantar Sistem Dijital', 'PSD', 'tangerine')
on conflict (kode) do nothing;

insert into public.tasks (course_id, judul, jenis)
select c.id, t.judul, t.jenis::public.jenis_tugas
from (values
  ('DDP1', 'Lab DDP 9', 'lab'),
  ('DDP1', 'Lab DDP 10', 'lab'),
  ('DDP1', 'TP 4: Rekursi', 'tugas'),
  ('DDP1', 'Kuis Pemrograman 3', 'quiz'),
  ('KALK1', 'TI-4 Integral Tentu', 'tugas'),
  ('KALK1', 'TI-5 Teknik Integrasi', 'tugas'),
  ('KALK1', 'Pre-Class Quiz 13', 'quiz'),
  ('MATDIS1', 'PR 6: Relasi Rekurens', 'tugas'),
  ('MATDIS1', 'Kuis Graf', 'quiz'),
  ('MATH101', 'Worksheet 11', 'tugas'),
  ('MATH101', 'Pre-Class Quiz 12', 'quiz'),
  ('PSD', 'Tugas 5: Rangkaian Sekuensial', 'tugas'),
  ('PSD', 'Praktikum Flip-Flop', 'lab')
) as t(kode, judul, jenis)
join public.courses c on c.kode = t.kode
on conflict (course_id, judul) do nothing;

insert into public.style_tags (key, label) values
  ('pomodoro', 'Pomodoro'),
  ('suka_diskusi', 'Suka diskusi'),
  ('fokus_diem', 'Fokus diem-diem'),
  ('night_owl', 'Night owl'),
  ('morning_person', 'Morning person'),
  ('suka_ngopi', 'Nugas sambil ngopi'),
  ('bikin_catatan', 'Tukang catat'),
  ('musik_lofi', 'Pakai lo-fi')
on conflict (key) do nothing;

insert into public.kudos_stickers (key, label) values
  ('penjelas_handal', 'Penjelas handal'),
  ('tepat_waktu', 'Tepat waktu'),
  ('bawa_snack', 'Bawa snack'),
  ('penyemangat', 'Penyemangat'),
  ('fokus_maksimal', 'Fokus maksimal'),
  ('teman_seru', 'Teman seru')
on conflict (key) do nothing;

-- Demo slots: the seed puts a crowd of seed users on these, and every demo account gets a Rencana here.
insert into public.demo_anchors (course_id, task_id, day_offset, jam_mulai, jam_selesai, mode, catatan_lokasi)
select c.id, t.id, a.day_offset, a.jam_mulai::time, a.jam_selesai::time, a.mode::public.mode_belajar, a.lokasi
from (values
  ('KALK1', 'TI-4 Integral Tentu', 1, '13:00', '17:00', 'offline', 'Perpus Fasilkom lt. 2'),
  ('DDP1', 'Lab DDP 9', 2, '19:00', '22:00', 'online', null)
) as a(kode, judul, day_offset, jam_mulai, jam_selesai, mode, lokasi)
join public.courses c on c.kode = a.kode
join public.tasks t on t.course_id = c.id and t.judul = a.judul
where not exists (select 1 from public.demo_anchors);

insert into public.demo_replies (isi)
select r from unnest(array[
  'Haii! Seneng bisa bareng 😄 Aku udah di Perpus lt. 2 ya',
  'Otw! 🏃 10 menit lagi nyampe',
  'Aku udah nyicil nomor 1–3, nanti kita bahas bareng ya',
  'Mau sambil pomodoro 25 menit? Biar fokus',
  'Halo! Aku bawa snack, kamu bawa semangat aja 🍪'
]) as r
where not exists (select 1 from public.demo_replies);
