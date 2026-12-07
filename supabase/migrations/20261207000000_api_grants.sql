-- Explicit Data API grants. New hosted Supabase projects no longer grant table access to the API roles
-- by default (the local stack still does), so without this every request fails with 42501.
-- Row Level Security (20261201000200_rls.sql) still decides which rows each user can see or change.

grant usage on schema public to anon, authenticated, service_role;

-- Reference data is readable before sign-in (landing page, onboarding).
grant select on public.courses, public.tasks, public.style_tags, public.kudos_stickers to anon;

-- Signed-in users: the policies in the RLS migration limit every one of these.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Admin key (seed script): full access, bypasses RLS by design.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Keep the same rules for anything added later.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
