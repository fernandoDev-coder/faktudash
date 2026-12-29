// Server-side only. Contact channels must be the public role inboxes, never a forwarding destination.
export function approvedOwner() {
  const name = process.env.LEGAL_OWNER_NAME?.trim();
  const type = process.env.LEGAL_OWNER_TYPE?.trim();
  const address = process.env.LEGAL_ADDRESS?.trim();
  const tax = process.env.LEGAL_TAX_ID?.trim();
  const registry = process.env.LEGAL_REGISTRY?.trim();
  if (process.env.VERCEL_ENV !== "production" || process.env.APP_ENV !== "production" ||
      process.env.LEGAL_PUBLICATION_APPROVED !== "true" || !name || !type || !address || !tax ||
      process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim().toLowerCase() !== "legal@faktudash.com" ||
      process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL?.trim().toLowerCase() !== "privacidad@faktudash.com") return null;
  return { name, type, address, tax, registry };
}

export function measurementId() {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return id && /^G-[A-Z0-9]{10}$/.test(id) && approvedOwner() ? id : null;
}
