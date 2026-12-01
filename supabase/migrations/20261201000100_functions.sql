-- Matching logic. All writes that touch more than one row go through these functions
-- so each business rule (PRD §7) runs in a single transaction.

-- Helpers -----------------------------------------------------------------------

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.is_member(p_session uuid, p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from session_members where session_id = p_session and profile_id = p_profile);
$$;

-- Seed users are only visible to demo accounts; demo accounts only see seed users (and themselves).
-- Real users never see seed or demo users.
create or replace function public.can_see(viewer uuid, target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select viewer = target or exists (
    select 1 from profiles v, profiles t
    where v.id = viewer and t.id = target
      and case
        when v.is_demo then t.is_seed
        when v.is_seed then true
        else not t.is_seed and not t.is_demo
      end
  );
$$;

create or replace function public.overlap_minutes(a_mulai timestamptz, a_selesai timestamptz, b_mulai timestamptz, b_selesai timestamptz)
returns int language sql immutable as $$
  select greatest(0, floor(extract(epoch from (least(a_selesai, b_selesai) - greatest(a_mulai, b_mulai))) / 60))::int;
$$;

-- R4: mode Sesi dari dua Rencana. Kalau salah satu "bebas", pakai yang lain. Kalau bentrok, pakai mode Host.
create or replace function public.resolve_mode(host_mode public.mode_belajar, other_mode public.mode_belajar)
returns public.mode_belajar language sql immutable as $$
  select case
    when host_mode = 'bebas' then other_mode
    else host_mode
  end;
$$;

-- New auth user -> profile --------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nama_panggilan, avatar_url, is_demo)
  values (
    new.id,
    coalesce(split_part(new.raw_user_meta_data->>'full_name', ' ', 1), new.raw_user_meta_data->>'name', 'Teman baru'),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Deck (F5, R1) -------------------------------------------------------------------

create or replace function public.deck_for(p_course uuid default null, p_limit int default 30)
returns table (
  kind text,
  my_plan_id uuid,
  target_plan_id uuid,
  target_session_id uuid,
  owner_id uuid,
  nama_panggilan text,
  angkatan int,
  avatar_key text,
  avatar_url text,
  bio text,
  course_id uuid,
  task_id uuid,
  task_judul text,
  mulai timestamptz,
  selesai timestamptz,
  mode public.mode_belajar,
  catatan_lokasi text,
  irisan_menit int,
  tugas_sama boolean,
  mode_sama boolean,
  gaya_sama int,
  jumlah_anggota int,
  tags text[]
)
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as id),
  my_plans as (
    select p.* from plans p, me
    where p.owner_id = me.id and p.status = 'aktif' and p.selesai > now()
      and (p_course is null or p.course_id = p_course)
  ),
  my_tags as (select tag_key from profile_tags, me where profile_id = me.id),
  people as (
    select distinct on (t.id)
      'orang'::text as kind, mp.id as my_plan_id, t.id as target_plan_id, null::uuid as target_session_id,
      t.owner_id, t.course_id, t.task_id, t.mulai, t.selesai, t.mode, t.catatan_lokasi,
      overlap_minutes(mp.mulai, mp.selesai, t.mulai, t.selesai) as irisan_menit,
      (t.task_id is not distinct from mp.task_id) as tugas_sama,
      (t.mode = mp.mode or t.mode = 'bebas' or mp.mode = 'bebas') as mode_sama,
      null::int as jumlah_anggota
    from my_plans mp
    join plans t on t.course_id = mp.course_id and t.status = 'aktif' and t.selesai > now()
    cross join me
    where t.owner_id <> me.id
      and overlap_minutes(mp.mulai, mp.selesai, t.mulai, t.selesai) >= 60
      and can_see(me.id, t.owner_id)
      and not is_blocked(me.id, t.owner_id)
      and not exists (select 1 from swipes s where s.swiper_plan_id = mp.id and s.plan_id = t.id)
    order by t.id,
      (t.task_id is not distinct from mp.task_id) desc,
      overlap_minutes(mp.mulai, mp.selesai, t.mulai, t.selesai) desc
  ),
  groups as (
    select distinct on (s.id)
      'grup'::text, mp.id, null::uuid, s.id,
      h.profile_id, s.course_id, s.task_id, s.mulai, s.selesai, s.mode, coalesce(s.lokasi, s.link_meet),
      overlap_minutes(mp.mulai, mp.selesai, s.mulai, s.selesai),
      (s.task_id is not distinct from mp.task_id),
      (s.mode = mp.mode or s.mode = 'bebas' or mp.mode = 'bebas'),
      (select count(*)::int from session_members m where m.session_id = s.id)
    from my_plans mp
    join sessions s on s.course_id = mp.course_id and s.terbuka_grup and s.status = 'aktif' and s.selesai > now()
    join session_members h on h.session_id = s.id and h.peran = 'host'
    cross join me
    where not is_member(s.id, me.id)
      and (select count(*) from session_members m where m.session_id = s.id) < s.maks_anggota
      and overlap_minutes(mp.mulai, mp.selesai, s.mulai, s.selesai) >= 60
      and can_see(me.id, h.profile_id)
      and not exists (
        select 1 from session_members m where m.session_id = s.id and is_blocked(me.id, m.profile_id)
      )
      and not exists (select 1 from swipes sw where sw.swiper_plan_id = mp.id and sw.session_id = s.id)
    order by s.id,
      (s.task_id is not distinct from mp.task_id) desc,
      overlap_minutes(mp.mulai, mp.selesai, s.mulai, s.selesai) desc
  ),
  cards as (select * from people union all select * from groups)
  select c.kind, c.my_plan_id, c.target_plan_id, c.target_session_id, c.owner_id,
    pr.nama_panggilan, pr.angkatan, pr.avatar_key, pr.avatar_url, pr.bio,
    c.course_id, c.task_id, tk.judul, c.mulai, c.selesai, c.mode, c.catatan_lokasi,
    c.irisan_menit, c.tugas_sama, c.mode_sama,
    (select count(*)::int from profile_tags pt where pt.profile_id = c.owner_id and pt.tag_key in (select tag_key from my_tags)),
    c.jumlah_anggota,
    array(select tag_key from profile_tags pt where pt.profile_id = c.owner_id order by tag_key)
  from cards c
  join profiles pr on pr.id = c.owner_id
  left join tasks tk on tk.id = c.task_id
  order by c.tugas_sama desc, c.irisan_menit desc, c.mode_sama desc,
    (select count(*) from profile_tags pt where pt.profile_id = c.owner_id and pt.tag_key in (select tag_key from my_tags)) desc,
    c.mulai asc
  limit p_limit;
