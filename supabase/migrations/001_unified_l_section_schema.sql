-- ============================================================================
-- Auto L-Section Studio — Unified Canal & Drain Engineering Suite
-- Supabase PostgreSQL Migration: Tables, RLS, Storage & Atomic Save RPC
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Unified Projects Table
-- ----------------------------------------------------------------------------
create table if not exists public.l_section_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  category text not null default 'new-canal' check (
    category in ('new-canal', 'revised-canal', 'new-drain', 'revised-drain', 'interval-calc')
  ),
  channel_type text,
  begin_rd numeric not null default 0,
  finish_rd numeric not null default 0,
  default_interval numeric not null default 250,
  manning_n numeric(6, 4) not null default 0.030,
  source_type text check (
    source_type in ('manual', 'ocr_pdf', 'ocr_image', 'excel_import', 'interval_calc')
  ),
  source_file_path text,
  drawing_rows jsonb not null default '[]'::jsonb,
  stamp_config jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_l_section_projects_rd_range check (finish_rd >= begin_rd),
  constraint chk_l_section_projects_interval check (default_interval > 0)
);

-- ----------------------------------------------------------------------------
-- 2. Design Reaches Table (for Interval Calculation & AI OCR Workbench)
-- ----------------------------------------------------------------------------
create table if not exists public.l_section_reaches (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.l_section_projects (id) on delete cascade not null,
  reach_no integer not null,
  from_rd numeric not null,
  to_rd numeric not null,
  q_cusecs numeric(10, 2),
  bed_level numeric(10, 3),
  slope_per_1000ft numeric(10, 6),
  bed_width numeric(10, 2),
  fsd numeric(10, 2),
  free_board numeric(10, 2),
  bank_width text,
  side_slope text,
  confidence_score numeric(4, 3),
  sort_order integer not null,
  constraint chk_l_section_reaches_rd_order check (to_rd > from_rd),
  constraint chk_l_section_reaches_confidence check (
    confidence_score is null or (confidence_score >= 0 and confidence_score <= 1)
  )
);

-- ----------------------------------------------------------------------------
-- 3. Calculated Interval Snapshots
-- ----------------------------------------------------------------------------
create table if not exists public.l_section_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.l_section_projects (id) on delete cascade not null,
  interval_rd numeric not null,
  generated_rows jsonb not null,
  created_at timestamptz not null default now(),
  constraint chk_l_section_snapshots_interval check (interval_rd > 0)
);

-- ----------------------------------------------------------------------------
-- 4. User Engineering Settings & Stamp/Logo Presets
-- ----------------------------------------------------------------------------
create table if not exists public.user_engineering_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  manning_n_canal numeric(6, 4) not null default 0.020,
  manning_n_drain numeric(6, 4) not null default 0.030,
  cad_theme text not null default 'light' check (cad_theme in ('light', 'dark')),
  ui_theme text not null default 'dark' check (ui_theme in ('light', 'dark')),
  stamp_fields jsonb,
  stamp_layout jsonb,
  field_styles jsonb,
  logo_left_base64 text,
  logo_right_base64 text,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_l_section_projects_user_updated
  on public.l_section_projects (user_id, updated_at desc);

create index if not exists idx_l_section_projects_category
  on public.l_section_projects (user_id, category);

create index if not exists idx_l_section_reaches_project_sort
  on public.l_section_reaches (project_id, sort_order asc);

