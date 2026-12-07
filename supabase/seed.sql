-- Reference data (runs on `supabase db reset`). People, Rencana and Sesi come from `npm run seed`.

insert into public.courses (kode, nama, singkatan, warna_stiker) values
  ('DDP1', 'Dasar-Dasar Pemrograman 1', 'DDP 1', 'cobalt'),
  ('KALK1', 'Kalkulus 1', 'Kalkulus', 'sunny'),
  ('MATDIS1', 'Matematika Diskret 1', 'MatDis', 'bubblegum'),
  ('MATH101', 'Math101', 'Math101', 'mint'),
  ('PSD', 'Pengantar Sistem Dijital', 'PSD', 'tangerine')
on conflict (kode) do nothing;

-- Tugas from SCELE (Gasal 2026/2027) still open on 7 Dec 2026, plus "Belajar UAS" per matkul.
-- Keep in step with migration 20261207020000_tasks_dari_scele.sql.
insert into public.tasks (course_id, judul, singkatan, jenis, deadline)
select c.id, t.judul, t.singkatan, t.jenis::public.jenis_tugas, t.deadline::date
from (values
  ('DDP1',    'Link Repositori GitHub & Video Demo',                 'Repo & Video', 'tugas', '2026-12-10'),
  ('DDP1',    'Belajar UAS',                                         'UAS',          'ujian', null),
  ('KALK1',   'Tugas Kelompok 2: Aplikasi Integral',                 'TK-2',         'tugas', '2026-12-08'),
  ('KALK1',   'Tugas Individu 4: Integral Tentu & Aplikasi Integral', 'TI-4',        'tugas', '2026-12-08'),
  ('KALK1',   'Belajar UAS',                                         'UAS',          'ujian', null),
  ('MATDIS1', 'Belajar UAS',                                         'UAS',          'ujian', '2026-12-17'),
  ('MATH101', 'Belajar UAS',                                         'UAS',          'ujian', null),
  ('PSD',     'Tugas Mandiri 8',                                     'TM 8',         'tugas', '2026-12-07'),
  ('PSD',     'Belajar UAS',                                         'UAS',          'ujian', null)
) as t(kode, judul, singkatan, jenis, deadline)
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
  ('KALK1', 'Belajar UAS', 1, '13:00', '17:00', 'offline', 'Perpus Fasilkom lt. 2'),
  ('DDP1', 'Belajar UAS', 2, '19:00', '22:00', 'online', null)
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
