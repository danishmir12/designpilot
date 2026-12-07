-- DesignPilot schema. Paste the whole file into Supabase → SQL Editor → Run.
-- Covers all MVP stages (projects, uploads, checklists, AI reviews, feedback, comparisons).

create extension if not exists "pgcrypto";

-- ───────── Projects ─────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  description text,
  client_name text,
  designers text[] not null default '{}',
  guidelines text,          -- project-specific design guidelines
  design_system_refs text,  -- links / notes to design system
  ux_principles text,
  review_criteria text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── Iterations (one upload batch = one iteration) ─────────
create table public.iterations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  number int not null,
  label text,
  notes text,
  source text not null default 'upload', -- 'upload' | 'figma' (future)
  status text not null default 'uploaded'
    check (status in ('uploaded','reviewing','reviewed','compared')),
  created_at timestamptz not null default now(),
  unique (project_id, number)
);

-- ───────── Screens (individual images inside an iteration) ─────────
create table public.screens (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  iteration_id uuid not null references public.iterations(id) on delete cascade,
  name text not null,              -- screen name, used to match across iterations
  storage_path text not null,
  mime_type text not null,
  width int,
  height int,
  position int not null default 0,
  source_file text,                -- original filename (e.g. PDF name)
  source_page int,                 -- page number when from PDF
  created_at timestamptz not null default now()
);

-- ───────── Review checklists ─────────
create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  description text,
  is_default boolean not null default false, -- applied to every project automatically
  created_at timestamptz not null default now()
);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  checklist_id uuid not null references public.checklists(id) on delete cascade,
  question text not null,
  category text not null default 'General',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.project_checklists (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  checklist_id uuid not null references public.checklists(id) on delete cascade,
  primary key (project_id, checklist_id)
);

-- ───────── AI reviews & observations ─────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  iteration_id uuid not null references public.iterations(id) on delete cascade,
  kind text not null default 'audit' check (kind in ('audit','comparison')),
  status text not null default 'pending'
    check (status in ('pending','running','completed','failed')),
  model text,
  error text,
  summary text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.observations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  review_id uuid not null references public.reviews(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  screen_id uuid references public.screens(id) on delete set null,
  title text not null,
  category text not null,
  severity text not null check (severity in ('Critical','High','Medium','Low')),
  description text not null,
  why_it_matters text,
  suggestion text,
  location text,
  confidence text check (confidence in ('high','medium','low')),
  is_regression boolean not null default false, -- new issue caused by a fix
  origin text not null default 'ai' check (origin in ('ai','manual')),
  decision text not null default 'pending'
    check (decision in ('pending','approved','rejected','informational')),
  feedback_id uuid,
  created_at timestamptz not null default now()
);

-- ───────── Feedback (approved items only) ─────────
create sequence public.feedback_seq;

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('FB-' || lpad(nextval('public.feedback_seq')::text, 4, '0')),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  screen_id uuid references public.screens(id) on delete set null,
  screen_name text,
  title text not null,
  description text not null,
  category text not null,
  severity text not null check (severity in ('Critical','High','Medium','Low')),
  suggestion text,
  original_iteration_id uuid references public.iterations(id) on delete set null,
  status text not null default 'Open'
    check (status in ('Open','In Progress','Resolved','Partially Resolved','Not Addressed','Won''t Fix')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.observations
  add constraint observations_feedback_fk
  foreign key (feedback_id) references public.feedback(id) on delete set null;

-- ───────── Iteration comparison ─────────
create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  previous_iteration_id uuid not null references public.iterations(id) on delete cascade,
  current_iteration_id uuid not null references public.iterations(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending','running','completed','failed')),
  summary text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.comparison_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  comparison_id uuid not null references public.comparisons(id) on delete cascade,
  feedback_id uuid not null references public.feedback(id) on delete cascade,
  previous_screen_id uuid references public.screens(id) on delete set null,
  current_screen_id uuid references public.screens(id) on delete set null,
  ai_status text not null
    check (ai_status in ('Resolved','Partially Resolved','Not Resolved','Unable to Verify')),
  ai_explanation text,
  evidence text,
  confidence text check (confidence in ('high','medium','low')),
  override_status text
    check (override_status in ('Resolved','Partially Resolved','Not Resolved','Unable to Verify')),
  override_note text,
  created_at timestamptz not null default now()
);

-- ───────── Activity log (dashboard feed) ─────────
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  kind text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- ───────── Indexes ─────────
create index on public.iterations (project_id, number desc);
create index on public.screens (iteration_id, position);
create index on public.observations (review_id);
create index on public.feedback (project_id, status);
create index on public.comparison_items (comparison_id);
create index on public.activity (owner_id, created_at desc);

-- ───────── updated_at trigger ─────────
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();
create trigger feedback_touch before update on public.feedback
  for each row execute function public.touch_updated_at();

-- ───────── Row level security: every row belongs to its owner ─────────
do $$
declare t text;
begin
  foreach t in array array[
    'projects','iterations','screens','checklists','checklist_items','project_checklists',
    'reviews','observations','feedback','comparisons','comparison_items','activity'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "owner_all" on public.%I for all using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
  end loop;
end $$;

-- ───────── Storage: private bucket, files under <user_id>/... ─────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('designs', 'designs', false, 52428800)
on conflict (id) do nothing;

create policy "designs_owner_read" on storage.objects for select
  using (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "designs_owner_insert" on storage.objects for insert
  with check (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "designs_owner_delete" on storage.objects for delete
  using (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────── Starter checklists, created for each new user ─────────
create or replace function public.seed_checklists() returns trigger
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  insert into checklists (owner_id, name, description, is_default)
    values (new.id, 'Typography', 'Type scale, weights and hierarchy', true) returning id into c;
  insert into checklist_items (owner_id, checklist_id, question, category, position) values
    (new.id, c, 'Are heading sizes consistent?', 'Typography', 0),
    (new.id, c, 'Is body text readable?', 'Typography', 1),
    (new.id, c, 'Are font weights used consistently?', 'Typography', 2),
    (new.id, c, 'Is the typography hierarchy clear?', 'Typography', 3);

  insert into checklists (owner_id, name, description, is_default)
    values (new.id, 'Spacing', 'Margins, padding and alignment', true) returning id into c;
  insert into checklist_items (owner_id, checklist_id, question, category, position) values
    (new.id, c, 'Are margins and paddings consistent?', 'Spacing', 0),
    (new.id, c, 'Are elements properly aligned?', 'Spacing', 1),
    (new.id, c, 'Is spacing consistent between similar components?', 'Spacing', 2);

  insert into checklists (owner_id, name, description, is_default)
    values (new.id, 'UX', 'Core usability checks', true) returning id into c;
  insert into checklist_items (owner_id, checklist_id, question, category, position) values
    (new.id, c, 'Is the primary CTA immediately identifiable?', 'UX', 0),
    (new.id, c, 'Is the navigation understandable?', 'UX', 1),
    (new.id, c, 'Is the user given sufficient feedback after an action?', 'UX', 2),
    (new.id, c, 'Are important actions discoverable?', 'UX', 3);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.seed_checklists();
