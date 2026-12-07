-- Demo accounts also get one finished Sesi with chat and kudos, so the Sesi "Selesai" tab
-- and the Profil kudos collection aren't empty on first open (PRD §9).

create or replace function public.seed_demo_history(p_demo uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  c uuid;
  t uuid;
  s uuid;
  friends uuid[];
  day date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select array_agg(id) into friends from (select id from profiles where is_seed order by random() limit 2) x;
  if coalesce(array_length(friends, 1), 0) < 2 then
    return;
  end if;
  select id into c from courses where kode = 'MATDIS1';
  select id into t from tasks where course_id = c order by judul limit 1;

  insert into sessions (course_id, task_id, mulai, selesai, mode, lokasi)
  values (c, t, ((day - 2) + time '13:00') at time zone 'Asia/Jakarta', ((day - 2) + time '16:00') at time zone 'Asia/Jakarta',
          'offline', 'Perpus Fasilkom lt. 2')
  returning id into s;

  insert into session_members (session_id, profile_id, peran, joined_at) values
    (s, friends[1], 'host', now() - interval '3 days'),
    (s, p_demo, 'anggota', now() - interval '3 days'),
    (s, friends[2], 'anggota', now() - interval '3 days');

  insert into messages (session_id, sender_id, isi, jenis, created_at) values
    (s, null, 'Kalian match! Atur tempat dan jamnya di sini ya.', 'sistem', now() - interval '3 days'),
    (s, friends[1], 'Aku udah booking meja di Perpus lt. 2 ya', 'teks', now() - interval '3 days' + interval '2 minutes'),
    (s, p_demo, 'Otw! 🏃', 'balasan_cepat', now() - interval '2 days 1 hour'),
    (s, friends[2], 'Makasih udah ngajarin relasi rekurens, akhirnya ngerti 🙏', 'teks', now() - interval '2 days');

  insert into kudos (session_id, dari_id, untuk_id, stiker_key) values
    (s, friends[1], p_demo, 'penjelas_handal'),
    (s, friends[2], p_demo, 'bawa_snack');
end;
$$;

revoke execute on function public.seed_demo_history(uuid) from public, anon, authenticated;

create or replace function public.setup_demo_account()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a record;
  new_plan uuid;
  day date := (now() at time zone 'Asia/Jakarta')::date;
  a_mulai timestamptz;
  a_selesai timestamptz;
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
    a_mulai := ((day + a.day_offset) + a.jam_mulai) at time zone 'Asia/Jakarta';
    a_selesai := ((day + a.day_offset) + a.jam_selesai) at time zone 'Asia/Jakarta';
    insert into plans (owner_id, course_id, task_id, mulai, selesai, mode, catatan_lokasi)
    values (me, a.course_id, a.task_id, a_mulai, a_selesai, a.mode, a.catatan_lokasi)
    returning id into new_plan;
    plans_made := plans_made + 1;

    -- Every seed user on the same tugas swipes right first, so the top cards (same tugas ranks first) match instantly.
    insert into swipes (swiper_id, swiper_plan_id, plan_id, arah)
    select sp.owner_id, sp.id, new_plan, 'kanan'
    from plans sp
    join profiles pr on pr.id = sp.owner_id and pr.is_seed
    where sp.course_id = a.course_id and sp.status = 'aktif'
      and sp.task_id is not distinct from a.task_id
      and overlap_minutes(sp.mulai, sp.selesai, a_mulai, a_selesai) >= 60
    order by sp.id
    on conflict do nothing;
  end loop;

  perform seed_demo_history(me);

  return jsonb_build_object('result', 'ok', 'plans', plans_made);
end;
$$;
