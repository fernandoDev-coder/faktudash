-- The UI is advisory. Direct and concurrent authenticated inserts share a lock
-- per owner with the monthly RPC, and cannot backdate or move existing records.
create or replace function public.enforce_owner_limits() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  account public.profiles;
  used bigint;
  quota integer;
  start_utc timestamptz := date_trunc('month', now(), 'UTC');
begin
  if auth.role() is distinct from 'authenticated' then return new; end if;
  if new.owner_id <> auth.uid() then raise exception 'owner mismatch' using errcode = '42501'; end if;
  if tg_op = 'UPDATE' then
    if old.created_at is distinct from new.created_at then raise exception 'immutable creation time'; end if;
    return new;
  end if;
  new.created_at := now();
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text,0));
  select * into account from public.profiles where id = new.owner_id;
  if not found then raise exception 'profile unavailable' using errcode = '42501'; end if;
  if account.plan in ('premium','enterprise') or account.is_super_admin or account.has_lifetime_access then
    return new;
  end if;
  if tg_table_name = 'communities' then
    quota := case when account.plan = 'pro' then 50 else 5 end;
    select count(*) into used from public.communities where owner_id=new.owner_id;
  else
    quota := case when account.plan = 'pro' then 100 else 20 end;
    select count(*) into used from public.invoices where owner_id=new.owner_id and created_at >= start_utc;
  end if;
  if used >= quota then raise exception 'plan limit reached' using errcode = '42501'; end if;
  return new;
end;
$$;

-- Keep existing branding on downgrade. Only a paid account can attach a new logo.
create function public.check_company_logo_plan() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.role() is distinct from 'authenticated' or new.logo_url is null then return new; end if;
  if tg_op = 'UPDATE' and old.logo_url is not distinct from new.logo_url then return new; end if;
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.id = new.owner_id
      and (p.plan in ('pro','premium','enterprise') or p.is_super_admin or p.has_lifetime_access)
  ) then raise exception 'logo requires paid plan' using errcode = '42501'; end if;
  return new;
end;
$$;
-- AFTER sees the final operation of INSERT ... ON CONFLICT DO UPDATE.
-- Raising here rolls back the entire statement, including unauthorized uploads to settings.
create trigger enforce_logo_plan after insert or update of logo_url on public.company_settings
  for each row execute function public.check_company_logo_plan();

-- Restrictive policies complement existing owner and MFA checks, leaving other buckets alone.
create policy logo_plan_insert on storage.objects as restrictive for insert to authenticated
with check (bucket_id <> 'company-logos' or exists (
  select 1 from public.profiles p where p.id = (select auth.uid())
    and (p.plan in ('pro','premium','enterprise') or p.is_super_admin or p.has_lifetime_access)
));
create policy logo_plan_update on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'company-logos' or exists (
  select 1 from public.profiles p where p.id = (select auth.uid())
    and (p.plan in ('pro','premium','enterprise') or p.is_super_admin or p.has_lifetime_access)
));
