import type { DocumentType } from "@/lib/types";

export const monthNames = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export function money(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-ES").format(new Date(`${value}T00:00:00`));
}

export function formatLongDate(value: string | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export function currentMonthYear() {
  const now = new Date();
  return {
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
}

export function documentNumber(documentType: DocumentType, year: number, sequence: number) {
  const base = `${String(sequence).padStart(4, "0")}-${year}`;
  return documentType === "budget" ? `P-${base}` : base;
}

export function documentLabel(documentType: DocumentType) {
  return documentType === "budget" ? "Presupuesto" : "Factura";
}

// Match PostgreSQL numeric(…,2) input. Reject silent coercions such as "" or 1e3.
export function parseDecimal(value: unknown, maximum = 1_000_000_000): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(text)) return null;
  const parsed = Number(text);
  return parsed <= maximum ? parsed : null;
}

export function validPeriod(month: number, year: number) {
  return Number.isInteger(month) && month >= 1 && month <= 12
    && Number.isInteger(year) && year >= 2000 && year <= 2200;
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function nullableText(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text.length ? text : null;
}

export function requiredText(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

// Inputs are limited to €1 billion and 100%, so the product stays a safe integer.
export function calculateTotals(amount: number, vatRate: number) {
  const cents = Math.round(amount * 100);
  const basisPoints = Math.round(vatRate * 100);
  const taxCents = Math.round(cents * basisPoints / 10_000);
  return { vatAmount: taxCents / 100, total: (cents + taxCents) / 100 };
}

export function sumMoney(values: number[]) {
  return values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100;
}
