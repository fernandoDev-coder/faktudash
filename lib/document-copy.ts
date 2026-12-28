import { notFound, redirect } from "next/navigation";
import { fallbackInvoiceItems } from "@/lib/invoice-items";
import { getProfileForLimits, getPlanLimits } from "@/lib/plan-limits";
import type { createClient } from "@/lib/supabase/server";
import type { DocumentType } from "@/lib/types";

// Only prefill an unsaved draft. The original, its status, number and fiscal records stay untouched.
export async function readDocumentCopy(
  db: Awaited<ReturnType<typeof createClient>>, ownerId: string, type: DocumentType, id?: string,
) {
  if (!id) return null;
  if (!getPlanLimits(await getProfileForLimits(db, ownerId)).duplicateDocuments) redirect("/settings/billing");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: source } = await db.from("invoices").select("*")
    .eq("owner_id", ownerId).eq("document_type", type).eq("id", id).maybeSingle();
  if (!source) notFound();
  const { data: lines, error } = await db.from("invoice_items").select("*")
    .eq("owner_id", ownerId).eq("invoice_id", id).order("sort_order");
  if (error) throw new Error("No se pudieron leer los conceptos.");
  return {
    client: source.community_id,
    notes: source.notes,
    items: lines.length ? lines : fallbackInvoiceItems(source),
  };
}