$$;

-- Join Sesi grup (R3) ---------------------------------------------------------------

create or replace function public.join_session(p_my_plan uuid, p_session uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  s sessions%rowtype;
  mp plans%rowtype;
  n int;
begin
  select * into mp from plans where id = p_my_plan and owner_id = me for update;
  if not found or mp.status <> 'aktif' then
    raise exception 'Rencana tidak aktif' using errcode = 'P0001';
  end if;

  select * into s from sessions where id = p_session for update;
  if not found or s.status <> 'aktif' or not s.terbuka_grup then
    return jsonb_build_object('result', 'tutup');
  end if;
  if is_member(s.id, me) then
    return jsonb_build_object('result', 'gabung', 'session_id', s.id);
  end if;
  if exists (select 1 from session_members m where m.session_id = s.id and is_blocked(me, m.profile_id)) then
    return jsonb_build_object('result', 'tutup');
  end if;

  select count(*) into n from session_members where session_id = s.id;
  if n >= s.maks_anggota then
    return jsonb_build_object('result', 'penuh');
  end if;

  insert into session_members (session_id, profile_id, peran) values (s.id, me, 'anggota');
  update plans set status = 'match', session_id = s.id where id = mp.id;
  insert into messages (session_id, sender_id, isi, jenis)
    values (s.id, null, (select nama_panggilan from profiles where id = me) || ' gabung ke Sesi', 'sistem');

  return jsonb_build_object('result', 'gabung', 'session_id', s.id);
end;
$$;

-- Swipe (F5, R2, R4, R5) -----------------------------------------------------------------

create or replace function public.swipe(
  p_my_plan uuid,
  p_arah public.arah_swipe,
  p_target_plan uuid default null,
  p_target_session uuid default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  mp plans%rowtype;
  tp plans%rowtype;
  new_session uuid;
  host_mode public.mode_belajar;
begin
  if (p_target_plan is null) = (p_target_session is null) then
    raise exception 'Pilih tepat satu target' using errcode = '22023';
  end if;

  -- Lock both Rencana in a fixed order so two simultaneous right swipes can't miss each other.
  if p_target_plan is not null then
    perform 1 from plans where id in (p_my_plan, p_target_plan) order by id for update;
  end if;

  select * into mp from plans where id = p_my_plan and owner_id = me;
  if not found or mp.status <> 'aktif' then
    raise exception 'Rencana tidak aktif' using errcode = 'P0001';
  end if;

  if p_target_session is not null then
    insert into swipes (swiper_id, swiper_plan_id, session_id, arah)
      values (me, mp.id, p_target_session, p_arah)
      on conflict do nothing;
    if p_arah = 'kiri' then
      return jsonb_build_object('result', 'lewat');
    end if;
    return join_session(mp.id, p_target_session);
  end if;

  select * into tp from plans where id = p_target_plan;
  if not found or tp.owner_id = me then
    raise exception 'Rencana tujuan tidak ditemukan' using errcode = 'P0002';
  end if;

  insert into swipes (swiper_id, swiper_plan_id, plan_id, arah)
    values (me, mp.id, tp.id, p_arah)
    on conflict do nothing;

  if p_arah = 'kiri' then
    return jsonb_build_object('result', 'lewat');
  end if;

  -- Match only if the other side already swiped right on this exact pair, and their Rencana is still open.
  if tp.status <> 'aktif' or tp.selesai <= now() or is_blocked(me, tp.owner_id)
     or not exists (
       select 1 from swipes s
       where s.swiper_plan_id = tp.id and s.plan_id = mp.id and s.arah = 'kanan'
     ) then
    return jsonb_build_object('result', 'ajakan');
  end if;

  host_mode := mp.mode; -- the second swiper triggers the match, so they are Host
  insert into sessions (course_id, task_id, mulai, selesai, mode, lokasi, dibuat_dari_plan_id)
  values (
    mp.course_id,
    case when mp.task_id is not distinct from tp.task_id then mp.task_id else null end,
    greatest(mp.mulai, tp.mulai),
    least(mp.selesai, tp.selesai),
    resolve_mode(host_mode, tp.mode),
    coalesce(nullif(trim(mp.catatan_lokasi), ''), nullif(trim(tp.catatan_lokasi), '')),
    mp.id
  )
  returning id into new_session;

  insert into session_members (session_id, profile_id, peran) values
    (new_session, me, 'host'),
    (new_session, tp.owner_id, 'anggota');
  update plans set status = 'match', session_id = new_session where id in (mp.id, tp.id);
  insert into messages (session_id, sender_id, isi, jenis)
    values (new_session, null, 'Kalian match! Atur tempat dan jamnya di sini ya.', 'sistem');

  return jsonb_build_object('result', 'match', 'session_id', new_session, 'with', tp.owner_id);
end;
$$;

-- Undo (Q7): only "lewat" and unanswered "ajakan" can be undone.
create or replace function public.undo_swipe(p_swipe uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  sw swipes%rowtype;
  mp plans%rowtype;
begin
  select * into sw from swipes
  where swiper_id = me and (p_swipe is null or id = p_swipe)
  order by created_at desc limit 1;
  if not found then
    return jsonb_build_object('result', 'kosong');
  end if;

  select * into mp from plans where id = sw.swiper_plan_id;
  if sw.arah = 'kanan' and mp.status <> 'aktif' then
    return jsonb_build_object('result', 'terkunci');
  end if;

  delete from swipes where id = sw.id;
  return jsonb_build_object('result', 'dibatalkan', 'swipe_id', sw.id);
end;
$$;

-- Leave Sesi (Q6) ------------------------------------------------------------------------

create or replace function public.leave_session(p_session uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  was_host boolean;
  remaining int;
begin
  perform 1 from sessions where id = p_session for update;
  select peran = 'host' into was_host from session_members where session_id = p_session and profile_id = me;
  if not found then
    raise exception 'Kamu bukan anggota Sesi ini' using errcode = '42501';
  end if;

  delete from session_members where session_id = p_session and profile_id = me;
  update plans set status = 'batal' where owner_id = me and session_id = p_session;

  select count(*) into remaining from session_members where session_id = p_session;
  if remaining < 2 then
    update sessions set status = 'batal', terbuka_grup = false where id = p_session;
  elsif was_host then
    update session_members set peran = 'host'
    where session_id = p_session
      and profile_id = (select profile_id from session_members where session_id = p_session order by joined_at limit 1);
  end if;

  insert into messages (session_id, sender_id, isi, jenis)
    values (p_session, null, (select nama_panggilan from profiles where id = me) || ' keluar dari Sesi', 'sistem');

  return jsonb_build_object('result', case when remaining < 2 then 'batal' else 'keluar' end);
end;
$$;

-- Kudos (R6, Q18: up to 7 days after the Sesi ends) ------------------------------------------

create or replace function public.give_kudos(p_session uuid, p_untuk uuid, p_stiker text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  s sessions%rowtype;
begin
  select * into s from sessions where id = p_session;
  if not found or not is_member(p_session, me) or not is_member(p_session, p_untuk) then
    raise exception 'Bukan anggota Sesi ini' using errcode = '42501';
  end if;
  if now() < s.selesai then
    raise exception 'Kudos baru bisa dikasih setelah Sesi selesai' using errcode = 'P0001';
  end if;
  if now() > s.selesai + interval '7 days' then
    raise exception 'Waktu kasih kudos sudah lewat' using errcode = 'P0001';
  end if;
  insert into kudos (session_id, dari_id, untuk_id, stiker_key) values (p_session, me, p_untuk, p_stiker);
  return jsonb_build_object('result', 'ok');
exception when unique_violation then
  raise exception 'Kamu sudah kasih kudos ke dia di Sesi ini' using errcode = '23505';
end;
$$;

-- Editing a Rencana's time voids its pending Ajakan (Q6) -------------------------------------

create or replace function public.plans_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'aktif' and (new.mulai, new.selesai, new.course_id, new.mode) is distinct from (old.mulai, old.selesai, old.course_id, old.mode) then
    raise exception 'Rencana yang sudah jadi Sesi tidak bisa diubah' using errcode = 'P0001';
  end if;
  if (new.mulai, new.selesai, new.course_id) is distinct from (old.mulai, old.selesai, old.course_id) then
    delete from swipes where (plan_id = old.id or swiper_plan_id = old.id) and arah = 'kanan';
  end if;
  return new;
end;
$$;

create trigger plans_before_update before update on public.plans
  for each row execute function public.plans_before_update();

-- Demo accounts (Q2, Q3, Q16) ----------------------------------------------------------------

create or replace function public.cleanup_expired_demos()
returns int language plpgsql security definer set search_path = public, auth as $$
declare n int;
begin
  delete from auth.users u
  using public.profiles p
  where p.id = u.id and p.is_demo and p.demo_expires_at < now();
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Turns the calling anonymous user into a ready-to-demo account:
-- full profile, Rencana on anchor slots, and seed users who already swiped right on them.
create or replace function public.setup_demo_account()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a record;
  new_plan uuid;
  day date := (now() at time zone 'Asia/Jakarta')::date;
  plans_made int := 0;
begin
  if not exists (select 1 from profiles where id = me and is_demo) then
    raise exception 'Hanya untuk akun demo' using errcode = '42501';
  end if;
  if exists (select 1 from plans where owner_id = me) then
    return jsonb_build_object('result', 'sudah');
  end if;

  perform cleanup_expired_demos();

  update profiles set
    nama_panggilan = 'Kamu (Demo)', angkatan = 2026, avatar_key = 'demo', mode = 'bebas',
    bio = 'Lagi nyobain StudyBuddy. Suka nugas sambil ngopi.',
    demo_expires_at = now() + interval '24 hours', onboarded_at = now()
  where id = me;

  insert into profile_courses (profile_id, course_id) select me, id from courses on conflict do nothing;
  insert into profile_tags (profile_id, tag_key)
    select me, key from style_tags where key in ('pomodoro', 'suka_diskusi', 'night_owl') on conflict do nothing;

  for a in select * from demo_anchors order by id loop
    insert into plans (owner_id, course_id, task_id, mulai, selesai, mode, catatan_lokasi)
    values (
      me, a.course_id, a.task_id,
      ((day + a.day_offset) + a.jam_mulai) at time zone 'Asia/Jakarta',
      ((day + a.day_offset) + a.jam_selesai) at time zone 'Asia/Jakarta',
      a.mode, a.catatan_lokasi
    )
    returning id into new_plan;
    plans_made := plans_made + 1;

    -- Seed users on this slot swipe right first, so the demo's first right swipes match instantly.
    insert into swipes (swiper_id, swiper_plan_id, plan_id, arah)
    select sp.owner_id, sp.id, new_plan, 'kanan'
    from plans sp
    join profiles pr on pr.id = sp.owner_id and pr.is_seed
    where sp.course_id = a.course_id and sp.status = 'aktif'
      and overlap_minutes(sp.mulai, sp.selesai,
            ((day + a.day_offset) + a.jam_mulai) at time zone 'Asia/Jakarta',
            ((day + a.day_offset) + a.jam_selesai) at time zone 'Asia/Jakarta') >= 60
      and sp.task_id is not distinct from a.task_id
    order by sp.id
    limit 3
    on conflict do nothing;
  end loop;

  return jsonb_build_object('result', 'ok', 'plans', plans_made);
end;
$$;

-- Scripted reply from a seed member, called by the client a few seconds after a match/join.
create or replace function public.demo_seed_reply(p_session uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  seed_member uuid;
  reply text;
  already int;
begin
  if not exists (select 1 from profiles where id = me and is_demo) or not is_member(p_session, me) then
    return jsonb_build_object('result', 'skip');
  end if;
  select m.profile_id into seed_member
  from session_members m join profiles p on p.id = m.profile_id and p.is_seed
  where m.session_id = p_session order by random() limit 1;
  if seed_member is null then
    return jsonb_build_object('result', 'skip');
  end if;
  select count(*) into already from messages where session_id = p_session and sender_id in (
    select profile_id from session_members sm join profiles p on p.id = sm.profile_id and p.is_seed where sm.session_id = p_session);
  if already >= 2 then
    return jsonb_build_object('result', 'skip');
  end if;
  select isi into reply from demo_replies order by random() limit 1;
  insert into messages (session_id, sender_id, isi) values (p_session, seed_member, reply);
  return jsonb_build_object('result', 'ok');
end;
$$;

-- Function grants ----------------------------------------------------------------------------

revoke execute on function public.cleanup_expired_demos() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.plans_before_update() from public, anon, authenticated;
grant execute on function public.deck_for(uuid, int) to authenticated;
grant execute on function public.swipe(uuid, public.arah_swipe, uuid, uuid) to authenticated;
grant execute on function public.join_session(uuid, uuid) to authenticated;
grant execute on function public.undo_swipe(uuid) to authenticated;
grant execute on function public.leave_session(uuid) to authenticated;
grant execute on function public.give_kudos(uuid, uuid, text) to authenticated;
grant execute on function public.setup_demo_account() to authenticated;
grant execute on function public.demo_seed_reply(uuid) to authenticated;
