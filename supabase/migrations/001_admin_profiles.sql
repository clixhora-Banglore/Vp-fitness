-- ============================================================================
-- VP Fitness Studio — Fix admin_profiles Permissions & Least-Privilege Grants
-- Safe & idempotent: keeps RLS ENABLED and does NOT grant access to `anon`
-- or allow users to insert/update/delete their own admin role.
-- Run this in Supabase Dashboard → SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Ensure admin_profiles table exists and references auth.users(id)
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'admin'
    check (role in ('super_admin', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. Security-definer helper to verify admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.user_id = auth.uid()
      and ap.role in ('super_admin', 'admin')
  );
$$;

-- 3. Enable Row Level Security (RLS)
alter table public.admin_profiles enable row level security;

-- 4. Least-privilege SQL GRANTs (required by PostgreSQL alongside RLS)
grant usage on schema public to authenticated;
revoke all on table public.admin_profiles from public, anon, authenticated;
grant select on table public.admin_profiles to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 5. RLS Policy: authenticated users can SELECT ONLY their own admin profile
drop policy if exists "admins_read_own_profile" on public.admin_profiles;
create policy "admins_read_own_profile" on public.admin_profiles
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- No INSERT, UPDATE, or DELETE policies or grants exist for `anon` or
-- `authenticated`. Only SQL Editor / service_role can assign admin roles.

-- 6. Ensure existing admin UUID is linked to super_admin role
insert into public.admin_profiles (user_id, full_name, role)
values (
  'bbc64e3a-6b8a-4019-ab2b-f415db48e53e',
  'Sudharsanan',
  'super_admin'
)
on conflict (user_id) do update
  set role = excluded.role;
