-- =========================================================
-- UPDATE: Gacha PC (photocards)
-- Run this once in Supabase → SQL Editor if you set up the
-- database before the gacha feature existed.
-- (schema.sql already includes it for brand-new projects.)
-- =========================================================
create table if not exists public.photocards (
  id bigint generated always as identity primary key,
  image_path text not null,          -- file path in the "fanarts" storage bucket (inside pc/)
  caption text,                      -- e.g. "Sanctuary era"
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.photocards enable row level security;

drop policy if exists "everyone sees photocards" on public.photocards;
create policy "everyone sees photocards" on public.photocards
  for select using (true);
drop policy if exists "admins add photocards" on public.photocards;
create policy "admins add photocards" on public.photocards
  for insert with check (public.is_admin());
drop policy if exists "admins edit photocards" on public.photocards;
create policy "admins edit photocards" on public.photocards
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove photocards" on public.photocards;
create policy "admins remove photocards" on public.photocards
  for delete using (public.is_admin());

grant select on public.photocards to anon, authenticated;
grant insert, update, delete on public.photocards to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