create index if not exists idx_l_section_snapshots_project_created
  on public.l_section_snapshots (project_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. Updated-at Triggers
-- ----------------------------------------------------------------------------
create or replace function public.set_l_section_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_l_section_projects_updated_at on public.l_section_projects;
create trigger trg_l_section_projects_updated_at
  before update on public.l_section_projects
  for each row
  execute function public.set_l_section_updated_at();

drop trigger if exists trg_user_engineering_settings_updated_at on public.user_engineering_settings;
create trigger trg_user_engineering_settings_updated_at
  before update on public.user_engineering_settings
  for each row
  execute function public.set_l_section_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.l_section_projects enable row level security;
alter table public.l_section_reaches enable row level security;
alter table public.l_section_snapshots enable row level security;
alter table public.user_engineering_settings enable row level security;

-- Projects RLS
drop policy if exists "Users can view their own L-section projects" on public.l_section_projects;
create policy "Users can view their own L-section projects"
  on public.l_section_projects for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own L-section projects" on public.l_section_projects;
create policy "Users can create their own L-section projects"
  on public.l_section_projects for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own L-section projects" on public.l_section_projects;
create policy "Users can update their own L-section projects"
  on public.l_section_projects for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own L-section projects" on public.l_section_projects;
create policy "Users can delete their own L-section projects"
  on public.l_section_projects for delete to authenticated
  using (auth.uid() = user_id);

-- Reaches RLS
drop policy if exists "Users can view reaches of their own projects" on public.l_section_reaches;
create policy "Users can view reaches of their own projects"
  on public.l_section_reaches for select to authenticated
  using (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_reaches.project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert reaches into their own projects" on public.l_section_reaches;
create policy "Users can insert reaches into their own projects"
  on public.l_section_reaches for insert to authenticated
  with check (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_reaches.project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update reaches of their own projects" on public.l_section_reaches;
create policy "Users can update reaches of their own projects"
  on public.l_section_reaches for update to authenticated
  using (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_reaches.project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete reaches of their own projects" on public.l_section_reaches;
create policy "Users can delete reaches of their own projects"
  on public.l_section_reaches for delete to authenticated
  using (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_reaches.project_id and p.user_id = auth.uid()
    )
  );

-- Snapshots RLS
drop policy if exists "Users can view snapshots of their own projects" on public.l_section_snapshots;
create policy "Users can view snapshots of their own projects"
  on public.l_section_snapshots for select to authenticated
  using (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_snapshots.project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert snapshots into their own projects" on public.l_section_snapshots;
create policy "Users can insert snapshots into their own projects"
  on public.l_section_snapshots for insert to authenticated
  with check (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_snapshots.project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete snapshots of their own projects" on public.l_section_snapshots;
create policy "Users can delete snapshots of their own projects"
  on public.l_section_snapshots for delete to authenticated
  using (
    exists (
      select 1 from public.l_section_projects p
      where p.id = l_section_snapshots.project_id and p.user_id = auth.uid()
    )
  );

-- Settings RLS
drop policy if exists "Users can manage their own settings" on public.user_engineering_settings;
create policy "Users can manage their own settings"
  on public.user_engineering_settings for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 8. Storage Bucket & Policies (Private bucket: l-section-uploads)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'l-section-uploads',
  'l-section-uploads',
  false,
  26214400,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload L-section files to their own folder" on storage.objects;
create policy "Users can upload L-section files to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'l-section-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read their own L-section uploaded files" on storage.objects;
create policy "Users can read their own L-section uploaded files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'l-section-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own L-section uploaded files" on storage.objects;
create policy "Users can delete their own L-section uploaded files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'l-section-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 9. Atomic Save RPC (Supports both Reaches + CAD Drawing Rows & Stamps)
-- ----------------------------------------------------------------------------
create or replace function public.save_unified_l_section_project(
  p_project_id uuid,
  p_title text,
  p_category text,
  p_channel_type text,
  p_begin_rd numeric,
  p_finish_rd numeric,
  p_default_interval numeric,
  p_manning_n numeric,
  p_source_type text,
  p_source_file_path text,
  p_drawing_rows jsonb default '[]'::jsonb,
  p_stamp_config jsonb default null,
  p_reaches jsonb default '[]'::jsonb,
  p_snapshot_rows jsonb default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_project_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required to save L-Section project';
  end if;

  if p_project_id is not null then
    update public.l_section_projects
    set
      title = p_title,
      category = coalesce(p_category, category),
      channel_type = p_channel_type,
      begin_rd = p_begin_rd,
      finish_rd = p_finish_rd,
      default_interval = greatest(coalesce(p_default_interval, 250), 1),
      manning_n = coalesce(p_manning_n, manning_n),
      source_type = coalesce(p_source_type, source_type),
      source_file_path = coalesce(p_source_file_path, source_file_path),
      drawing_rows = coalesce(p_drawing_rows, '[]'::jsonb),
      stamp_config = coalesce(p_stamp_config, stamp_config)
    where id = p_project_id
      and user_id = v_user_id
    returning id into v_project_id;

    if v_project_id is null then
      raise exception 'Project not found or permission denied';
    end if;

    delete from public.l_section_reaches where project_id = v_project_id;
  else
    insert into public.l_section_projects (
      user_id,
      title,
      category,
      channel_type,
      begin_rd,
      finish_rd,
      default_interval,
      manning_n,
      source_type,
      source_file_path,
      drawing_rows,
      stamp_config
    )
    values (
      v_user_id,
      p_title,
      coalesce(p_category, 'new-canal'),
      p_channel_type,
      p_begin_rd,
      p_finish_rd,
      greatest(coalesce(p_default_interval, 250), 1),
      coalesce(p_manning_n, 0.030),
      coalesce(p_source_type, 'manual'),
      p_source_file_path,
      coalesce(p_drawing_rows, '[]'::jsonb),
      p_stamp_config
    )
    returning id into v_project_id;
  end if;

  if p_reaches is not null and jsonb_typeof(p_reaches) = 'array' and jsonb_array_length(p_reaches) > 0 then
    insert into public.l_section_reaches (
      project_id,
      reach_no,
      from_rd,
      to_rd,
      q_cusecs,
      bed_level,
      slope_per_1000ft,
      bed_width,
      fsd,
      free_board,
      bank_width,
      side_slope,
      confidence_score,
      sort_order
    )
    select
      v_project_id,
      (r->>'reach_no')::integer,
      (r->>'from_rd')::numeric,
      (r->>'to_rd')::numeric,
      nullif(r->>'q_cusecs', '')::numeric(10, 2),
      nullif(r->>'bed_level', '')::numeric(10, 3),
      nullif(r->>'slope_per_1000ft', '')::numeric(10, 6),
      nullif(r->>'bed_width', '')::numeric(10, 2),
      nullif(r->>'fsd', '')::numeric(10, 2),
      nullif(r->>'free_board', '')::numeric(10, 2),
      r->>'bank_width',
      r->>'side_slope',
      nullif(r->>'confidence_score', '')::numeric(4, 3),
      coalesce((r->>'sort_order')::integer, ord::integer)
    from jsonb_array_elements(p_reaches) with ordinality as t(r, ord);
  end if;

  if p_snapshot_rows is not null and jsonb_typeof(p_snapshot_rows) = 'array' then
    insert into public.l_section_snapshots (
      project_id,
      interval_rd,
      generated_rows
    )
    values (
      v_project_id,
      greatest(coalesce(p_default_interval, 250), 1),
      p_snapshot_rows
    );
  end if;

  return v_project_id;
end;
$$;
