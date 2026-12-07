-- StudyBuddy schema. Terms follow GLOSSARY.md; rules R1–R7 follow PRD.md §7.

create type public.mode_belajar as enum ('online', 'offline', 'bebas');
create type public.status_rencana as enum ('aktif', 'match', 'batal');
create type public.status_sesi as enum ('aktif', 'batal');
create type public.arah_swipe as enum ('kiri', 'kanan');
create type public.peran_anggota as enum ('host', 'anggota');
create type public.jenis_pesan as enum ('teks', 'balasan_cepat', 'sistem');
create type public.jenis_tugas as enum ('tugas', 'quiz', 'lab', 'ujian', 'umum');

-- Reference data ------------------------------------------------------------

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null,
  singkatan text not null,
  warna_stiker text not null
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  judul text not null,
  jenis public.jenis_tugas not null default 'tugas',
  deadline date,
  unique (course_id, judul)
);

create table public.style_tags (
  key text primary key,
  label text not null
);

create table public.kudos_stickers (
  key text primary key,
  label text not null
);

-- Profiles -------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nama_panggilan text not null default 'Teman baru',
  angkatan int,
  avatar_key text,
  avatar_url text,
  bio text,
  mode public.mode_belajar not null default 'bebas',
  is_seed boolean not null default false,
  is_demo boolean not null default false,
  demo_expires_at timestamptz,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.profile_courses (
  profile_id uuid not null references public.profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  primary key (profile_id, course_id)
);

create table public.profile_tags (
  profile_id uuid not null references public.profiles on delete cascade,
  tag_key text not null references public.style_tags on delete cascade,
  primary key (profile_id, tag_key)
);

-- Rencana Nugas ----------------------------------------------------------------

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  course_id uuid not null references public.courses,
  task_id uuid references public.tasks on delete set null, -- null = "Belajar umum / UAS"
  mulai timestamptz not null,
  selesai timestamptz not null,
  mode public.mode_belajar not null default 'bebas',
  catatan_lokasi text,
  status public.status_rencana not null default 'aktif',
  session_id uuid,
  created_at timestamptz not null default now(),
  constraint plans_waktu check (selesai > mulai)
);
create index plans_course_aktif on public.plans (course_id, selesai) where status = 'aktif';
create index plans_owner on public.plans (owner_id);

-- Sesi ------------------------------------------------------------------------

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses,
  task_id uuid references public.tasks on delete set null,
  mulai timestamptz not null,
  selesai timestamptz not null,
  mode public.mode_belajar not null,
  lokasi text,
  link_meet text,
  terbuka_grup boolean not null default false,
  maks_anggota int not null default 5 check (maks_anggota between 2 and 5),
  status public.status_sesi not null default 'aktif',
  dibuat_dari_plan_id uuid references public.plans on delete set null,
  created_at timestamptz not null default now(),
  constraint sessions_waktu check (selesai > mulai)
);

alter table public.plans
  add constraint plans_session_fk foreign key (session_id) references public.sessions on delete set null;

create table public.session_members (
  session_id uuid not null references public.sessions on delete cascade,
  profile_id uuid not null references public.profiles on delete cascade,
  peran public.peran_anggota not null default 'anggota',
  joined_at timestamptz not null default now(),
  primary key (session_id, profile_id)
);
create index session_members_profile on public.session_members (profile_id);

-- Swipes: one per (my Rencana, target) pair. Target is a Rencana (kartu orang) or a Sesi (kartu grup).
create table public.swipes (
  id uuid primary key default gen_random_uuid(),
  swiper_id uuid not null references public.profiles on delete cascade,
  swiper_plan_id uuid not null references public.plans on delete cascade,
  plan_id uuid references public.plans on delete cascade,
  session_id uuid references public.sessions on delete cascade,
  arah public.arah_swipe not null,
  created_at timestamptz not null default now(),
  constraint swipes_one_target check ((plan_id is null) <> (session_id is null))
);
create unique index swipes_pair_plan on public.swipes (swiper_plan_id, plan_id) where plan_id is not null;
create unique index swipes_pair_session on public.swipes (swiper_plan_id, session_id) where session_id is not null;
create index swipes_target_plan on public.swipes (plan_id) where plan_id is not null;

-- Chat ------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions on delete cascade,
  sender_id uuid references public.profiles on delete cascade, -- null = pesan sistem
  isi text not null check (char_length(isi) between 1 and 1000),
  jenis public.jenis_pesan not null default 'teks',
  created_at timestamptz not null default now()
);
create index messages_session on public.messages (session_id, created_at);

create table public.session_reads (
  session_id uuid not null references public.sessions on delete cascade,
  profile_id uuid not null references public.profiles on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (session_id, profile_id)
);

-- Kudos -----------------------------------------------------------------------

create table public.kudos (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions on delete cascade,
  dari_id uuid not null references public.profiles on delete cascade,
  untuk_id uuid not null references public.profiles on delete cascade,
  stiker_key text not null references public.kudos_stickers,
  created_at timestamptz not null default now(),
  unique (session_id, dari_id, untuk_id),
  check (dari_id <> untuk_id)
);

-- Safety ----------------------------------------------------------------------

create table public.blocks (
  blocker_id uuid not null references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  pelapor_id uuid not null references public.profiles on delete cascade,
  target_id uuid not null references public.profiles on delete cascade,
  session_id uuid references public.sessions on delete set null,
  alasan text,
  created_at timestamptz not null default now()
);

-- Demo support ------------------------------------------------------------------

-- Slots where the seed guarantees a crowd; demo accounts get Rencana placed here.
create table public.demo_anchors (
  id serial primary key,
  course_id uuid not null references public.courses on delete cascade,
  task_id uuid references public.tasks on delete set null,
  day_offset int not null,
  jam_mulai time not null,
  jam_selesai time not null,
  mode public.mode_belajar not null default 'bebas',
  catatan_lokasi text
);

create table public.demo_replies (
  id serial primary key,
  isi text not null
);
