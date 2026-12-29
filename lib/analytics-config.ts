// Server only. This version cannot publish a tax ID, address or registration details.
// A required, pending, missing or unrecognised decision blocks release and measurement.
export function identificationReviewed() {
  return process.env.LEGAL_NIF_REVIEW === "not_required" &&
    process.env.LEGAL_ADDRESS_REVIEW === "not_required";
}

export function approvedOwner() {
  const name = process.env.LEGAL_OWNER_NAME?.trim();
  if (process.env.VERCEL_ENV !== "production" || process.env.APP_ENV !== "production" ||
      process.env.LEGAL_PUBLICATION_APPROVED !== "true" || !name || !identificationReviewed()) return null;
  if (process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim().toLowerCase() !== "legal@faktudash.com" ||
      process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL?.trim().toLowerCase() !== "privacidad@faktudash.com") return null;
  return { name };
}

export function measurementId() {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return id && /^G-[A-Z0-9]{10}$/.test(id) && approvedOwner() ? id : null;
}
