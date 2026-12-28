-- The UI is advisory. Direct and concurrent authenticated inserts share a lock
-- per owner with the monthly RPC, and cannot backdate or move existing records.
create function public.enforce_owner_limits() returns trigger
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
create trigger enforce_client_limit before insert or update of created_at on public.communities
  for each row execute function public.enforce_owner_limits();
create trigger enforce_document_limit before insert or update of created_at on public.invoices
  for each row execute function public.enforce_owner_limits();

-- Check exact line totals again at issuance, even when drafts came through direct table access.
create function public.check_issued_totals() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from public.invoice_items where owner_id=new.owner_id and invoice_id=new.id
    having sum(amount)=new.amount and sum(vat_amount)=new.vat_amount and sum(total)=new.total
      and bool_and(amount between 0 and 1000000000 and amount=round(amount,2)
        and vat_rate between 0 and 100 and vat_rate=round(vat_rate,2)
        and vat_amount=round(amount*vat_rate/100,2) and total=amount+vat_amount)
  ) then raise exception 'inconsistent fiscal totals'; end if;
  return new;
end;
$$;
create trigger check_issued_totals before update of status on public.invoices
  for each row when (new.document_type='invoice' and new.status='issued' and old.status='draft')
  execute function public.check_issued_totals();
