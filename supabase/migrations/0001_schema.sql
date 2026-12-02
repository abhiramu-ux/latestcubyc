-- CUBYC Sponsorship Portal: schema
create extension if not exists pgcrypto;

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  starts_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role text not null check (role in ('admin','member','faculty')),
  role_group text,
  active boolean not null default true,
  digest_opt_in boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  current_season_id uuid references public.seasons(id),
  goal bigint not null default 10000000,
  weekly_target bigint not null default 1000000,
  weekly_min_cash bigint not null default 700000,
  min_cash_share numeric not null default 0.70,
  campaign_start date not null default '2026-11-16',
  campaign_weeks int not null default 10,
  fest_start date not null default '2027-02-04',
  fest_end date not null default '2027-02-05',
  pipeline_min numeric not null default 3,
  pipeline_max numeric not null default 4,
  proposal_gap_days int not null default 3,
  retry_days int not null default 1,
  stale_warn_days int not null default 7,
  stale_release_days int not null default 3,
  digest_hour int not null default 8,
  digest_enabled boolean not null default true,
  brochure_link text,
  updated_at timestamptz not null default now()
);

create table public.stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null,
  kind text not null check (kind in ('open','closed','dead')),
  created_at timestamptz not null default now()
);

create table public.deal_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, position int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.decline_reasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, position int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, position int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  exclusive boolean not null default false,
  do_not_pitch boolean not null default false,
  position int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.tiers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  deal_type text not null default 'Sponsorship',
  brochure_price bigint,
  slots int,
  default_deliverables text[] not null default '{}',
  position int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.do_not_pitch_keywords (
  id uuid primary key default gen_random_uuid(),
  keyword text not null unique,
  created_at timestamptz not null default now()
);
create table public.outcomes (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  target_stage text,
  reminder text not null check (reminder in ('none','next_day','proposal_gap','pick_date','optional_date')),
  needs_amount boolean not null default false,
  needs_reason boolean not null default false,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  file_name text not null,
  counts jsonb not null default '{}',
  undone_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  name text not null,
  name_norm text not null,
  category text,
  deal_type text not null default 'Sponsorship',
  tier text,
  stage text not null default 'Not contacted',
  lead_id uuid references public.profiles(id),
  source text,
  quoted_cash bigint not null default 0,
  quoted_inkind bigint not null default 0,
  agreed_cash bigint not null default 0,
  agreed_inkind bigint not null default 0,
  signed_on date,
  invoice_on date,
  cash_received bigint not null default 0,
  tds bigint not null default 0,
  paid_on date,
  decline_reason text,
  retry_next_year boolean not null default false,
  approval text not null default 'none' check (approval in ('none','needed','approved')),
  research jsonb not null default '{}',
  notes text,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (season_id, name_norm)
);
create index companies_stage_idx on public.companies(season_id, stage);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  title text,
  level text,
  linkedin text, linkedin_norm text,
  email text, email_norm text,
  phone text, phone_norm text,
  claimed_by uuid references public.profiles(id),
  claimed_at timestamptz,
  next_follow_up date,
  last_activity_at timestamptz,
  stale_warned_at timestamptz,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index contacts_company_idx on public.contacts(company_id);
create index contacts_claim_idx on public.contacts(claimed_by, next_follow_up);
create index contacts_phone_idx on public.contacts(phone_norm);
create index contacts_email_idx on public.contacts(email_norm);
create index contacts_li_idx on public.contacts(linkedin_norm);

create table public.interactions (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  company_id uuid not null references public.companies(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  member_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('call','email','whatsapp','meeting','note')),
  outcome_key text,
  notes text,
  stage_after text,
  follow_up_on date,
  happened_on date not null,
  edited_at timestamptz,
  created_at timestamptz not null default now()
);
create index interactions_company_idx on public.interactions(company_id, created_at desc);
create index interactions_member_day_idx on public.interactions(member_id, happened_on);
create index interactions_contact_idx on public.interactions(contact_id, created_at desc);

create table public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  member_id uuid not null references public.profiles(id),
  day date not null,
  emails_sent int not null default 0,
  followups_sent int not null default 0,
  replies int not null default 0,
  meetings int not null default 0,
  discuss_cash bigint not null default 0,
  discuss_inkind bigint not null default 0,
  highlights text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, day)
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  member_id uuid not null references public.profiles(id),
  day date not null,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (member_id, day)
);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item text not null,
  due_on date,
  done boolean not null default false,
  done_by uuid references public.profiles(id),
  done_at timestamptz,
  photo_path text,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.lead_suggestions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id),
  company_name text not null,
  person text, phone text, email text, linkedin text, note text,
  status text not null default 'open' check (status in ('open','accepted','dismissed')),
  created_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('email','script','digest')),
  subject text,
  body text not null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  field text not null,
  old_value text,
  new_value text,
  actor_id uuid,
  at timestamptz not null default now()
);
create index audit_row_idx on public.audit_log(row_id, at desc);

create table public.feed_tokens (
  id uuid primary key default gen_random_uuid(),
  dataset text not null,
  token text not null unique default encode(gen_random_bytes(18), 'hex'),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- realtime for live timelines and the dashboard feed
alter publication supabase_realtime add table public.interactions;
alter publication supabase_realtime add table public.contacts;
alter publication supabase_realtime add table public.companies;
