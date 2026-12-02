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
