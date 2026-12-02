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
-- Row Level Security: roles are enforced here, not only in the UI.

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('admin','member'), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.holds_contact_at(p_company uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.contacts where company_id = p_company and claimed_by = auth.uid())
$$;

-- enable RLS everywhere
do $$
declare t text;
begin
  foreach t in array array['seasons','profiles','settings','stages','deal_types','decline_reasons','lead_sources',
    'categories','tiers','do_not_pitch_keywords','outcomes','import_batches','companies','contacts','interactions',
    'daily_reports','attendance','deliverables','comments','lead_suggestions','templates','audit_log','feed_tokens']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- everyone signed in and active can read the shared record
do $$
declare t text;
begin
  foreach t in array array['seasons','profiles','settings','stages','deal_types','decline_reasons','lead_sources',
    'categories','tiers','do_not_pitch_keywords','outcomes','companies','contacts','interactions',
    'daily_reports','attendance','deliverables','comments','lead_suggestions','templates']
  loop
    execute format('create policy read_all on public.%I for select to authenticated using (public.is_active())', t);
  end loop;
end $$;

-- admin-only configuration
do $$
declare t text;
begin
  foreach t in array array['seasons','settings','stages','deal_types','decline_reasons','lead_sources',
    'categories','tiers','do_not_pitch_keywords','outcomes','templates']
  loop
    execute format('create policy admin_write on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy admin_all on public.import_batches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.feed_tokens for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy audit_read on public.audit_log for select to authenticated
  using (public.my_role() in ('admin','faculty'));

-- profiles: only admins (through the service role) change roles; people may edit their own phone and digest choice
revoke update on public.profiles from authenticated;
grant update (phone, digest_opt_in) on public.profiles to authenticated;
create policy self_update on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_active()) with check (id = auth.uid());

-- companies
create policy staff_insert on public.companies for insert to authenticated
  with check (public.is_staff());
create policy staff_update on public.companies for update to authenticated
  using (public.is_admin() or (public.is_staff() and (
    public.holds_contact_at(id) or lead_id = auth.uid() or created_by = auth.uid())))
  with check (public.is_staff());
create policy admin_delete on public.companies for delete to authenticated using (public.is_admin());

-- contacts: claiming goes through claim_contact(); a member edits only contacts they hold
create policy staff_insert on public.contacts for insert to authenticated
  with check (public.is_staff() and (claimed_by is null or claimed_by = auth.uid() or public.is_admin()));
create policy holder_update on public.contacts for update to authenticated
  using (public.is_admin() or (public.is_staff() and claimed_by = auth.uid()))
  with check (public.is_admin() or claimed_by = auth.uid() or claimed_by is null);
create policy admin_delete on public.contacts for delete to authenticated using (public.is_admin());

-- interactions
create policy staff_insert on public.interactions for insert to authenticated
  with check (
    public.is_staff() and member_id = auth.uid() and (
      kind = 'note' or public.is_admin()
      or (contact_id is not null and exists (
            select 1 from public.contacts c where c.id = contact_id and c.claimed_by = auth.uid()))
      or (contact_id is null and public.holds_contact_at(company_id))
    ));
create policy author_update on public.interactions for update to authenticated
  using (public.is_admin() or (member_id = auth.uid() and created_at > now() - interval '24 hours'))
  with check (public.is_admin() or member_id = auth.uid());
create policy author_delete on public.interactions for delete to authenticated
  using (public.is_admin() or (member_id = auth.uid() and created_at > now() - interval '24 hours'));

-- own attendance and daily reports
create policy own_insert on public.attendance for insert to authenticated
  with check (public.is_staff() and member_id = auth.uid());
create policy own_insert on public.daily_reports for insert to authenticated
  with check (public.is_staff() and member_id = auth.uid());
create policy own_update on public.daily_reports for update to authenticated
  using (member_id = auth.uid() or public.is_admin()) with check (member_id = auth.uid() or public.is_admin());

-- deliverables: team writes, faculty reads
create policy staff_write on public.deliverables for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- comments and lead suggestions: anyone active (faculty included) may add
create policy author_insert on public.comments for insert to authenticated
  with check (public.is_active() and author_id = auth.uid());
