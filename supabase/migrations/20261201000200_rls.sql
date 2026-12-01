-- Row Level Security (F10). Multi-row writes go through security-definer functions;
-- tables only allow the direct writes the UI needs.

alter table public.courses enable row level security;
alter table public.tasks enable row level security;
alter table public.style_tags enable row level security;
alter table public.kudos_stickers enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_courses enable row level security;
alter table public.profile_tags enable row level security;
alter table public.plans enable row level security;
alter table public.sessions enable row level security;
alter table public.session_members enable row level security;
alter table public.swipes enable row level security;
alter table public.messages enable row level security;
alter table public.session_reads enable row level security;
alter table public.kudos enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.demo_anchors enable row level security;
alter table public.demo_replies enable row level security;

-- Reference data: readable by anyone signed in.
create policy "read courses" on public.courses for select to authenticated, anon using (true);
create policy "read tasks" on public.tasks for select to authenticated, anon using (true);
create policy "read style tags" on public.style_tags for select to authenticated, anon using (true);
create policy "read kudos stickers" on public.kudos_stickers for select to authenticated, anon using (true);

-- Profiles
create policy "see visible profiles" on public.profiles for select to authenticated
  using (public.can_see(auth.uid(), id) or exists (
    select 1 from public.session_members a join public.session_members b on a.session_id = b.session_id
    where a.profile_id = auth.uid() and b.profile_id = profiles.id));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and not is_seed);

create policy "see profile courses" on public.profile_courses for select to authenticated using (true);
create policy "manage own courses" on public.profile_courses for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "see profile tags" on public.profile_tags for select to authenticated using (true);
create policy "manage own tags" on public.profile_tags for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Rencana: owners manage their own; others read through deck_for().
create policy "see own plans" on public.plans for select to authenticated using (owner_id = auth.uid());
create policy "create own plans" on public.plans for insert to authenticated
  with check (owner_id = auth.uid() and status = 'aktif' and session_id is null);
create policy "edit own active plans" on public.plans for update to authenticated
  using (owner_id = auth.uid() and status = 'aktif') with check (owner_id = auth.uid() and status in ('aktif', 'batal'));
create policy "delete own active plans" on public.plans for delete to authenticated
  using (owner_id = auth.uid() and status = 'aktif');

-- Sesi: members see theirs; Host edits details.
create policy "see my sessions" on public.sessions for select to authenticated
  using (public.is_member(id, auth.uid()));
create policy "host edits session" on public.sessions for update to authenticated
  using (exists (select 1 from public.session_members m where m.session_id = sessions.id and m.profile_id = auth.uid() and m.peran = 'host'))
  with check (status = 'aktif');

create policy "see members of my sessions" on public.session_members for select to authenticated
  using (public.is_member(session_id, auth.uid()));

-- Swipes: private to the swiper; written by swipe().
create policy "see own swipes" on public.swipes for select to authenticated using (swiper_id = auth.uid());

-- Chat (R7: blocked users' messages are hidden).
create policy "read chat of my sessions" on public.messages for select to authenticated
  using (public.is_member(session_id, auth.uid()) and (sender_id is null or not public.is_blocked(auth.uid(), sender_id)));
create policy "send chat in my sessions" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid() and jenis in ('teks', 'balasan_cepat') and public.is_member(session_id, auth.uid())
    and exists (select 1 from public.sessions s where s.id = session_id and s.status = 'aktif')
  );

create policy "own read markers" on public.session_reads for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid() and public.is_member(session_id, auth.uid()));

-- Kudos: collections are public to signed-in users; written by give_kudos().
create policy "see kudos" on public.kudos for select to authenticated using (true);

-- Safety
create policy "own blocks" on public.blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "file reports" on public.reports for insert to authenticated with check (pelapor_id = auth.uid());

-- Demo tables are internal (no policies = no direct access).

-- Realtime chat and session updates
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.session_members;
