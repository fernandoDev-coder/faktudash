-- Keep all writes under the caller's RLS policies and in one transaction.
create function public.save_documents(p_rows jsonb, p_id uuid default null)
returns uuid[] language plpgsql security invoker set search_path = '' as $$
declare
  actor uuid := auth.uid();
  entry jsonb;
  doc public.invoices;
  customer public.communities;
  saved uuid;
  ids uuid[] := '{}';
begin
  if actor is null or p_rows is null or jsonb_typeof(p_rows) <> 'array'
    or jsonb_array_length(p_rows) not between 1 and 500
    or (p_id is not null and jsonb_array_length(p_rows) <> 1) then
    raise exception 'invalid document request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 0));
  for entry in select value from jsonb_array_elements(p_rows) loop
    doc := jsonb_populate_record(null::public.invoices, entry);
    select * into customer from public.communities where id = doc.community_id and owner_id = actor;
    if not found then raise exception 'customer unavailable'; end if;
    if doc.document_type not in ('invoice','budget') or
       (doc.status <> 'draft' and not (doc.document_type = 'budget' and doc.status = 'cancelled'))
       or nullif(trim(doc.invoice_number),'') is null
       or jsonb_typeof(entry->'items') is distinct from 'array'
       or jsonb_array_length(entry->'items') not between 1 and 500 then
      raise exception 'invalid document';
    end if;
    if p_id is null then
      insert into public.invoices(owner_id,community_id,document_type,invoice_number,invoice_date,month,year,
        subject,amount,vat_rate,vat_amount,total,status,notes,community_name,community_tax_id,community_address,
        community_postal_code,community_city,community_province,community_email,community_phone)
      values(actor,customer.id,doc.document_type,doc.invoice_number,doc.invoice_date,doc.month,doc.year,
        doc.subject,doc.amount,doc.vat_rate,doc.vat_amount,doc.total,doc.status,doc.notes,customer.name,
        customer.tax_id,customer.address,customer.postal_code,customer.city,customer.province,customer.email,customer.phone)
      returning id into saved;
    else
      update public.invoices set community_id=customer.id,invoice_number=doc.invoice_number,
        invoice_date=doc.invoice_date,month=doc.month,year=doc.year,subject=doc.subject,amount=doc.amount,
        vat_rate=doc.vat_rate,vat_amount=doc.vat_amount,total=doc.total,status=doc.status,notes=doc.notes,
        community_name=customer.name,community_tax_id=customer.tax_id,community_address=customer.address,
        community_postal_code=customer.postal_code,community_city=customer.city,community_province=customer.province,
        community_email=customer.email,community_phone=customer.phone
      where id=p_id and owner_id=actor and document_type=doc.document_type
        and (document_type='budget' or status='draft') returning id into saved;
      if not found then raise exception 'document unavailable'; end if;
      delete from public.invoice_items where owner_id=actor and invoice_id=saved;
    end if;
    insert into public.invoice_items(owner_id,invoice_id,description,amount,vat_rate,vat_amount,total,sort_order)
      select actor,saved,description,amount,vat_rate,vat_amount,total,sort_order
      from jsonb_to_recordset(entry->'items') as line(description text,amount numeric,vat_rate numeric,
        vat_amount numeric,total numeric,sort_order integer);
    if not exists (
      select 1 from public.invoice_items where invoice_id=saved and owner_id=actor
      having sum(amount)=doc.amount and sum(vat_amount)=doc.vat_amount and sum(total)=doc.total
        and bool_and(length(trim(description)) between 1 and 2000 and amount between 0 and 1000000000
          and amount=round(amount,2) and vat_rate between 0 and 100 and vat_rate=round(vat_rate,2)
          and vat_amount=round(amount*vat_rate/100,2) and total=amount+vat_amount)
    ) then raise exception 'inconsistent totals'; end if;
    insert into public.audit_logs(owner_id,entity_type,entity_id,action,metadata)
      values(actor,doc.document_type,saved,doc.document_type || case when p_id is null then '_created' else '_updated' end,
        case when jsonb_array_length(p_rows)>1 then '{"source":"monthly_bulk"}'::jsonb end);
    ids := array_append(ids,saved);
  end loop;
  return ids;
end;
$$;
revoke all on function public.save_documents(jsonb,uuid) from public, anon;
grant execute on function public.save_documents(jsonb,uuid) to authenticated;

-- An issued invoice can only originate in the fiscal RPC. A line cannot move
-- from a locked document to a different draft by changing its parent.
create function public.check_document_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'invoice_items' then
    if old.invoice_id is distinct from new.invoice_id then raise exception 'immutable line parent'; end if;
    return new;
  end if;
  if tg_op='UPDATE' and old.document_type is distinct from new.document_type then
    raise exception 'immutable document type';
  end if;
  if tg_op='INSERT' and new.document_type='invoice' and new.status <> 'draft' then
    raise exception 'invoice must start as a draft';
  end if;
  if (tg_op='INSERT' or coalesce(current_setting('app.fiscal_rpc',true),'') <> 'true') and
     (new.fiscal_record_id is not null or new.fiscal_status <> 'not_generated'
      or new.issued_at is not null or new.cancelled_at is not null or new.sequential_number is not null) then
    raise exception 'fiscal fields require fiscal RPC';
  end if;
  return new;
end;
$$;
create trigger check_document_identity before insert or update on public.invoices
  for each row execute function public.check_document_identity();
create trigger check_item_parent before update of invoice_id on public.invoice_items
  for each row execute function public.check_document_identity();
