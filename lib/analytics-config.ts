export function measurementId() {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (process.env.VERCEL_ENV !== "production" || process.env.APP_ENV !== "production") return null;
  return id && /^G-[A-Z0-9]{10}$/.test(id) ? id : null;
}
