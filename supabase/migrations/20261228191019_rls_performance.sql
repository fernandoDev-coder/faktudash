-- OFFLINE PERFORMANCE CANDIDATE. Run after RPC/audit hardening.
-- Evaluate stable auth lookups per statement, not once for every row.
-- Preserve existing ownership predicates, including related-owner checks.
alter policy "profiles_insert_own" on public.profiles
with check ((select auth.uid()) = id);

alter policy "company_settings_select_own" on public.company_settings
using ((select auth.uid()) = owner_id);

alter policy "company_settings_insert_own" on public.company_settings
with check ((select auth.uid()) = owner_id);

alter policy "company_settings_update_own" on public.company_settings
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

alter policy "company_settings_delete_own" on public.company_settings
using ((select auth.uid()) = owner_id);

alter policy "company_logos_insert_own" on storage.objects
to authenticated
with check (
  bucket_id = 'company-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "company_logos_update_own" on storage.objects
to authenticated
using (
  bucket_id = 'company-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'company-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "company_logos_delete_own" on storage.objects
to authenticated
using (
  bucket_id = 'company-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "expense_documents_select_own_files" on storage.objects
to authenticated
using (
  bucket_id = 'expense-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "expense_documents_insert_own_files" on storage.objects
to authenticated
with check (
  bucket_id = 'expense-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "expense_documents_update_own_files" on storage.objects
to authenticated
using (
  bucket_id = 'expense-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'expense-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "expense_documents_delete_own_files" on storage.objects
to authenticated
using (
  bucket_id = 'expense-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

alter policy "communities_select_own" on public.communities
using ((select auth.uid()) = owner_id);

alter policy "communities_insert_own" on public.communities
with check ((select auth.uid()) = owner_id);

alter policy "communities_update_own" on public.communities
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

alter policy "communities_delete_own" on public.communities
using ((select auth.uid()) = owner_id);

alter policy "invoices_select_own" on public.invoices
using ((select auth.uid()) = owner_id);

alter policy "invoices_insert_own" on public.invoices
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.communities
    where communities.id = invoices.community_id
      and communities.owner_id = (select auth.uid())
  )
);

alter policy "invoices_update_own" on public.invoices
using ((select auth.uid()) = owner_id)
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.communities
    where communities.id = invoices.community_id
      and communities.owner_id = (select auth.uid())
  )
);

alter policy "invoices_delete_own" on public.invoices
using ((select auth.uid()) = owner_id and (document_type = 'budget' or status = 'draft'));

alter policy "recurring_plans_select_own" on public.recurring_plans
using ((select auth.uid()) = owner_id);

alter policy "recurring_plans_insert_own" on public.recurring_plans
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.communities
    where communities.id = recurring_plans.community_id
      and communities.owner_id = (select auth.uid())
  )
);

alter policy "recurring_plans_update_own" on public.recurring_plans
using ((select auth.uid()) = owner_id)
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.communities
    where communities.id = recurring_plans.community_id
      and communities.owner_id = (select auth.uid())
  )
);

alter policy "recurring_plans_delete_own" on public.recurring_plans
using ((select auth.uid()) = owner_id);

alter policy "expense_documents_select_own" on public.expense_documents
using ((select auth.uid()) = owner_id);

alter policy "expense_documents_insert_own" on public.expense_documents
with check ((select auth.uid()) = owner_id);

alter policy "expense_documents_update_own" on public.expense_documents
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

alter policy "expense_documents_delete_own" on public.expense_documents
using ((select auth.uid()) = owner_id);

alter policy "invoice_items_select_own" on public.invoice_items
using (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.invoices
    where invoices.id = invoice_items.invoice_id
      and invoices.owner_id = (select auth.uid())
  )
);

alter policy "invoice_items_insert_own" on public.invoice_items
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.invoices
    where invoices.id = invoice_items.invoice_id
      and invoices.owner_id = (select auth.uid())
  )
);

alter policy "invoice_items_update_own" on public.invoice_items
using (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.invoices
    where invoices.id = invoice_items.invoice_id
      and invoices.owner_id = (select auth.uid())
  )
)
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.invoices
    where invoices.id = invoice_items.invoice_id
      and invoices.owner_id = (select auth.uid())
  )
);

alter policy "invoice_items_delete_own" on public.invoice_items
using (
  (select auth.uid()) = owner_id
  and exists (
    select 1
    from public.invoices
    where invoices.id = invoice_items.invoice_id
      and invoices.owner_id = (select auth.uid())
  )
);

alter policy "fiscal_records_select_own" on public.fiscal_records
using ((select auth.uid()) = owner_id);

alter policy "audit_logs_select_own" on public.audit_logs
using ((select auth.uid()) = owner_id);

-- Combine equivalent permissive policies for the same signed-in role.
-- The restrictive MFA policies remain in force.
alter policy profiles_select_own on public.profiles to authenticated
  using ((select auth.uid()) = id or (select public.is_super_admin()));
drop policy profiles_select_super_admin on public.profiles;
alter policy profiles_update_own on public.profiles to authenticated
  using ((select auth.uid()) = id or (select public.is_super_admin()))
  with check ((select auth.uid()) = id or (select public.is_super_admin()));
drop policy profiles_update_super_admin on public.profiles;
alter policy subscriptions_select_own on public.subscriptions to authenticated
  using ((select auth.uid()) = owner_id or (select public.is_super_admin()));
drop policy subscriptions_select_super_admin on public.subscriptions;

-- The actual Supabase advisor identified these five uncovered foreign keys.
-- Do not remove any existing indexes solely because a beta workload has not used them.
create index if not exists fiscal_records_previous_record_id_idx on public.fiscal_records(previous_record_id);
create index if not exists invoices_corrected_invoice_id_idx on public.invoices(corrected_invoice_id);
create index if not exists invoices_fiscal_record_id_idx on public.invoices(fiscal_record_id);
create index if not exists invoices_recurring_plan_id_idx on public.invoices(recurring_plan_id);
create index if not exists recurring_plans_community_id_idx on public.recurring_plans(community_id);
notify pgrst, 'reload schema';