create policy author_delete on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());
create policy author_insert on public.lead_suggestions for insert to authenticated
  with check (public.is_active() and author_id = auth.uid());
create policy admin_update on public.lead_suggestions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- atomic claim: exactly one winner when two people claim at once
create or replace function public.claim_contact(p_contact uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_holder uuid; v_name text;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.contacts set claimed_by = auth.uid(), claimed_at = now(), stale_warned_at = null
    where id = p_contact and claimed_by is null;
  if found then return jsonb_build_object('ok', true); end if;
  select c.claimed_by, p.full_name into v_holder, v_name
    from public.contacts c left join public.profiles p on p.id = c.claimed_by where c.id = p_contact;
  if v_holder = auth.uid() then return jsonb_build_object('ok', true); end if;
  if v_holder is null then raise exception 'contact not found'; end if;
  return jsonb_build_object('ok', false, 'holder', v_name);
end $$;

create or replace function public.release_contact(p_contact uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.contacts set claimed_by = null, claimed_at = null, stale_warned_at = null
    where id = p_contact and (claimed_by = auth.uid() or public.is_admin());
  if not found then raise exception 'not allowed'; end if;
end $$;

grant execute on function public.claim_contact(uuid) to authenticated;
grant execute on function public.release_contact(uuid) to authenticated;
-- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger companies_touch before update on public.companies
  for each row execute function public.touch_updated_at();
create trigger daily_reports_touch before update on public.daily_reports
  for each row execute function public.touch_updated_at();
create trigger templates_touch before update on public.templates
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- audit: one row per changed field; field list passed as trigger arguments
create or replace function public.audit_changes() returns trigger
language plpgsql security definer set search_path = public as $$
declare f text; o jsonb := to_jsonb(old); n jsonb := to_jsonb(new);
begin
  foreach f in array tg_argv loop
    if (o -> f) is distinct from (n -> f) then
      insert into public.audit_log(table_name, row_id, field, old_value, new_value, actor_id)
      values (tg_table_name, new.id, f, o ->> f, n ->> f, auth.uid());
    end if;
  end loop;
  return new;
end $$;

create trigger companies_audit after update on public.companies
  for each row execute function public.audit_changes(
    'stage','tier','deal_type','category','lead_id','quoted_cash','quoted_inkind','agreed_cash','agreed_inkind',
    'signed_on','invoice_on','cash_received','tds','paid_on','approval','decline_reason');
create trigger contacts_audit after update on public.contacts
  for each row execute function public.audit_changes('claimed_by');

-- the first person to claim a contact at a company becomes its lead
create or replace function public.set_company_lead() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.claimed_by is not null then
    update public.companies set lead_id = new.claimed_by where id = new.company_id and lead_id is null;
  end if;
  return new;
end $$;

create trigger contacts_lead after insert or update of claimed_by on public.contacts
  for each row execute function public.set_company_lead();

-- renaming a stage keeps companies pointing at it (Task 11)
create or replace function public.rename_stage(p_old text, p_new text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.stages set name = p_new where name = p_old;
  update public.companies set stage = p_new where stage = p_old;
  update public.interactions set stage_after = p_new where stage_after = p_old;
  update public.outcomes set target_stage = p_new where target_stage = p_old;
end $$;
grant execute on function public.rename_stage(text, text) to authenticated;

-- storage bucket for deliverable proof photos (Task 14)
insert into storage.buckets (id, name, public) values ('proof', 'proof', false) on conflict do nothing;
create policy proof_read on storage.objects for select to authenticated
  using (bucket_id = 'proof' and public.is_active());
create policy proof_write on storage.objects for insert to authenticated
  with check (bucket_id = 'proof' and public.is_staff());
-- Defaults copied from CUBYC_Fest_2027_Sponsorship_Tracker.xlsx → Setup sheet

insert into public.seasons (name, starts_on, is_current) values ('CUBYC 2027', '2026-11-11', true);
insert into public.settings (id, current_season_id) select 1, id from public.seasons where name = 'CUBYC 2027';

insert into public.stages (name, position, kind) values
  ('Not contacted', 1, 'open'), ('Email sent', 2, 'open'), ('Follow-up 1', 3, 'open'),
  ('Follow-up 2', 4, 'open'), ('Follow-up 3', 5, 'open'), ('Replied', 6, 'open'),
  ('Call or meeting scheduled', 7, 'open'), ('Proposal sent', 8, 'open'), ('Negotiation', 9, 'open'),
  ('Verbally agreed', 10, 'open'), ('Agreement signed', 11, 'closed'), ('Payment received', 12, 'closed'),
  ('Declined', 13, 'dead'), ('Cold', 14, 'dead');

insert into public.deal_types (name, position) values ('Sponsorship', 1), ('General Partner', 2);

insert into public.categories (name, position) values
  ('Consumer goods & packaged food', 1), ('Snacks & beverages (non-aerated, non-caffeinated)', 2),
  ('Mobile brand', 3), ('Mobile network operator', 4), ('Broadband provider', 5), ('Bikes & e-bikes', 6),
  ('Cars & EVs', 7), ('Bags', 8), ('Notebooks & stationery', 9), ('Cameras', 10), ('Watches', 11),
  ('Earphones', 12), ('Footwear', 13), ('Local business near campus', 14), ('Hotel / accommodation', 15),
  ('Airline', 16), ('Cab & travel', 17), ('Health & hospital', 18), ('Media house', 19),
  ('Radio station', 20), ('NGO', 21), ('Student network', 22), ('Other', 23);
update public.categories set exclusive = true
  where name in ('Mobile brand','Mobile network operator','Broadband provider','Bikes & e-bikes','Cars & EVs','Airline');

insert into public.tiers (name, deal_type, brochure_price, slots, position, default_deliverables) values
  ('Title sponsor', 'Sponsorship', 4000000, 1, 1, array['Name in fest title on all material','Logo on main stage backdrop','Logo on all banners and standees','Prime stall','Social media posts (5)','Stage announcements every session','Logo on website']),
  ('Co-title sponsor', 'Sponsorship', 3000000, 1, 2, array['Logo on main stage backdrop','Logo on all banners','Stall','Social media posts (4)','Stage announcements']),
  ('Powered by partner', 'Sponsorship', 2000000, 1, 3, array['"Powered by" on banners','Stall','Social media posts (3)','Stage announcements']),
  ('Co-powered by partner', 'Sponsorship', 1500000, 2, 4, array['Logo on banners','Stall','Social media posts (2)']),
  ('Associate sponsor', 'Sponsorship', 1000000, null, 5, array['Logo on banners','Social media post (1)']),
  ('Event partner', 'Sponsorship', 700000, null, 6, array['Logo at partnered event','Mention at partnered event','Social media post (1)']),
  ('General partner – Accommodation', 'General Partner', null, null, 7, array['Logo on partner wall','Social media mention']),
  ('General partner – Airline', 'General Partner', null, null, 8, array['Logo on partner wall','Social media mention']),
  ('General partner – Health', 'General Partner', null, null, 9, array['Logo on partner wall','Social media mention']),
  ('General partner – NGO', 'General Partner', null, null, 10, array['Logo on partner wall','Social media mention']),
  ('General partner – Food & Beverage', 'General Partner', null, null, 11, array['Logo on partner wall','Social media mention']),
  ('General partner – Merchandise', 'General Partner', null, null, 12, array['Logo on partner wall','Social media mention']),
  ('General partner – Media', 'General Partner', null, null, 13, array['Logo on partner wall','Social media mention']),
  ('General partner – Radio', 'General Partner', null, null, 14, array['Logo on partner wall','Social media mention']),
  ('General partner – Travel', 'General Partner', null, null, 15, array['Logo on partner wall','Social media mention']),
  ('General partner – Outreach', 'General Partner', null, null, 16, array['Logo on partner wall','Social media mention']),
  ('Stall / add-on (per guideline rates)', 'Sponsorship', null, null, 17, array['Stall']),
  ('Other (check with team lead)', 'Sponsorship', null, null, 18, '{}');

insert into public.decline_reasons (name, position) values
  ('Budget used up', 1), ('Wrong timing', 2), ('Not our audience', 3), ('No response', 4),
  ('Policy – no fest sponsorships', 5), ('Other', 6);

insert into public.lead_sources (name, position) values
  ('Cold call', 1), ('LinkedIn', 2), ('Email', 3), ('Alumni', 4), ('Faculty referral', 5),
  ('Personal network', 6), ('Research list', 7), ('Other', 8);

-- Plan of Action pt 12: do not pitch
insert into public.do_not_pitch_keywords (keyword) values
  ('alcohol'), ('beer'), ('whisky'), ('wine'), ('liquor'), ('brewery'), ('distillery'), ('tobacco'), ('cigarette'),
  ('vape'), ('aerated'), ('soda'), ('cola'), ('soft drink'), ('energy drink'), ('caffeinated'),
  ('red bull'), ('monster energy'), ('coca-cola'), ('pepsi'), ('tin can'), ('hair colour'), ('hair color'),
  ('skincare'), ('cosmetics'), ('makeup'), ('hostel'), ('coaching'), ('tuition'), ('test prep'),
  ('printed t-shirt'), ('round-neck t-shirt');

insert into public.outcomes (key, label, target_stage, reminder, needs_amount, needs_reason, position) values
  ('not_picked',    'Not picked up',                 null,                        'next_day',      false, false, 1),
  ('spoke',         'Spoke',                         null,                        'optional_date', false, false, 2),
  ('call_back',     'Asked to call back',            'Call or meeting scheduled', 'pick_date',     false, false, 3),
  ('meeting',       'Meeting booked',                'Call or meeting scheduled', 'pick_date',     false, false, 4),
  ('email_sent',    'Email sent',                    'Email sent',                'proposal_gap',  false, false, 5),
  ('proposal_sent', 'Proposal sent',                 'Proposal sent',             'proposal_gap',  true,  false, 6),
  ('no_reply',      'Followed up – no reply yet',    null,                        'proposal_gap',  false, false, 7),
  ('interested',    'Got back – interested',         'Replied',                   'optional_date', false, false, 8),
  ('negotiating',   'Negotiating',                   'Negotiation',               'optional_date', true,  false, 9),
  ('verbal',        'Verbally agreed',               'Verbally agreed',           'none',          true,  false, 10),
  ('declined',      'Declined',                      'Declined',                  'none',          false, true,  11);

insert into public.templates (name, kind, subject, body, position) values
  ('First pitch', 'email', 'Partnering with CUBYC Fest 2027, CHRIST University',
   E'Dear {contact_first_name},\n\nI am {member_name} from the sponsorship team of CUBYC Fest 2027 at CHRIST (Deemed to be University), Bangalore Yeshwanthpur Campus, on 4–5 February 2027.\n\nWe would love to explore a partnership with {company}. Our brochure is here: {brochure_link}\n\nCould we have a 10-minute call this week?\n\nRegards,\n{member_name}\n{member_phone}', 1),
  ('Proposal follow-up', 'email', 'Following up: CUBYC Fest 2027 proposal for {company}',
   E'Dear {contact_first_name},\n\nFollowing up on the proposal I shared for {company} as {tier} at CUBYC Fest 2027 ({quote}).\n\nHappy to walk you through it or adjust the package to suit your goals.\n\nRegards,\n{member_name}\n{member_phone}', 2),
  ('Call script', 'script', null,
   E'1. Hi {contact_first_name}, this is {member_name} from CHRIST University, Yeshwanthpur campus.\n2. We run CUBYC Fest on 4–5 Feb 2027, a large student crowd in Bengaluru.\n3. I think {company} could reach them through a stall, stage time or an event partnership.\n4. Can I send you our brochure on email or WhatsApp?\n5. When is a good time to follow up?', 3),
  ('Morning digest', 'digest', 'Your follow-ups for {date}',
   E'Good morning {member_name},\n\nYou have {due_count} follow-ups today and {overdue_count} overdue.', 4);

-- New Supabase projects do not expose public tables to the API roles by default.
-- Row-level security (0002) still decides which rows each person can see or change;
-- these grants only let the roles reach the tables at all.

grant usage on schema public to authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- profiles: people may read everyone, but only change their own phone and digest choice
revoke insert, update, delete on public.profiles from authenticated;
grant update (phone, digest_opt_in) on public.profiles to authenticated;

-- the audit log is written by triggers only
revoke insert, update, delete on public.audit_log from authenticated;
