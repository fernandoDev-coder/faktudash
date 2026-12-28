"use client";

import { useMemo, useRef, useState } from "react";
import { AutosaveForm } from "@/components/autosave-form";
import { FormButton } from "@/components/form-button";
import { calculateTotals, parseDecimal, sumMoney, monthNames as defaultMonthNames } from "@/lib/format";
import { invoiceStatuses, type Community, type DocumentType, type Invoice, type InvoiceItem, type InvoiceStatus } from "@/lib/types";

type DocumentFormLabels = {
  invoice: string;
  budget: string;
  client: string;
  numberOf: string;
  dateOf: string;
  month: string;
  year: string;
  status: string;
  concepts: string;
  conceptsHelp: string;
  chooseClient: string;
  saveDraft: string;
  draftHint: string;
  amountHint: string;
  vatHint: string;
  optional: string;
  numberLocale: string;
  addConcept: string;
  concept: string;
  base: string;
  vatPercent: string;
  remove: string;
  baseTotal: string;
  vatCalculated: string;
  total: string;
  notes: string;
  create: string;
  save: string;
};

type InvoiceFormProps = {
  ownerId: string;
  action: (formData: FormData) => Promise<void>;
  communities: Community[];
  documentType: DocumentType;
  invoice?: Invoice;
  items?: InvoiceItem[];
  suggestedNumber?: string;
  initialClientId?: string;
  initialNotes?: string | null;
  labels?: Readonly<DocumentFormLabels>;
  months?: readonly string[];
  statusLabels?: Readonly<Record<InvoiceStatus, string>>;
  autosaveLabels?: { saved: string; restored: string };
};

type LineItem = {
  description: string;
  amount: string;
  vat_rate: string;
};

const defaultLabels: DocumentFormLabels = {
  invoice: "factura",
  budget: "presupuesto",
  client: "Cliente",
  numberOf: "Número de",
  dateOf: "Fecha de",
  month: "Mes",
  year: "Año",
  status: "Estado",
  concepts: "Conceptos",
  conceptsHelp: "Indica el precio sin IVA.",
  chooseClient: "Elige un cliente",
  saveDraft: "Guardar borrador",
  draftHint: "Podrás revisar y emitir la factura desde Facturas.",
  amountHint: "Usa un importe entre 0 y 1.000.000.000 con hasta dos decimales.",
  vatHint: "Indica un IVA de 0 a 100 con hasta dos decimales.",
  optional: "opcional",
  numberLocale: "es-ES",
  addConcept: "Añadir concepto",
  concept: "Concepto",
  base: "Base",
  vatPercent: "IVA %",
  remove: "Quitar",
  baseTotal: "Base total",
  vatCalculated: "IVA calculado",
  total: "Total",
  notes: "Observaciones",
  create: "Crear",
  save: "Guardar cambios",
};

const defaultStatusLabels: Record<InvoiceStatus, string> = {
  draft: "Borrador",
  issued: "Emitida",
  cancelled: "Anulada",
  corrective: "Rectificativa",
};

