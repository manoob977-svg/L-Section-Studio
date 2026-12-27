-- ============================================================================
-- Auto L-Section Studio — Grant Table & Function Privileges to Supabase Roles
-- Run this in Supabase SQL Editor if you see "permission denied for table ..."
-- Row Level Security (RLS) policies remain enforced for `authenticated`.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Service role full access on all app tables, sequences & functions
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Authenticated role table access (protected by per-user & admin RLS policies)
grant select, insert, update, delete on table
  public.l_section_projects,
  public.l_section_reaches,
  public.l_section_snapshots,
  public.user_engineering_settings,
  public.payment_requests,
  public.payment_config,
  public.user_subscriptions
to authenticated;

grant select on table public.admin_users to authenticated;

grant execute on function public.is_app_admin() to authenticated, service_role;
grant execute on function public.review_payment_request(uuid, text, text) to authenticated, service_role;
grant execute on function public.save_unified_l_section_project(
  uuid, text, text, text, numeric, numeric, numeric, numeric, text, text, jsonb, jsonb, jsonb, jsonb
) to authenticated, service_role;
