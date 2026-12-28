import { readDocumentCopy } from "@/lib/document-copy";
import Link from "next/link";
import { createInvoiceAction } from "@/app/actions/invoices";
import { buttonClass } from "@/components/button-styles";
import { InvoiceForm } from "@/components/invoice-form";
import { Message } from "@/components/message";
import { currentMonthYear } from "@/lib/format";
import { getDictionary, getLocale } from "@/lib/i18n";
import { suggestInvoiceNumber } from "@/lib/invoices";
import { createClient, requireUser } from "@/lib/supabase/server";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; copy?: string; client?: string }>;
}) {
  const user = await requireUser();
  const { copy, message, client } = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();
  const { year } = currentMonthYear();
  const [{ data: communities }, suggestedNumber, source] = await Promise.all([
    supabase.from("communities").select("*").eq("owner_id", user.id).order("name"),
    suggestInvoiceNumber(user.id, year),
    readDocumentCopy(supabase, user.id, "invoice", copy),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/invoices" className={buttonClass({ variant: "ghost", size: "sm" })}>
          {t.common.back}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{t.pages.invoices.newTitle}</h1>
      </div>
      <Message text={message} />
      {communities?.length ? (
        <section className="rounded-lg border border-zinc-200 bg-app-surface p-4 shadow-sm sm:p-6">
          <InvoiceForm ownerId={user.id}
            action={createInvoiceAction}
            communities={communities}
            initialClientId={source?.client ?? client}
            key={copy ?? client}
            items={source?.items}
            initialNotes={source?.notes}
            documentType="invoice"
            suggestedNumber={suggestedNumber}
            labels={t.forms.document}
            months={t.months}
            statusLabels={t.statuses}
            autosaveLabels={t.experience}
          />
        </section>
      ) : (
        <div className="rounded-md border border-zinc-200 bg-app-surface p-5 text-center sm:p-8">
          <p className="text-sm text-zinc-600">{t.pages.invoices.noClient}</p>
          <Link href="/clients/new" className={buttonClass({ variant: "primary", size: "full", className: "mt-4 sm:w-auto" })}>
            {t.pages.invoices.newClient}
          </Link>
        </div>
      )}
    </div>
  );
}
