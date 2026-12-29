-- ============================================================================
-- Auto L-Section Studio — Security Hardening, Audit Logs, Unique TID & Block
-- Run this in Supabase SQL Editor after 004_audit_loyalty_backup.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. User Block / Suspend Columns on customer_profiles
-- ----------------------------------------------------------------------------
alter table public.customer_profiles
  add column if not exists is_blocked boolean not null default false,
  add column if not exists blocked_reason text,
  add column if not exists blocked_at timestamptz,
  add column if not exists blocked_by text;

create index if not exists idx_customer_profiles_blocked
  on public.customer_profiles (is_blocked)
  where is_blocked = true;

-- ----------------------------------------------------------------------------
-- 2. Unique Transaction ID (TID) Enforcement on payment_requests
-- ----------------------------------------------------------------------------
create unique index if not exists idx_payment_requests_unique_tid
  on public.payment_requests (lower(trim(transaction_id)));

-- ----------------------------------------------------------------------------
-- 3. Immutable Admin Audit Log Table
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  target_user_email text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  ip_address text,
  area_location text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Only admins can read audit logs" on public.admin_audit_logs;
create policy "Only admins can read audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_app_admin());

drop policy if exists "Only admins can insert audit logs" on public.admin_audit_logs;
create policy "Only admins can insert audit logs"
  on public.admin_audit_logs for insert to authenticated
  with check (public.is_app_admin());

-- Immutability guard: block UPDATE / DELETE on admin_audit_logs
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'admin_audit_logs is immutable and cannot be modified or deleted';
end;
$$;

drop trigger if exists trg_admin_audit_logs_immutable on public.admin_audit_logs;
create trigger trg_admin_audit_logs_immutable
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

grant all privileges on table public.admin_audit_logs to service_role;
grant select, insert on table public.admin_audit_logs to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Private Storage Bucket Enforcement (Receipts + Backups)
-- ----------------------------------------------------------------------------
update storage.buckets
set
  public = false,
  file_size_limit = 5242880
where id = 'l-section-uploads';
