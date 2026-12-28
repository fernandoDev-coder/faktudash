import Link from "next/link";
import { StatusBadge } from "./status-badge";
import { sumMoney } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n-config";
import type { InvoiceWithCommunity } from "@/lib/types";

type DocumentRow = Pick<InvoiceWithCommunity, "id" | "invoice_number" | "total" | "month" | "year" | "status"> & {
  communities: { name: string } | null;
};

export function RecentDocuments({ documents, locale, href, emptyText, budget = false }: {
  documents: DocumentRow[];
  locale: Locale;
  href?: "/invoices" | "/budgets";
  emptyText?: string;
  budget?: boolean;
}) {
  const t = getDictionary(locale);
  const page = t.pages.dashboard;
  const title = budget ? page.recentBudgets : page.recentInvoices;
  const currency = new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" });
  const total = (status: DocumentRow["status"]) =>
    currency.format(sumMoney(documents.filter(doc => doc.status === status).map(doc => Number(doc.total))));
  return (
    <section id={budget ? "recent-budgets" : "recent-invoices"}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        {href && <Link href={href} className="text-link text-sm">
          {page.viewAll} <span className="sr-only">{title}</span> <span aria-hidden="true">→</span>
        </Link>}
      </div>
      {!budget && documents.length > 0 && (
        <div className="balance">
          <p>{page.summary.replace("{count}", String(documents.length))}</p>
          <dl>
            <div><dt>{page.issuedAmount}</dt><dd>{total("issued")}</dd></div>
            <div><dt>{page.draftAmount}</dt><dd>{total("draft")}</dd></div>
          </dl>
        </div>
      )}
      {documents.length ? (
        <ul className="divide-y divide-zinc-200 border-b border-zinc-200">
          {documents.map((doc) => {
            const row = <>
              <span className="font-semibold">{doc.communities?.name || t.common.unnamedClient}</span>
              <span className="text-right font-semibold tabular-nums md:order-last">{currency.format(doc.total)}</span>
              <span className="text-zinc-600">{doc.invoice_number} · {t.months[doc.month - 1]} {doc.year}</span>
              <span className="justify-self-end"><StatusBadge status={doc.status} labels={t.statuses} /></span>
            </>;
            return <li key={doc.id}>
              {href ? <Link className="ledger-row" href={`${href}/${doc.id}/${href === "/invoices" && doc.status !== "draft" ? "print" : "edit"}`}>{row}</Link>
                : <div className="ledger-row">{row}</div>}
            </li>;
          })}
        </ul>
      ) : <p className="border-t border-zinc-200 py-5 text-sm text-zinc-600">{emptyText}</p>}
    </section>
  );
}
