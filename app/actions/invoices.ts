"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calculateTotals, documentNumber, nullableText, requiredText, parseDecimal, sumMoney, validDate, validPeriod } from "@/lib/format";
import { assertCanCreateDocuments, assertCanUseMonthlyBulkInvoices } from "@/lib/plan-limits";
import { createClient, requireUser } from "@/lib/supabase/server";
import type { DocumentType, InvoiceStatus } from "@/lib/types";

const allowedStatuses: InvoiceStatus[] = ["draft", "issued", "cancelled", "corrective"];
const allowedDocumentTypes: DocumentType[] = ["invoice", "budget"];

type ParsedLineItem = {
  description: string;
  amount: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  sort_order: number;
};

function parseInvoicePayload(formData: FormData) {
  const documentType = requiredText(formData.get("document_type")) as DocumentType;
  const communityId = requiredText(formData.get("community_id"));
  const invoiceNumber = requiredText(formData.get("invoice_number"));
  const invoiceDate = requiredText(formData.get("invoice_date"));
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));
  const status = parseDocumentStatus(formData.get("status"), documentType);
  const items = parseLineItems(formData);

  if (!communityId || !invoiceNumber || !validDate(invoiceDate) || !validPeriod(month, year)) {
    throw new Error("Faltan campos obligatorios del documento.");
  }

  if (!allowedDocumentTypes.includes(documentType)) {
    throw new Error("Tipo de documento no valido.");
  }

  if (!allowedStatuses.includes(status)) {
    throw new Error("Estado no valido.");
  }

  if (!items.length) {
    throw new Error("Anade al menos un concepto.");
  }

  const amount = sumMoney(items.map((item) => item.amount));
  const vatAmount = sumMoney(items.map((item) => item.vat_amount));
  const total = sumMoney(items.map((item) => item.total));
  const uniqueVatRates = Array.from(new Set(items.map((item) => item.vat_rate)));

  return {
    document_type: documentType,
    community_id: communityId,
    invoice_number: invoiceNumber,
    invoice_date: invoiceDate,
    month,
    year,
    subject: items.map((item) => item.description).join(" | "),
    amount,
    vat_rate: uniqueVatRates.length === 1 ? uniqueVatRates[0] : 0,
    vat_amount: vatAmount,
    total,
    status,
    notes: nullableText(formData.get("notes")),
    updated_at: new Date().toISOString(),
    items,
  };
}

function parseLineItems(formData: FormData): ParsedLineItem[] {
  const raw = requiredText(formData.get("items_json"));

  const rows: unknown = raw ? JSON.parse(raw) : [{
    description: formData.get("subject"), amount: formData.get("amount"), vat_rate: formData.get("vat_rate"),
  }];
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw new Error("Conceptos no válidos.");

  return rows.map((row: unknown, sort_order) => {
    if (!row || typeof row !== "object" || !("description" in row) || typeof row.description !== "string"
      || !("amount" in row) || !("vat_rate" in row)) throw new Error("Concepto no válido.");
    const description = row.description.trim();
    const amount = parseDecimal(row.amount);
    const vat_rate = parseDecimal(row.vat_rate, 100);
    if (!description || description.length > 2000 || amount === null || vat_rate === null) {
      throw new Error("Concepto no válido.");
    }
    const { vatAmount, total } = calculateTotals(amount, vat_rate);
    return { description, amount, vat_rate, vat_amount: vatAmount, total, sort_order };
  });
}

function readDocument(formData: FormData, type: DocumentType, path: string) {
  try {
    const payload = parseInvoicePayload(formData);
    if (payload.document_type !== type) throw new Error("Tipo de documento incoherente.");
    return payload;
  } catch {
    redirect(`${path}?message=${encodeURIComponent("Revisa los datos, los conceptos, los importes y el IVA del documento.")}`);
  }
}

export async function createInvoiceAction(formData: FormData) {
  return createDocumentAction(formData, "invoice");
}

export async function createBudgetAction(formData: FormData) {
  return createDocumentAction(formData, "budget");
}

export async function updateInvoiceAction(formData: FormData) {
  return updateDocumentAction(formData, "invoice");
}

export async function updateBudgetAction(formData: FormData) {
  return updateDocumentAction(formData, "budget");
}

