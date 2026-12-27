-- ============================================================================
-- Auto L-Section Studio — Sign-In Audit (IP/Area), Customer Loyalty & Backups
-- Run this in Supabase SQL Editor after 003_grant_permissions.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Customer Profiles & Loyalty / Permanent Discount Registry
-- ----------------------------------------------------------------------------
create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  user_email text not null,
  user_name text,
  auth_provider text not null default 'google',
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_ip text,
  last_area text,
  sign_in_count integer not null default 1,
  is_permanent boolean not null default false,
  discount_percent integer not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  admin_note text,
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_profiles_last_seen
  on public.customer_profiles (last_seen_at desc);

create index if not exists idx_customer_profiles_email
  on public.customer_profiles (lower(user_email));

alter table public.customer_profiles enable row level security;

drop policy if exists "Users can view own profile or admin views all" on public.customer_profiles;
create policy "Users can view own profile or admin views all"
  on public.customer_profiles for select to authenticated
  using (auth.uid() = user_id or public.is_app_admin());

drop policy if exists "Only admins can modify customer profiles" on public.customer_profiles;
create policy "Only admins can modify customer profiles"
  on public.customer_profiles for all to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- ----------------------------------------------------------------------------
-- 2. Sign-In Audit Logs (Every Gmail Sign-In, Timestamp, IP, Area & Device)
-- ----------------------------------------------------------------------------
create table if not exists public.user_sign_in_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  user_email text not null,
  user_name text,
  auth_provider text not null default 'google',
  ip_address text,
  area_location text,
  user_agent text,
  signed_in_at timestamptz not null default now()
);

create index if not exists idx_user_sign_in_logs_time
  on public.user_sign_in_logs (signed_in_at desc);

create index if not exists idx_user_sign_in_logs_user
  on public.user_sign_in_logs (user_id, signed_in_at desc);

alter table public.user_sign_in_logs enable row level security;

drop policy if exists "Only admins can read sign-in logs" on public.user_sign_in_logs;
create policy "Only admins can read sign-in logs"
  on public.user_sign_in_logs for select to authenticated
  using (public.is_app_admin());

-- ----------------------------------------------------------------------------
-- 3. Extend payment_requests with IP & Area + Support Custom/Discounted Fees
-- ----------------------------------------------------------------------------
alter table public.payment_requests
  add column if not exists ip_address text,
  add column if not exists area_location text,
  add column if not exists discount_percent integer not null default 0;

-- Relax strict fixed-price check so Permanent/Loyal customer discounts work cleanly
alter table public.payment_requests
  drop constraint if exists payment_requests_amount_pkr_check;

alter table public.payment_requests
  add constraint payment_requests_amount_pkr_check check (amount_pkr >= 0);

-- Allow custom/loyal plan_id in user_subscriptions for flexible reyat grants
alter table public.user_subscriptions
  drop constraint if exists user_subscriptions_plan_id_check;

alter table public.user_subscriptions
  add constraint user_subscriptions_plan_id_check
  check (plan_id in ('1_day', '3_day', '5_day', 'admin', 'custom', 'loyal'));

-- ----------------------------------------------------------------------------
-- 4. Backup Snapshots History Table
-- ----------------------------------------------------------------------------
create table if not exists public.backup_snapshots (
  id uuid primary key default gen_random_uuid(),
  created_by text not null,
  storage_path_xlsx text,
  storage_path_json text,
  emailed_to text,
  email_status text not null default 'downloaded',
  users_count integer not null default 0,
  signins_count integer not null default 0,
  payments_count integer not null default 0,
  total_revenue_pkr integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.backup_snapshots enable row level security;

drop policy if exists "Only admins can manage backup snapshots" on public.backup_snapshots;
create policy "Only admins can manage backup snapshots"
  on public.backup_snapshots for all to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- Allow .xlsx and .json backup uploads in l-section-uploads bucket
update storage.buckets
set allowed_mime_types = array[
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'application/json'
]
where id = 'l-section-uploads';

-- ----------------------------------------------------------------------------
-- 5. Grants for New Tables
-- ----------------------------------------------------------------------------
grant all privileges on table
  public.customer_profiles,
  public.user_sign_in_logs,
  public.backup_snapshots
to service_role;

grant select, insert, update, delete on table
  public.customer_profiles,
  public.user_sign_in_logs,
  public.backup_snapshots
to authenticated;
