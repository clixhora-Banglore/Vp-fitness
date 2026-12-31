-- ============================================================================
-- VP Fitness Studio — Demo Videos Table & Private Storage Bucket Migration
-- Safe & idempotent: keeps RLS ENABLED and bucket STRICTLY PRIVATE.
-- Run this in Supabase Dashboard → SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Create demo_videos table
create table if not exists public.demo_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  storage_path text not null unique,
  thumbnail_path text,
  duration_seconds integer,
  file_size_bytes bigint,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enforce strictly at most ONE active ₹29 demo video at a time
create unique index if not exists idx_demo_videos_single_active
  on public.demo_videos (is_active)
  where is_active = true;

-- 2. updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_demo_videos_updated_at on public.demo_videos;
create trigger trg_demo_videos_updated_at
  before update on public.demo_videos
  for each row execute function public.set_updated_at();

-- 3. Enable RLS and least-privilege grants
alter table public.demo_videos enable row level security;

revoke all on table public.demo_videos from public, anon, authenticated;
grant select, insert, update, delete on table public.demo_videos to authenticated;
grant all on table public.demo_videos to service_role;

drop policy if exists "admins_all_demo_videos" on public.demo_videos;
create policy "admins_all_demo_videos" on public.demo_videos
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Create STRICTLY PRIVATE Storage Bucket: zumba-demo-videos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'zumba-demo-videos',
  'zumba-demo-videos',
  false, -- STRICTLY PRIVATE: No public URLs allowed
  524288000, -- 500 MB max per file
  array['video/mp4', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 524288000,
  allowed_mime_types = array['video/mp4', 'image/jpeg', 'image/png', 'image/webp'];

-- 5. Storage RLS: ONLY authenticated admins can upload, read, update, or delete
--    Paying customers receive short-lived signed URLs strictly from the backend.
drop policy if exists "admins_manage_zumba_videos" on storage.objects;
create policy "admins_manage_zumba_videos" on storage.objects
  for all to authenticated
  using (bucket_id = 'zumba-demo-videos' and public.is_admin())
  with check (bucket_id = 'zumba-demo-videos' and public.is_admin());

