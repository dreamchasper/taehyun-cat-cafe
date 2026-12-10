-- =========================================================
-- Taehyun's Cat Cafe — Supabase setup
-- Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run again: it skips what already exists.
-- =========================================================

-- ---------- ADMINS ----------
-- Who may use /admin. Add people with the INSERT at the bottom of this file.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins can see admins" on public.admins;
create policy "admins can see admins" on public.admins
  for select using (public.is_admin());

-- ---------- WISHES (the "Orders") ----------
create table if not exists public.wishes (
  id bigint generated always as identity primary key,
  name text not null default '@anonymous' check (char_length(name) between 1 and 40),
  country text not null default 'somewhere on earth' check (char_length(country) between 1 and 40),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  hidden boolean not null default false,
  reports integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.wishes enable row level security;

-- Everyone can read wishes that are not hidden; admins can read all
drop policy if exists "read visible wishes" on public.wishes;
create policy "read visible wishes" on public.wishes
  for select using (hidden = false or public.is_admin());

-- Everyone can post a wish, but cannot hide it or fake report counts
drop policy if exists "anyone can post a wish" on public.wishes;
create policy "anyone can post a wish" on public.wishes
  for insert with check (hidden = false and reports = 0);

-- Only admins can change or delete wishes
drop policy if exists "admins update wishes" on public.wishes;
create policy "admins update wishes" on public.wishes
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete wishes" on public.wishes;
create policy "admins delete wishes" on public.wishes
  for delete using (public.is_admin());

-- Report button: adds 1 report; 3 reports hides the wish until an admin restores it.
-- Change the 3 below if you want a different number.
create or replace function public.report_wish(wish_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.wishes
     set reports = reports + 1,
         hidden  = hidden or (reports + 1) >= 3
   where id = wish_id;
$$;
revoke all on function public.report_wish(bigint) from public;
grant execute on function public.report_wish(bigint) to anon, authenticated;

-- Live updates: new wishes appear for everyone without refreshing
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wishes'
  ) then
    alter publication supabase_realtime add table public.wishes;
  end if;
end $$;

-- ---------- FANARTS (Moartist's Gallery) ----------
create table if not exists public.fanarts (
  id bigint generated always as identity primary key,
  image_path text not null,            -- file path inside the "fanarts" storage bucket
  title text not null default 'Untitled',
  artist text not null default 'Unknown artist',
  handle text,                          -- e.g. @username
  link text,                            -- the artist's account link
  sort integer not null default 0,      -- smaller number = shown first
  created_at timestamptz not null default now()
);
alter table public.fanarts enable row level security;

drop policy if exists "everyone sees fanarts" on public.fanarts;
create policy "everyone sees fanarts" on public.fanarts
  for select using (true);
drop policy if exists "admins add fanarts" on public.fanarts;
create policy "admins add fanarts" on public.fanarts
  for insert with check (public.is_admin());
drop policy if exists "admins edit fanarts" on public.fanarts;
create policy "admins edit fanarts" on public.fanarts
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove fanarts" on public.fanarts;
create policy "admins remove fanarts" on public.fanarts
  for delete using (public.is_admin());

-- ---------- STORAGE BUCKET for fanart images ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fanarts', 'fanarts', true, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

drop policy if exists "fanart images are public" on storage.objects;
create policy "fanart images are public" on storage.objects
  for select using (bucket_id = 'fanarts');
drop policy if exists "admins upload fanart images" on storage.objects;
create policy "admins upload fanart images" on storage.objects
  for insert with check (bucket_id = 'fanarts' and public.is_admin());
drop policy if exists "admins delete fanart images" on storage.objects;
create policy "admins delete fanart images" on storage.objects
  for delete using (bucket_id = 'fanarts' and public.is_admin());

-- =========================================================
-- LAST STEP (run separately, after you created the admin accounts
-- in Authentication → Users). Replace the emails with yours:
--
-- insert into public.admins (user_id, note)
-- select id, email from auth.users
-- where email in ('you@example.com', 'moana@example.com')
-- on conflict do nothing;
-- =========================================================