export async function deleteInvoiceAction(formData: FormData) {
  const user = await requireUser();
  const id = requiredText(formData.get("id"));
  const redirectPath = safeDocumentRedirectPath(formData.get("redirect_path"));
  const supabase = await createClient();

  const { data: existingInvoice, error: existingError } = await supabase
    .from("invoices")
    .select("id, document_type, status")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (existingError || !existingInvoice) {
    redirect(`${redirectPath}?message=${encodeURIComponent("Documento no encontrado.")}`);
  }

  if (existingInvoice.document_type === "invoice" && existingInvoice.status !== "draft") {
    redirect(
      `${redirectPath}?message=${encodeURIComponent(
        "Las facturas emitidas no se eliminan. Si una factura emitida contiene un error, debe anularse o rectificarse para mantener la trazabilidad.",
      )}`,
    );
  }

  const { data: deletedInvoice, error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !deletedInvoice) {
    redirect(`${redirectPath}?message=${encodeURIComponent("Documento no encontrado.")}`);
  }

  revalidatePath("/invoices");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  redirect(redirectPath);
}

export async function issueInvoiceAction(formData: FormData) {
  const user = await requireUser();
  const id = requiredText(formData.get("id"));

  try {
    await issueInvoice(id, user.id);
  } catch (error) {
    redirect(`/invoices?message=${encodeURIComponent((error as Error).message)}`);
  }

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  redirect(`/invoices?message=${encodeURIComponent("Factura emitida con registro fiscal interno.")}`);
}

export async function cancelInvoiceAction(formData: FormData) {
  const user = await requireUser();
  const id = requiredText(formData.get("id"));
  const reason = requiredText(formData.get("reason"));

  try {
    await cancelInvoice(id, user.id, reason);
  } catch (error) {
    redirect(`/invoices?message=${encodeURIComponent((error as Error).message)}`);
  }

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  redirect(`/invoices?message=${encodeURIComponent("Factura anulada con registro fiscal interno.")}`);
}

