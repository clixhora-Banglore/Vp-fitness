-- ============================================================================
-- VP FITNESS STUDIO — PAID ₹29 ZUMBA DEMO PLATFORM
-- Supabase PostgreSQL Schema, Private Storage Bucket, Triggers & RLS Policies
-- ============================================================================
-- Run this script once in your Supabase SQL Editor (Project > SQL Editor).
-- All tables enable Row Level Security (RLS). No public access is granted to
-- customer records, payment records, admin profiles, or private demo videos.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  mobile_number text not null,
  whatsapp_number text not null,
  email text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_email on public.customers (lower(email));
create index if not exists idx_customers_mobile on public.customers (mobile_number);
create index if not exists idx_customers_created_at on public.customers (created_at desc);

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

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  amount integer not null default 2900, -- stored in paise (2900 = ₹29 INR)
  currency text not null default 'INR',
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'successful', 'failed', 'refunded')),
  failure_reason text,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create index if not exists idx_payments_customer_id on public.payments (customer_id);
create index if not exists idx_payments_status on public.payments (payment_status);
create index if not exists idx_payments_created_at on public.payments (created_at desc);

create table if not exists public.video_access (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  payment_id uuid not null unique references public.payments (id) on delete cascade,
  video_id uuid references public.demo_videos (id) on delete set null,
  access_status text not null default 'active'
    check (access_status in ('active', 'revoked')),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists idx_video_access_customer_id on public.video_access (customer_id);
create index if not exists idx_video_access_status on public.video_access (access_status);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  payment_id uuid references public.payments (id) on delete set null,
  preferred_date text,
  preferred_slot text,
  booking_status text not null default 'pending'
    check (booking_status in ('pending', 'confirmed', 'completed', 'cancelled')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_customer_id on public.bookings (customer_id);
create index if not exists idx_bookings_status on public.bookings (booking_status);
create index if not exists idx_bookings_created_at on public.bookings (created_at desc);

create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'admin'
    check (role in ('super_admin', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.studio_settings (
  id integer primary key default 1 check (id = 1),
  business_email text not null default '',
  demo_price_inr integer not null default 29 check (demo_price_inr > 0),
  updated_at timestamptz not null default now()
);

insert into public.studio_settings (id, business_email, demo_price_inr)
values (1, '', 29)
on conflict (id) do nothing;

-- Idempotency table for Razorpay webhook deduplication
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

-- Short-lived email OTP codes for returning customer access recovery
create table if not exists public.access_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_access_otps_email on public.access_otps (lower(email));

-- ----------------------------------------------------------------------------
-- 2. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------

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

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_studio_settings_updated_at on public.studio_settings;
create trigger trg_studio_settings_updated_at
  before update on public.studio_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. ADMIN AUTHORIZATION HELPER
-- ----------------------------------------------------------------------------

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

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

alter table public.customers enable row level security;
alter table public.demo_videos enable row level security;
alter table public.payments enable row level security;
alter table public.video_access enable row level security;
alter table public.bookings enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.studio_settings enable row level security;
alter table public.webhook_events enable row level security;
alter table public.access_otps enable row level security;

-- Admin-only policies for all operational tables (service role bypasses RLS)
drop policy if exists "admins_all_customers" on public.customers;
create policy "admins_all_customers" on public.customers
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_all_payments" on public.payments;
create policy "admins_all_payments" on public.payments
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_all_video_access" on public.video_access;
create policy "admins_all_video_access" on public.video_access
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_all_demo_videos" on public.demo_videos;
create policy "admins_all_demo_videos" on public.demo_videos
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_all_bookings" on public.bookings;
create policy "admins_all_bookings" on public.bookings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_read_own_profile" on public.admin_profiles;
create policy "admins_read_own_profile" on public.admin_profiles
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "admins_all_studio_settings" on public.studio_settings;
create policy "admins_all_studio_settings" on public.studio_settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins_read_webhook_events" on public.webhook_events;
create policy "admins_read_webhook_events" on public.webhook_events
  for select to authenticated
  using (public.is_admin());

-- access_otps: no direct client policies (backend service role only)

-- ----------------------------------------------------------------------------
-- 4b. LEAST-PRIVILEGE TABLE GRANTS (Required alongside RLS in PostgreSQL)
-- ----------------------------------------------------------------------------

grant usage on schema public to authenticated;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Revoke public/anon direct table access across all tables
revoke all on table public.admin_profiles from public, anon, authenticated;
revoke all on table public.customers from public, anon, authenticated;
revoke all on table public.payments from public, anon, authenticated;
revoke all on table public.video_access from public, anon, authenticated;
revoke all on table public.demo_videos from public, anon, authenticated;
revoke all on table public.bookings from public, anon, authenticated;
revoke all on table public.studio_settings from public, anon, authenticated;
revoke all on table public.webhook_events from public, anon, authenticated;
revoke all on table public.access_otps from public, anon, authenticated;

-- admin_profiles: SELECT only for authenticated (RLS restricts to own row / admin)
grant select on table public.admin_profiles to authenticated;

-- Admin operational tables: granted to authenticated, strictly gated by is_admin() RLS
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.payments to authenticated;
grant select, insert, update, delete on table public.video_access to authenticated;
grant select, insert, update, delete on table public.demo_videos to authenticated;
grant select, insert, update, delete on table public.bookings to authenticated;
grant select, insert, update, delete on table public.studio_settings to authenticated;
grant select on table public.webhook_events to authenticated;
-- Explicit backend service_role grants across all tables (never exposed to browser)
grant all on table public.admin_profiles to service_role;
grant all on table public.customers to service_role;
grant all on table public.payments to service_role;
grant all on table public.video_access to service_role;
grant all on table public.demo_videos to service_role;
grant all on table public.bookings to service_role;
grant all on table public.studio_settings to service_role;
grant all on table public.webhook_events to service_role;
grant all on table public.access_otps to service_role;
-- Note: access_otps has NO client grants (backend service_role only)

-- ----------------------------------------------------------------------------
-- 5. PRIVATE STORAGE BUCKET: zumba-demo-videos
-- ----------------------------------------------------------------------------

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

-- Storage RLS: Only authenticated admins can upload/update/delete/read directly.
-- Paying customers receive short-lived signed URLs generated strictly by backend.
drop policy if exists "admins_manage_zumba_videos" on storage.objects;
create policy "admins_manage_zumba_videos" on storage.objects
  for all to authenticated
  using (bucket_id = 'zumba-demo-videos' and public.is_admin())
  with check (bucket_id = 'zumba-demo-videos' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. FIRST ADMIN ACCOUNT SETUP (RUN MANUALLY AFTER CREATING AUTH USER)
-- ----------------------------------------------------------------------------
-- Step 1: Go to Supabase Dashboard > Authentication > Users > Add User
--         Create an admin user with email & strong password (auto-confirm ON).
-- Step 2: Copy that user's UUID and run:
--
--   insert into public.admin_profiles (user_id, full_name, role)
--   values ('<PASTE_AUTH_USER_UUID>', 'Vaishnavi Pradeep', 'super_admin');
--
-- No public admin signup exists anywhere in this app.

