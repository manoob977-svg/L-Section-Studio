-- ============================================================================
-- Auto L-Section Studio — SaaS Subscriptions, Plans & Manual Payment Approval
-- Run this in Supabase SQL Editor after 001_unified_l_section_schema.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Admin Emails Registry (Server & RLS Protected)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function checking if current authenticated JWT belongs to an admin
create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
  on public.admin_users for select to authenticated
  using (public.is_app_admin());

-- ----------------------------------------------------------------------------
-- 2. Payment Receiver Configuration (Raast ID & JazzCash)
-- ----------------------------------------------------------------------------
create table if not exists public.payment_config (
  id integer primary key default 1 check (id = 1),
  raast_id text not null default 'PK00RAAST00000000000000',
  raast_title text not null default 'Auto L-Section Studio',
  jazzcash_number text not null default '0300-0000000',
  jazzcash_title text not null default 'Auto L-Section Studio',
  instructions text not null default 'Send exact PKR package fee via Raast ID or JazzCash, then submit your Transaction ID (TID) and receipt screenshot for Admin approval.',
  updated_at timestamptz not null default now()
);

insert into public.payment_config (id)
values (1)
on conflict (id) do nothing;

alter table public.payment_config enable row level security;

drop policy if exists "Authenticated users can read payment config" on public.payment_config;
create policy "Authenticated users can read payment config"
  on public.payment_config for select to authenticated
  using (true);

drop policy if exists "Only admins can update payment config" on public.payment_config;
create policy "Only admins can update payment config"
  on public.payment_config for all to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- ----------------------------------------------------------------------------
-- 3. User Subscriptions (1 Day / 3 Days / 5 Days Timed Access)
-- ----------------------------------------------------------------------------
create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  user_email text not null,
  plan_id text not null check (plan_id in ('1_day', '3_day', '5_day', 'admin')),
  plan_name text not null,
  duration_days integer not null check (duration_days > 0),
  amount_pkr integer not null default 0,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  approved_by text,
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_subscriptions_expires
  on public.user_subscriptions (expires_at desc);

alter table public.user_subscriptions enable row level security;

drop policy if exists "Users can view their own subscription" on public.user_subscriptions;
create policy "Users can view their own subscription"
  on public.user_subscriptions for select to authenticated
  using (auth.uid() = user_id or public.is_app_admin());

drop policy if exists "Only admins can modify subscriptions" on public.user_subscriptions;
create policy "Only admins can modify subscriptions"
  on public.user_subscriptions for all to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- ----------------------------------------------------------------------------
-- 4. Payment Requests (Raast / JazzCash Verification Queue)
-- ----------------------------------------------------------------------------
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  user_email text not null,
  user_name text,
  plan_id text not null check (plan_id in ('1_day', '3_day', '5_day')),
  duration_days integer not null check (duration_days in (1, 3, 5)),
  amount_pkr integer not null check (amount_pkr in (5000, 12000, 20000)),
  payment_method text not null check (payment_method in ('raast', 'jazzcash')),
  sender_account text not null,
  transaction_id text not null,
  receipt_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_user_created
  on public.payment_requests (user_id, created_at desc);

create index if not exists idx_payment_requests_status_created
  on public.payment_requests (status, created_at desc);

alter table public.payment_requests enable row level security;

drop policy if exists "Users can view own payment requests or admin views all" on public.payment_requests;
create policy "Users can view own payment requests or admin views all"
  on public.payment_requests for select to authenticated
  using (auth.uid() = user_id or public.is_app_admin());

drop policy if exists "Users can submit pending payment requests" on public.payment_requests;
create policy "Users can submit pending payment requests"
  on public.payment_requests for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Only admins can update payment requests" on public.payment_requests;
create policy "Only admins can update payment requests"
  on public.payment_requests for update to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- Allow admins to read uploaded payment receipts in l-section-uploads
drop policy if exists "Admins can read all uploaded receipts" on storage.objects;
create policy "Admins can read all uploaded receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'l-section-uploads'
    and public.is_app_admin()
  );

-- ----------------------------------------------------------------------------
-- 5. Atomic Approve / Reject RPC (Security Invoker + Admin Check)
-- ----------------------------------------------------------------------------
create or replace function public.review_payment_request(
  p_request_id uuid,
  p_action text,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security invoker
as $$
declare
  v_req public.payment_requests%rowtype;
  v_admin_email text := coalesce(auth.jwt() ->> 'email', 'admin');
  v_existing_exp timestamptz;
  v_base_time timestamptz;
  v_new_exp timestamptz;
begin
  if not public.is_app_admin() then
    raise exception 'Forbidden: Admin access required';
  end if;

  if p_action not in ('approve', 'reject') then
    raise exception 'Invalid action';
  end if;

  select * into v_req
  from public.payment_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Payment request not found';
  end if;

  if p_action = 'reject' then
    update public.payment_requests
    set
      status = 'rejected',
      admin_note = p_admin_note,
      reviewed_by = v_admin_email,
      reviewed_at = now()
    where id = p_request_id;

    return jsonb_build_object('status', 'rejected', 'requestId', p_request_id);
  end if;

  -- Approve and grant/extend subscription duration
  select expires_at into v_existing_exp
  from public.user_subscriptions
  where user_id = v_req.user_id;

  if v_existing_exp is not null and v_existing_exp > now() then
    v_base_time := v_existing_exp;
  else
    v_base_time := now();
  end if;

  v_new_exp := v_base_time + make_interval(days => v_req.duration_days);

  insert into public.user_subscriptions (
    user_id,
    user_email,
    plan_id,
    plan_name,
    duration_days,
    amount_pkr,
    starts_at,
    expires_at,
    approved_by,
    updated_at
  )
  values (
    v_req.user_id,
    v_req.user_email,
    v_req.plan_id,
    v_req.duration_days || ' Day(s) Access',
    v_req.duration_days,
    v_req.amount_pkr,
    now(),
    v_new_exp,
    v_admin_email,
    now()
  )
  on conflict (user_id) do update
  set
    user_email = excluded.user_email,
    plan_id = excluded.plan_id,
    plan_name = excluded.plan_name,
    duration_days = excluded.duration_days,
    amount_pkr = excluded.amount_pkr,
    starts_at = case
      when user_subscriptions.expires_at > now() then user_subscriptions.starts_at
      else now()
    end,
    expires_at = v_new_exp,
    approved_by = excluded.approved_by,
    updated_at = now();

  update public.payment_requests
  set
    status = 'approved',
    admin_note = p_admin_note,
    reviewed_by = v_admin_email,
    reviewed_at = now()
  where id = p_request_id;

  return jsonb_build_object(
    'status', 'approved',
    'requestId', p_request_id,
    'expiresAt', v_new_exp
  );
end;
$$;
