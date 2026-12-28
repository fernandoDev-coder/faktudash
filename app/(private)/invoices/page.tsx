import Link from "next/link";
import { cancelInvoiceAction, deleteInvoiceAction, issueInvoiceAction } from "@/app/actions/invoices";
import { buttonClass } from "@/components/button-styles";
import { ConfirmForm } from "@/components/confirm-form";
import { Message } from "@/components/message";
import { StatusBadge } from "@/components/status-badge";
import { money } from "@/lib/format";
import { getDictionary, getLocale } from "@/lib/i18n";
import { canExportInvoices, getPlanLimits, getProfileForLimits } from "@/lib/plan-limits";
import { createClient, requireUser } from "@/lib/supabase/server";
import { invoiceStatuses, type InvoiceStatus, type InvoiceWithCommunity } from "@/lib/types";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    month?: string;
    community?: string;
    status?: string;
    message?: string;
  }>;
}) {
  const user = await requireUser();
  const filters = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();
  const profile = await getProfileForLimits(supabase, user.id);
  const canCopy = getPlanLimits(profile).duplicateDocuments;
  const canExportCsv = canExportInvoices(profile);
  const defaultExportRange = currentMonthRange();

  const { data: communities } = await supabase.from("communities").select("*").eq("owner_id", user.id).order("name");

  let query = supabase
    .from("invoices")
    .select("*, communities(id,name,tax_id,city)")
    .eq("owner_id", user.id)
    .eq("document_type", "invoice")
    .order("invoice_date", { ascending: false })
    .order("invoice_number", { ascending: false });

  if (filters.year) query = query.eq("year", Number(filters.year));
  if (filters.month) query = query.eq("month", Number(filters.month));
  if (filters.community) query = query.eq("community_id", filters.community);
  if (isInvoiceStatus(filters.status)) query = query.eq("status", filters.status);

  const { data, error } = await query;
  const invoices = (data ?? []) as InvoiceWithCommunity[];

  const es = locale === "es";
  const filtered = Boolean(filters.year || filters.month || filters.community || filters.status);
  const noClients = communities?.length === 0;
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t.pages.invoices.title}</h1>
        <Link href={noClients ? "/clients/new" : "/invoices/new"} className={buttonClass()}>
          <span aria-hidden="true">＋</span>{noClients ? t.pages.dashboard.createClient : t.pages.dashboard.createInvoice}
        </Link>
      </header>
      <Message text={filters.message ?? error?.message} />

      <div className="flex flex-wrap items-start gap-x-6 text-sm">
        <Link href="/invoices/create-month" className="py-3 font-medium text-blue-700 hover:underline">
          {t.pages.invoices.createMonth}
        </Link>
        <details open={filtered} className="min-w-0 open:w-full">
          <summary className="cursor-pointer py-3 font-medium hover:text-blue-700">
            {es ? "Filtros" : "Filters"}{filtered && (es ? " activos" : " applied")}
          </summary>
          <form aria-label={t.common.filter} className="grid gap-3 pb-3 sm:grid-cols-2 xl:grid-cols-5">
            <FilterInput name="year" label={t.common.year} type="number" defaultValue={filters.year} />
            <label className="min-w-0">
              <span className="text-sm font-medium text-zinc-800">{t.common.month}</span>
              <select name="month" defaultValue={filters.month ?? ""} className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm">
                <option value="">{t.common.all}</option>
                {t.months.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className="text-sm font-medium text-zinc-800">{t.common.client}</span>
              <select name="community" defaultValue={filters.community ?? ""} className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm">
                <option value="">{t.common.allFemale}</option>
                {communities?.map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className="text-sm font-medium text-zinc-800">{t.common.status}</span>
              <select name="status" defaultValue={filters.status ?? ""} className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm">
                <option value="">{t.common.all}</option>
                {invoiceStatuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {t.statuses[status.value]}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button className={buttonClass({ variant: "secondary", size: "full" })}>{t.common.filter}</button>
            </div>
          </form>
          {filtered && <Link className="inline-block py-2 text-blue-700 underline" href="/invoices">{es ? "Quitar filtros" : "Clear filters"}</Link>}
        </details>
        <details className="min-w-0 open:w-full">
          <summary className="cursor-pointer py-3 font-medium hover:text-blue-700">{t.pages.invoices.exportTitle}</summary>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <p className="mt-1 text-sm leading-6 text-zinc-600">
              {canExportCsv ? t.pages.invoices.exportDescription : t.pages.invoices.exportUnavailable}
            </p>
            {!canExportCsv ? (
              <Link href="/settings/billing" className={buttonClass({ variant: "secondary", size: "full", className: "sm:w-auto" })}>
                {t.common.viewPlans}
              </Link>
            ) : null}
          </div>

          {canExportCsv ? (
            <form aria-label={t.pages.invoices.exportTitle} action="/api/export/invoices.csv" method="get" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <FilterInput name="from" label={t.pages.invoices.exportFrom} type="date" defaultValue={defaultExportRange.from} />
              <FilterInput name="to" label={t.pages.invoices.exportTo} type="date" defaultValue={defaultExportRange.to} />
              <label className="min-w-0">
                <span className="text-sm font-medium text-zinc-800">{t.common.status}</span>
                <select name="status" defaultValue="" className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm">
                  <option value="">{t.common.all}</option>
                  {invoiceStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {t.statuses[status.value]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className="text-sm font-medium text-zinc-800">{t.common.client}</span>
                <select name="clientId" defaultValue="" className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm">
                  <option value="">{t.common.allFemale}</option>
                  {communities?.map((community) => (
                    <option key={community.id} value={community.id}>
                      {community.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button className={buttonClass({ variant: "primary", size: "full" })}>{t.pages.invoices.exportCsv}</button>
              </div>
            </form>
          ) : null}
        </details>
      </div>

      {invoices.length ? (
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {invoices.map((invoice) => {
            const draft = invoice.status === "draft";
            const url = `/invoices/${invoice.id}`;
            return (
              <li key={invoice.id} className="py-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,2fr)_auto_minmax(9rem,1fr)_auto]">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h2 className="font-semibold">
                      <Link className="hover:text-blue-700 hover:underline" href={`${url}/${draft ? "edit" : "print"}`}>
                        {invoice.communities?.name || t.common.unnamedClient}
                      </Link>
                    </h2>
                    <p className="mt-1 text-sm text-zinc-600">{invoice.invoice_number} · {t.months[invoice.month - 1]} {invoice.year}</p>
                  </div>
                  <div className="text-right md:order-3">
                    <p className="font-semibold tabular-nums">{money(invoice.total)}</p>
                  </div>
                  <div className="md:order-2"><StatusBadge status={invoice.status} labels={t.statuses} /></div>
                  <div className="flex flex-wrap justify-end gap-x-4 text-sm font-medium text-blue-700 md:order-4">
                    {canCopy && <Link href={`/invoices/new?copy=${invoice.id}`} className="py-2 hover:underline">{t.common.duplicate}</Link>}
                    <Link href={`${url}/${draft ? "edit" : "print"}`} className="py-2 hover:underline">{draft ? t.common.edit : t.common.print}</Link>
                  </div>
                </div>
                {(draft || invoice.status === "issued") && (
                  <details>
                    <summary className="cursor-pointer py-2 text-sm font-medium text-zinc-600 hover:text-blue-700">
                      {draft ? (es ? "Emitir, imprimir o eliminar" : "Issue, print or delete") : (es ? "Anular factura" : "Cancel invoice")}
                      <span className="sr-only"> {invoice.invoice_number}</span>
                    </summary>
                    {draft ? (
                      <div className="flex flex-wrap items-center gap-3 py-2">
                        <ConfirmForm action={issueInvoiceAction} id={invoice.id} variant="primary"
                          label={es ? "Emitir factura" : "Issue invoice"}
                          message={es ? `¿Emitir la factura ${invoice.invoice_number} por ${money(invoice.total)}? Ya no podrás editarla.`
                            : `Issue invoice ${invoice.invoice_number} for ${money(invoice.total)}? You won't be able to edit it afterwards.`} />
                        <Link href={`${url}/print`} className={buttonClass({ variant: "secondary", size: "sm" })}>{t.common.print}</Link>
                        <ConfirmForm action={deleteInvoiceAction} id={invoice.id} label={t.common.delete}
                          message={t.pages.invoices.deleteConfirm} fields={{ redirect_path: "/invoices" }} />
                      </div>
                    ) : (
                      <form action={cancelInvoiceAction} className="flex flex-wrap items-end gap-3 py-2">
                        <p className="w-full text-sm text-zinc-600">
                          {es ? "Esta factura ya ha sido emitida y no puede modificarse directamente." : "This invoice has been issued and can no longer be edited."}
                        </p>
                        <input type="hidden" name="id" value={invoice.id} />
                        <label className="min-w-0 text-sm font-medium">
                          {es ? "Motivo de anulación" : "Reason for cancellation"}
                          <input name="reason" required className="mt-1 block min-h-11 w-full rounded-md border border-zinc-300 px-3" />
                        </label>
                        <button className={buttonClass({ variant: "danger" })}>{es ? "Anular factura" : "Cancel invoice"}</button>
                      </form>
                    )}
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      ) : !error && (
        <p className="border-t border-zinc-200 py-8 text-zinc-600">
          {filtered ? t.pages.invoices.empty : noClients ? t.pages.invoices.noClient : t.pages.dashboard.noInvoices}
        </p>
      )}
    </div>
  );
}

function currentMonthRange() {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));

  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function isInvoiceStatus(value?: string): value is InvoiceStatus {
  return invoiceStatuses.some((status) => status.value === value);
}

function FilterInput({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
}) {
  return (
    <label className="min-w-0">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 px-3 text-sm"
      />
    </label>
  );
}
