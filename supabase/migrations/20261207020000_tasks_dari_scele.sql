-- Tugas list synced with SCELE (Gasal 2026/2027), read on 7 Dec 2026: only assignments whose deadline
-- hadn't passed, plus "Belajar UAS" for every matkul. The fictional tasks from the first seed are removed;
-- Rencana and Sesi that used them fall back to "Belajar umum" (task_id ON DELETE SET NULL).
-- `deadline` hides a task from the Rencana form once it has passed; `singkatan` is the short label
-- used in "sama-sama …" on deck cards.

alter table public.tasks add column if not exists singkatan text;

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
on conflict (course_id, judul) do update
  set singkatan = excluded.singkatan, jenis = excluded.jenis, deadline = excluded.deadline;

-- Demo slots move to "Belajar UAS", which stays valid through the demo and the exam weeks.
update public.demo_anchors a
set task_id = t.id
from public.courses c, public.tasks t
where c.id = a.course_id and t.course_id = c.id and t.judul = 'Belajar UAS';

-- Remove the fictional tasks from the first seed.
delete from public.tasks
where judul in (
  'Lab DDP 9', 'Lab DDP 10', 'TP 4: Rekursi', 'Kuis Pemrograman 3',
  'TI-4 Integral Tentu', 'TI-5 Teknik Integrasi', 'Pre-Class Quiz 13',
  'PR 6: Relasi Rekurens', 'Kuis Graf',
  'Worksheet 11', 'Pre-Class Quiz 12',
  'Tugas 5: Rangkaian Sekuensial', 'Praktikum Flip-Flop'
);
