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
