-- Email + password accounts: the sign-up form sends `nama_panggilan` as user metadata,
-- so the profile starts with the name the user typed. Google (full_name) and demo accounts keep working.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nama_panggilan, avatar_url, is_demo)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data->>'nama_panggilan'), ''),
      nullif(split_part(new.raw_user_meta_data->>'full_name', ' ', 1), ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      'Teman baru'
    ), 30),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Edit profil rules, enforced by the database as well as the form.
alter table public.profiles
  add constraint profiles_nama_panjang check (char_length(trim(nama_panggilan)) between 1 and 30),
  add constraint profiles_bio_panjang check (bio is null or char_length(bio) <= 160),
  add constraint profiles_angkatan_wajar check (angkatan is null or angkatan between 2000 and 2100);