export async function issueInvoice(invoiceId: string, userId: string) {
  const user = await requireUser();

  if (user.id !== userId) {
    throw new Error("Usuario no autorizado.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("issue_invoice", { p_invoice_id: invoiceId });

  if (error || !data) {
    throw new Error(translateFiscalRpcError(error, "emitir"));
  }

  return data;
}

export async function cancelInvoice(invoiceId: string, userId: string, reason: string) {
  const user = await requireUser();

  if (user.id !== userId) {
    throw new Error("Usuario no autorizado.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_invoice", { p_invoice_id: invoiceId, p_reason: reason });

  if (error || !data) {
    throw new Error(translateFiscalRpcError(error, "anular"));
  }

  return data;
}

export async function createMonthlyInvoicesAction(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));
  const confirmDuplicates = formData.get("confirm_duplicates") === "yes";
  const selectedCommunityIds = Array.from(new Set(formData.getAll("include").map(String)));

  if (!validPeriod(month, year) || !selectedCommunityIds.length || selectedCommunityIds.length > 500) {
    redirect("/invoices/create-month?message=Selecciona mes, año y al menos un cliente.");
  }

  const bulkError = await assertCanUseMonthlyBulkInvoices(supabase, user.id);
  if (bulkError) {
    redirect(`/invoices/create-month?message=${encodeURIComponent(bulkError)}`);
  }

  const limitError = await assertCanCreateDocuments(supabase, user.id, selectedCommunityIds.length);
  if (limitError) {
    redirect(`/invoices/create-month?message=${encodeURIComponent(limitError)}`);
  }

  const { data: duplicates, error: duplicateError } = await supabase
    .from("invoices")
    .select("community_id")
    .eq("owner_id", user.id)
    .eq("document_type", "invoice")
    .eq("month", month)
    .eq("year", year)
    .in("community_id", selectedCommunityIds);

  if (duplicateError) {
    redirect(`/invoices/create-month?message=${encodeURIComponent("No se pudo comprobar si hay duplicados.")}`);
  }

  if ((duplicates?.length ?? 0) > 0 && !confirmDuplicates) {
    redirect(
      `/invoices/create-month?month=${month}&year=${year}&message=${encodeURIComponent(
        "Ya existen facturas para algun cliente seleccionado. Confirma los duplicados para continuar.",
      )}`,
    );
  }

  const { count } = await supabase
    .from("invoices")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .eq("year", year)
    .eq("document_type", "invoice");

  const rows = selectedCommunityIds.map((communityId, index) => {
    const amount = parseDecimal(formData.get(`amount_${communityId}`));
    const vatRate = parseDecimal(formData.get(`vat_${communityId}`), 100);
    if (amount === null || vatRate === null) {
      redirect("/invoices/create-month?message=Revisa los importes y el IVA.");
    }
    const totals = calculateTotals(amount, vatRate);
    const subject = requiredText(formData.get(`subject_${communityId}`)) || `Factura ${month}/${year}`;

    return {
      owner_id: user.id,
      community_id: communityId,
      document_type: "invoice" as const,
      invoice_number: documentNumber("invoice", year, (count ?? 0) + index + 1),
      invoice_date: `${year}-${String(month).padStart(2, "0")}-01`,
      month,
      year,
      subject,
      amount,
      vat_rate: vatRate,
      vat_amount: totals.vatAmount,
      total: totals.total,
      status: "draft" as const,
      notes: nullableText(formData.get(`notes_${communityId}`)),
      items: [
        {
          description: subject,
          amount,
          vat_rate: vatRate,
          vat_amount: totals.vatAmount,
          total: totals.total,
          sort_order: 0,
        },
      ],
    };
  });

  const { data: createdInvoices, error } = await supabase.rpc("save_documents", { p_rows: rows });
  if (error || !createdInvoices || createdInvoices.length !== rows.length) {
    redirect("/invoices/create-month?message=No se pudieron guardar los borradores. Revisa los clientes y los importes.");
  }

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  redirect(`/invoices?message=${encodeURIComponent(`Se han creado ${createdInvoices.length} facturas en borrador.`)}`);
}

async function createDocumentAction(formData: FormData, documentType: DocumentType) {
  const user = await requireUser();
  const supabase = await createClient();
  const limitError = await assertCanCreateDocuments(supabase, user.id);

  if (limitError) {
    redirect(`${basePath(documentType)}?message=${encodeURIComponent(limitError)}`);
  }

  const payload = readDocument(formData, documentType, `${basePath(documentType)}/new`);
  const { data, error } = await supabase.rpc("save_documents", { p_rows: [payload] });
  if (error || !data?.[0]) {
    redirect(`${basePath(documentType)}/new?message=No se pudo crear el documento. Revisa los datos del cliente.`);
  }

  revalidateDocumentPaths(documentType);
  redirect(basePath(documentType));
}

async function updateDocumentAction(formData: FormData, documentType: DocumentType) {
  const user = await requireUser();
  const id = requiredText(formData.get("id"));
  const supabase = await createClient();
  const payload = readDocument(formData, documentType, `${basePath(documentType)}/${encodeURIComponent(id)}/edit`);

  const { data: existingDocument, error: existingError } = await supabase
    .from("invoices")
    .select("id, status")
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("document_type", documentType)
    .maybeSingle();

  if (existingError || !existingDocument) {
    redirect(`${basePath(documentType)}/${id}/edit?message=${encodeURIComponent("Documento no encontrado.")}`);
  }

  if (documentType === "invoice" && existingDocument.status !== "draft") {
    redirect(
      `${basePath(documentType)}/${id}/edit?message=${encodeURIComponent(
        "Esta factura ya ha sido emitida y no puede modificarse directamente para preservar la trazabilidad.",
      )}`,
    );
  }

  const { data, error } = await supabase.rpc("save_documents", { p_rows: [payload], p_id: id });
  if (error || data?.[0] !== id) {
    redirect(`${basePath(documentType)}/${encodeURIComponent(id)}/edit?message=No se pudo actualizar el documento.`);
  }

  revalidateDocumentPaths(documentType);
  redirect(basePath(documentType));
}

function basePath(documentType: DocumentType) {
  return documentType === "budget" ? "/budgets" : "/invoices";
}

function safeDocumentRedirectPath(value: FormDataEntryValue | null) {
  const path = requiredText(value);
  return path === "/budgets" ? "/budgets" : "/invoices";
}

function revalidateDocumentPaths(documentType: DocumentType) {
  revalidatePath(basePath(documentType));
  revalidatePath("/dashboard");
}

function parseDocumentStatus(value: FormDataEntryValue | null, documentType: DocumentType): InvoiceStatus {
  const status = requiredText(value) as InvoiceStatus;

  if (!allowedStatuses.includes(status)) {
    throw new Error("Estado no valido.");
  }

  if (documentType === "invoice" && status !== "draft") {
    throw new Error("Las facturas se crean y editan como borrador. Usa Emitir factura para cambiar su estado.");
  }

  if (documentType === "budget" && status !== "draft" && status !== "cancelled") {
    throw new Error("Los presupuestos solo pueden estar en borrador o anulados.");
  }

  return status;
}

function translateFiscalRpcError(error: { code?: string; message?: string } | null, action: "emitir" | "anular") {
  const message = error?.message ?? `No se pudo ${action} la factura.`;

  if (
    error?.code === "PGRST202" ||
    (message.includes("schema cache") && (message.includes("issue_invoice") || message.includes("cancel_invoice")))
  ) {
    return "Falta aplicar la migracion fiscal de Supabase. Ejecuta supabase/migrations/20260603093000_verifactu_architecture_alignment.sql en la base de datos y recarga la cache de esquema antes de emitir o anular facturas.";
  }

  return `No se pudo ${action} la factura. Revisa los datos fiscales y su estado.`;
}
