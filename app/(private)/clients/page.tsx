import Link from "next/link";
import { deleteClientAction } from "@/app/actions/clients";
import { buttonClass } from "@/components/button-styles";
import { ConfirmForm } from "@/components/confirm-form";
import { Message } from "@/components/message";
import { getDictionary, getLocale } from "@/lib/i18n";
import { createClient, requireUser } from "@/lib/supabase/server";
import type { Community } from "@/lib/types";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; message?: string }>;
}) {
  const user = await requireUser();
  const { q, message } = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();
  const search = (q ?? "").trim().replaceAll(",", " ");
  const { clients, errorMessage } = await getClients(supabase, user.id, search);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t.pages.clients.title}</h1>
          <p className="mt-1 text-sm text-zinc-600">{t.pages.clients.description}</p>
        </div>
        <Link href="/clients/new" className={buttonClass({ variant: "primary", size: "full", className: "sm:w-auto" })}>
          {t.pages.dashboard.createClient}
        </Link>
      </div>
      <Message text={message ?? errorMessage} />
      <form className="grid max-w-xl gap-2 sm:flex">
        <input
          name="q"
          aria-label={t.pages.clients.searchPlaceholder}
          defaultValue={q ?? ""}
          placeholder={t.pages.clients.searchPlaceholder}
          className="min-h-11 flex-1 rounded-md border border-zinc-300 bg-app-surface px-3 text-sm"
        />
        <button className={buttonClass({ variant: "secondary", size: "full", className: "sm:w-auto" })}>{t.common.search}</button>
      </form>

      {clients?.length ? (
        <div className="divide-y divide-zinc-200 border-y border-zinc-200 sm:hidden">
          {clients.map((client) => (
            <article key={client.id} className="min-w-0 py-5">
              <div className="min-w-0">
                <h2 className="[overflow-wrap:anywhere] text-base font-semibold text-zinc-950">{client.name}</h2>
                <dl className="mt-3 grid gap-2 text-sm">
                  <InfoRow label={t.pages.clients.taxId} value={client.tax_id ?? "-"} />
                  <InfoRow label={t.pages.clients.city} value={client.city ?? "-"} />
                  <InfoRow label={t.pages.clients.contact} value={client.email ?? client.phone ?? "-"} />
                </dl>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href={`/invoices/new?client=${client.id}`} className="col-span-2 py-2 text-sm font-semibold text-blue-700 hover:underline">
                  {t.pages.dashboard.createInvoice}
                </Link>
                <Link href={`/clients/${client.id}/edit`} className={buttonClass({ variant: "secondary", size: "full" })}>
                  {t.common.edit}
                </Link>
                <ConfirmForm
                  action={deleteClientAction}
                  id={client.id}
                  label={t.common.delete}
                  message={t.pages.clients.deleteConfirm}
                  className="w-full"
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-app-surface px-4 py-10 text-center text-sm text-zinc-500 sm:hidden">
          {t.pages.clients.empty}
        </div>
      )}

      <div tabIndex={0} role="region" aria-label={t.pages.clients.title} className="table-scroll hidden border-y border-zinc-200 sm:block">
        <table className="min-w-full divide-y divide-zinc-200">
          <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <tr>
              <th scope="col" className="px-4 py-3">{t.pages.clients.name}</th>
              <th scope="col" className="px-4 py-3">{t.pages.clients.taxId}</th>
              <th scope="col" className="px-4 py-3">{t.pages.clients.city}</th>
              <th scope="col" className="px-4 py-3">{t.pages.clients.contact}</th>
              <th scope="col" className="px-4 py-3 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {clients?.length ? (
              clients.map((client) => (
                <tr key={client.id}>
                  <td className="px-4 py-3 font-medium">{client.name}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600">{client.tax_id ?? "-"}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600">{client.city ?? "-"}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600">{client.email ?? client.phone ?? "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      <Link href={`/invoices/new?client=${client.id}`} className="py-2 text-sm font-semibold text-blue-700 hover:underline">
                        {t.pages.dashboard.createInvoice}
                      </Link>
                      <Link href={`/clients/${client.id}/edit`} className={buttonClass({ variant: "secondary", size: "sm" })}>
                        {t.common.edit}
                      </Link>
                      <ConfirmForm
                        action={deleteClientAction}
                        id={client.id}
                        label={t.common.delete}
                        message={t.pages.clients.deleteConfirm}
                      />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">
                  {t.pages.clients.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className="[overflow-wrap:anywhere] text-zinc-800">{value}</dd>
    </div>
  );
}

async function getClients(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  search: string,
) {
  const baseQuery = () =>
    supabase
      .from("communities")
      .select("*")
      .eq("owner_id", ownerId);

  if (!search) {
    const { data, error } = await baseQuery().order("name", { ascending: true });
    return { clients: data ?? [], errorMessage: error?.message };
  }

  const pattern = `%${escapeLikePattern(search)}%`;
  const results = await Promise.all([
    baseQuery().ilike("name", pattern),
    baseQuery().ilike("tax_id", pattern),
    baseQuery().ilike("city", pattern),
  ]);
  const error = results.find((result) => result.error)?.error;
  const clientsById = new Map<string, Community>();

  for (const result of results) {
    for (const client of result.data ?? []) {
      clientsById.set(client.id, client);
    }
  }

  return {
    clients: Array.from(clientsById.values()).sort((a, b) => a.name.localeCompare(b.name, "es")),
    errorMessage: error?.message,
  };
}

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}
