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