export function InvoiceForm({
  ownerId,
  action,
  communities,
  documentType,
  invoice,
  items = [],
  suggestedNumber,
  initialClientId,
  initialNotes,
  labels = defaultLabels,
  months = defaultMonthNames,
  statusLabels = defaultStatusLabels,
  autosaveLabels,
}: InvoiceFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const label = labels[documentType];
  const availableStatuses = documentType === "budget" ? invoiceStatuses.filter((status) => status.value === "draft" || status.value === "cancelled") : invoiceStatuses;
  function selectedCommunity(id: string) {
    return communities.find((community) => community.id === id);
  }

  const initialClient = initialClientId ? selectedCommunity(initialClientId) : communities.length === 1 ? communities[0] : undefined;
  const [communityId, setCommunityId] = useState(invoice?.community_id ?? initialClient?.id ?? "");
  const [lineItems, setLineItems] = useState<LineItem[]>(() => {
    if (items.length) {
      return items.map((item) => ({
        description: item.description,
        amount: String(item.amount),
        vat_rate: String(item.vat_rate),
      }));
    }

    return [
      {
        description: invoice?.subject ?? selectedCommunity(communityId)?.default_subject ?? "",
        amount: String(invoice?.amount ?? ""),
        vat_rate: String(invoice?.vat_rate ?? selectedCommunity(communityId)?.default_vat ?? 21),
      },
    ];
  });

  const summarySubject = useMemo(
    () =>
      lineItems
        .map((item) => item.description.trim())
        .filter(Boolean)
        .join(" | "),
    [lineItems],
  );

  const summaryVatRate = useMemo(() => {
    const uniqueRates = Array.from(new Set(lineItems.map((item) => String(parseDecimal(item.vat_rate, 100) ?? 0))));
    return uniqueRates.length === 1 ? uniqueRates[0] ?? "0" : "0";
  }, [lineItems]);

  function handleCommunityChange(id: string) {
    const previous = selectedCommunity(communityId);
    const community = selectedCommunity(id);
    setCommunityId(id);
    setLineItems((current) =>
      current.map((item, index) =>
        index === 0 && !invoice && !item.amount && item.description === (previous?.default_subject ?? "")
          && item.vat_rate === String(previous?.default_vat ?? 21)
          ? { ...item, description: community?.default_subject ?? "", vat_rate: String(community?.default_vat ?? 21) }
          : item,
      ),
    );
  }

  return (
    <AutosaveForm
      action={action}
      storageKey={`faktudash-${ownerId}-${documentType}-${invoice?.id ?? "new"}`}
      onRestore={(entries) => {
        const client = entries.find(([name]) => name === "community_id")?.[1];
        setCommunityId(client && selectedCommunity(client) ? client : "");
        const descriptions = entries.filter(([name]) => name === "draft_item_description");
        if (descriptions.length) setLineItems(descriptions.map(([, description, position]) => ({
          description,
          amount: entries.find(([name, , index]) => name === "draft_item_amount" && index === position)?.[1] ?? "0",
          vat_rate: entries.find(([name, , index]) => name === "draft_item_vat" && index === position)?.[1] ?? "21",
        })));
      }}
      savedLabel={autosaveLabels?.saved}
      restoredLabel={autosaveLabels?.restored}
      className="space-y-6"
    >
      {invoice ? <input type="hidden" name="id" value={invoice.id} /> : null}
      <input type="hidden" name="document_type" value={documentType} />
      <input type="hidden" name="subject" value={summarySubject} />
      <input type="hidden" name="vat_rate" value={summaryVatRate} />
      <input type="hidden" name="items_json" value={JSON.stringify(lineItems)} />

      <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-4">
        <label className="col-span-2 min-w-0">
          <span className="text-sm font-medium text-zinc-800">{labels.client}</span>
          <select
            name="community_id"
            data-draft-controlled
            required
            value={communityId}
            onChange={(event) => handleCommunityChange(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-sm focus:border-slate-900"
          >
            <option value="" disabled>{labels.chooseClient}</option>
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>
        </label>

        <Field
          label={`${labels.numberOf} ${label}`}
          name="invoice_number"
          required
          defaultValue={invoice?.invoice_number ?? suggestedNumber}
        />
        <Field
          label={`${labels.dateOf} ${label}`}
          name="invoice_date"
          type="date"
          required
          defaultValue={invoice?.invoice_date ?? today}
        />
        <label className="block min-w-0">
          <span className="text-sm font-medium text-zinc-800">{labels.month}</span>
          <select
            name="month"
            required
            defaultValue={invoice?.month ?? new Date().getMonth() + 1}
            className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-sm focus:border-slate-900"
          >
            {months.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <Field label={labels.year} name="year" type="number" min={2000} max={2200} required defaultValue={invoice?.year ?? new Date().getFullYear()} />
        {documentType === "invoice" ? (
          <input type="hidden" name="status" value="draft" />
        ) : (
          <label className="col-span-2">
            <span className="text-sm font-medium text-zinc-800">{labels.status}</span>
            <select
              name="status"
              defaultValue={invoice?.status ?? "draft"}
              className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-sm focus:border-slate-900"
            >
              {availableStatuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {statusLabels[status.value]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <InvoiceLines
        labels={labels}
        items={lineItems}
        onChange={setLineItems}
        vat={selectedCommunity(communityId)?.default_vat ?? 21}
      />

      <label className="block">
        <span className="text-sm font-medium">{labels.notes} ({labels.optional})</span>
        <textarea name="notes" defaultValue={invoice?.notes ?? initialNotes ?? ""} rows={2}
          className="mt-1 w-full rounded-md border border-zinc-300 bg-app-surface px-3 py-2 text-sm" />
      </label>

      <div className="flex flex-col gap-3 border-t border-zinc-200 pt-5 sm:flex-row sm:items-center sm:justify-end">
        {documentType === "invoice" && <p className="text-sm text-zinc-600 sm:mr-auto">{labels.draftHint}</p>}
        <FormButton className="w-full sm:w-auto">
          {invoice ? labels.save : documentType === "invoice" ? labels.saveDraft : `${labels.create} ${label}`}
        </FormButton>
      </div>
    </AutosaveForm>
  );
}

type LinesProps = {
  labels: DocumentFormLabels;
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
  vat: number;
};

function InvoiceLines({ labels, items, onChange, vat }: LinesProps) {
  const section = useRef<HTMLElement>(null);
  const money = useMemo(() => new Intl.NumberFormat(labels.numberLocale, {
    style: "currency", currency: "EUR",
  }).format, [labels.numberLocale]);
  const rows = items.map((item) => {
    const amount = parseDecimal(item.amount);
    const rate = parseDecimal(item.vat_rate, 100);
    return { amount, rate, ...calculateTotals(amount ?? 0, rate ?? 0) };
  });
  const valid = rows.every((row) => row.amount !== null && row.rate !== null);
  const base = sumMoney(rows.map((row) => row.amount ?? 0));
  const vatAmount = sumMoney(rows.map((row) => row.vatAmount));
  const total = sumMoney(rows.map((row) => row.total));

  function change(index: number, patch: Partial<LineItem>) {
    onChange(items.map((item, pos) => pos === index ? { ...item, ...patch } : item));
  }

  function resize(next: LineItem[], focus: number) {
    onChange(next);
    requestAnimationFrame(() => {
      const field = section.current?.querySelectorAll("textarea")[focus];
      field?.focus();
      // A button click changes the recovery copy just like an edit to a line.
      field?.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  return (
    <section ref={section} className="border-t border-zinc-200 pt-5">
      <input type="hidden" name="amount" value={base.toFixed(2)} />
      <h2 className="text-lg font-semibold">{labels.concepts}</h2>
      <p className="mt-1 text-sm text-zinc-600">{labels.conceptsHelp}</p>
      <div className="divide-y divide-zinc-200">
        {items.map((item, i) => (
          <fieldset key={i} className="grid min-w-0 grid-cols-2 items-start gap-3 py-4 md:grid-cols-[minmax(0,1fr)_9rem_7rem] md:has-[button]:grid-cols-[minmax(0,1fr)_9rem_7rem_auto]">
            <legend className="sr-only">{labels.concept} {i + 1}</legend>
            <label className="col-span-2 text-sm font-medium md:col-span-1">
              {labels.concept}
              <textarea name="draft_item_description" data-draft-controlled required maxLength={2000}
                rows={1} value={item.description} onChange={(e) => change(i, { description: e.target.value })}
                className="mt-1 block min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 py-2 font-normal leading-6" />
            </label>
            <label className="text-sm font-medium">
              {labels.base} (€)
              <input name="draft_item_amount" data-draft-controlled type="text" inputMode="decimal" required
                placeholder="0,00" value={item.amount} onChange={(e) => change(i, { amount: e.target.value })}
                ref={(el) => { el?.setCustomValidity(rows[i].amount === null ? labels.amountHint : ""); }}
                className="mt-1 block min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-right font-normal tabular-nums" />
              {item.amount && rows[i].amount === null && <span className="text-red-700">{labels.amountHint}</span>}
            </label>
            <label className="text-sm font-medium">
              {labels.vatPercent}
              <input name="draft_item_vat" data-draft-controlled type="text" inputMode="decimal" required
                placeholder="21" value={item.vat_rate} onChange={(e) => change(i, { vat_rate: e.target.value })}
                ref={(el) => { el?.setCustomValidity(rows[i].rate === null ? labels.vatHint : ""); }}
                className="mt-1 block min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-right font-normal tabular-nums" />
              {item.vat_rate && rows[i].rate === null && <span className="text-red-700">{labels.vatHint}</span>}
            </label>
            {items.length > 1 && <button type="button" aria-label={`${labels.remove} · ${labels.concept} ${i + 1}`}
              onClick={() => resize(items.filter((_, pos) => pos !== i), Math.min(i, items.length - 2))}
              className="col-span-2 min-h-11 justify-self-end text-sm text-red-700 hover:underline md:col-span-1 md:mt-6">
              {labels.remove}
            </button>}
          </fieldset>
        ))}
      </div>
      <div className="flex flex-col items-start justify-between gap-5 border-t border-zinc-200 pt-3 sm:flex-row">
        {items.length < 500 && <button type="button" className="min-h-11 text-sm font-semibold text-blue-700 hover:underline"
          onClick={() => resize([...items, { description: "", amount: "", vat_rate: String(vat) }], items.length)}>
          <span aria-hidden="true">＋ </span>{labels.addConcept}
        </button>}
        <dl aria-live="polite" aria-atomic="true" className="ml-auto w-full space-y-2 text-sm tabular-nums sm:max-w-72">
          <div className="flex justify-between gap-3"><dt>{labels.baseTotal}</dt><dd>{valid ? money(base) : "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt>{labels.vatCalculated}</dt><dd>{valid ? money(vatAmount) : "—"}</dd></div>
          <div className="flex justify-between gap-3 border-t border-zinc-300 pt-2 text-xl font-semibold">
            <dt>{labels.total}</dt><dd>{valid ? money(total) : "—"}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export function SampleInvoice({ labels, concept, reset }: { labels: DocumentFormLabels; concept: string; reset: string }) {
  const initial = [{ description: concept, amount: "120", vat_rate: "21" }];
  const [items, setItems] = useState(initial);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-sm text-zinc-600">{labels.client}</p><p className="font-semibold">Comunidad Alameda</p></div>
        <button type="button" className="min-h-11 text-sm text-blue-700 hover:underline" onClick={() => setItems(initial)}>{reset}</button>
      </div>
      <InvoiceLines labels={labels} items={items} onChange={setItems} vat={21} />
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue"> & {
  label: string;
  name: string;
  defaultValue?: string | number | null;
}) {
  return (
    <label className={`block min-w-0 ${name === "year" ? "" : "max-[390px]:col-span-2"}`}>
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue ?? ""}
        className="mt-1 min-h-11 w-full rounded-md border border-zinc-300 bg-app-surface px-3 text-sm focus:border-slate-900"
        {...props}
      />
    </label>
  );
}
