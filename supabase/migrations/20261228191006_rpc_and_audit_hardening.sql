-- OFFLINE MIGRATION CANDIDATE: must follow the eight existing migrations.
-- Keep the existing fiscal RPCs and MFA checks; narrow their attack surface.

-- Trigger functions are never public RPCs. Triggers retain their established
-- behavior while direct callers cannot execute these functions.
revoke execute on function
  public.audit_profile_access_changes(),
  public.handle_new_user(),
  public.protect_profile_sensitive_fields(),
  public.prevent_fiscal_record_changes(),
  public.prevent_issued_invoice_direct_changes(),
  public.prevent_issued_invoice_item_changes(),
  public.set_updated_at(),
  public.check_document_identity(),
  public.enforce_owner_limits(),
  public.check_issued_totals()
from public, anon, authenticated;

-- Policies invoking the privileged authorization helper are authenticated-only.
alter policy profiles_select_super_admin on public.profiles to authenticated;
alter policy profiles_update_super_admin on public.profiles to authenticated;
alter policy subscriptions_select_super_admin on public.subscriptions to authenticated;
revoke execute on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- Explicitly restrict fiscal RPCs; retain authenticated application access.
revoke execute on function public.issue_invoice(uuid), public.cancel_invoice(uuid, text) from public, anon;
grant execute on function public.issue_invoice(uuid), public.cancel_invoice(uuid, text) to authenticated;
revoke execute on function public.issue_invoice_internal(uuid), public.cancel_invoice_internal(uuid, text) from public, anon, authenticated;

-- These legacy trigger bodies already use fully-qualified objects or built-ins.
alter function public.audit_profile_access_changes() set search_path = '';
alter function public.handle_new_user() set search_path = '';
alter function public.protect_profile_sensitive_fields() set search_path = '';
alter function public.prevent_fiscal_record_changes() set search_path = '';
alter function public.set_updated_at() set search_path = '';

-- A transaction-local custom GUC alone is not authorization. These invoker
-- triggers must also observe a privileged SQL execution context; a normal API
-- role cannot impersonate the SECURITY DEFINER fiscal functions by setting it.
create or replace function public.prevent_issued_invoice_direct_changes()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  fiscal_rpc boolean := coalesce(current_setting('app.fiscal_rpc', true), '') = 'true'
    and exists (
      select 1 from pg_catalog.pg_proc p
      where p.oid in ('public.issue_invoice_internal(uuid)'::regprocedure,
                      'public.cancel_invoice_internal(uuid,text)'::regprocedure)
        and pg_catalog.pg_get_userbyid(p.proowner) = current_user
    );
begin
  if tg_op = 'DELETE' then
    if old.document_type = 'invoice' and old.status <> 'draft' then
      raise exception 'Las facturas emitidas no se eliminan; deben anularse o rectificarse.';
    end if;
    return old;
  end if;
  if old.document_type = 'invoice' and not fiscal_rpc then
    if old.status <> 'draft' then
      raise exception 'Esta factura ya ha sido emitida y no puede modificarse directamente.';
    end if;
    if new.status <> 'draft' then
      raise exception 'Las facturas deben emitirse mediante issue_invoice.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.prevent_issued_invoice_item_changes()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  target_invoice_id uuid;
  parent_invoice public.invoices%rowtype;
  fiscal_rpc boolean := coalesce(current_setting('app.fiscal_rpc', true), '') = 'true'
    and exists (
      select 1 from pg_catalog.pg_proc p
      where p.oid in ('public.issue_invoice_internal(uuid)'::regprocedure,
                      'public.cancel_invoice_internal(uuid,text)'::regprocedure)
        and pg_catalog.pg_get_userbyid(p.proowner) = current_user
    );
begin
  target_invoice_id := case when tg_op = 'DELETE' then old.invoice_id else new.invoice_id end;
  select * into parent_invoice from public.invoices where id = target_invoice_id;
  if parent_invoice.document_type = 'invoice' and parent_invoice.status <> 'draft' and not fiscal_rpc then
    raise exception 'Las lineas de una factura emitida no pueden modificarse directamente.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create or replace function public.check_document_identity()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  fiscal_rpc boolean := coalesce(current_setting('app.fiscal_rpc', true), '') = 'true'
    and exists (
      select 1 from pg_catalog.pg_proc p
      where p.oid in ('public.issue_invoice_internal(uuid)'::regprocedure,
                      'public.cancel_invoice_internal(uuid,text)'::regprocedure)
        and pg_catalog.pg_get_userbyid(p.proowner) = current_user
    );
begin
  if tg_table_name = 'invoice_items' then
    if old.invoice_id is distinct from new.invoice_id then raise exception 'immutable line parent'; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and old.document_type is distinct from new.document_type then
    raise exception 'immutable document type';
  end if;
  if tg_op = 'INSERT' and new.document_type = 'invoice' and new.status <> 'draft' then
    raise exception 'invoice must start as a draft';
  end if;
  if (tg_op = 'INSERT' or not fiscal_rpc) and
     (new.fiscal_record_id is not null or new.fiscal_status <> 'not_generated'
      or new.issued_at is not null or new.cancelled_at is not null or new.sequential_number is not null) then
    raise exception 'fiscal fields require fiscal RPC';
  end if;
  return new;
end;
$$;

-- Client-created audit entries must be limited to known non-privileged events
-- for an existing owned entity. Fiscal and access-change events are written only
-- by the privileged server-side RPCs/triggers, which bypass RLS legitimately.
alter policy audit_logs_insert_own on public.audit_logs to authenticated
with check (
  owner_id = (select auth.uid()) and (
    (entity_type = 'client' and action in ('client_created', 'client_updated')
      and exists (select 1 from public.communities c where c.id = entity_id and c.owner_id = (select auth.uid())))
    or (entity_type = 'company_settings' and action = 'company_settings_updated'
      and exists (select 1 from public.company_settings c where c.id = entity_id and c.owner_id = (select auth.uid())))
    or (entity_type in ('invoice', 'budget') and action in (entity_type || '_created', entity_type || '_updated')
      and exists (select 1 from public.invoices i where i.id = entity_id and i.owner_id = (select auth.uid()) and i.document_type = entity_type
        and (i.document_type = 'budget' or i.status = 'draft')))
  )
);

notify pgrst, 'reload schema';
