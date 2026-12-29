import type { createAdminClient } from "./supabase/server";

type Admin = ReturnType<typeof createAdminClient>;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function ownedFile(owner: string, key: string) {
  if (!uuid.test(owner) || !key.startsWith(owner + "/")) return false;
  const name = key.slice(owner.length + 1);
  return /^[\w-]+\.(?:png|jpe?g|webp|pdf)$/i.test(name);
}

// Collect both flat inventories before any destructive step. Never accept a path from the form.
export async function accountFiles(admin: Admin, owner: string) {
  if (!uuid.test(owner)) throw Error("Invalid owner");
  const batches = [];
  for (const bucket of ["company-logos", "expense-documents"]) {
    const storage = admin.storage.from(bucket);
    for (let offset = 0; ; offset += 100) {
      if (offset >= 10000) throw Error("Manual review required");
      const { data, error } = await storage.list(owner, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
      if (error || !data) throw Error("Cannot verify inventory");
      const keys = data.map(item => owner + "/" + item.name);
      if (keys.some(key => !ownedFile(owner, key))) throw Error("Unexpected inventory");
      if (keys.length) batches.push({ storage, keys });
      if (keys.length < 100) break;
    }
  }
  return batches;
}

export async function clearAccountFiles(batches: Awaited<ReturnType<typeof accountFiles>>) {
  for (const { storage, keys } of batches) {
    const { error } = await storage.remove(keys);
    if (error) throw Error("Storage cleanup incomplete");
  }
}

const oldLogoPath = "/storage/v1/object/public/company-logos/";

export function companyLogoKey(owner: string, value?: string | null) {
  if (!value) return null;
  let key = value;
  if (/^https?:/i.test(value)) {
    try {
      const url = new URL(value);
      if (url.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin ||
          !url.pathname.startsWith(oldLogoPath)) return null;
      key = url.pathname.substring(oldLogoPath.length);
    } catch { return null; }
  }
  return ownedFile(owner, key) && !/\.pdf$/i.test(key) ? key : null;
}

export function companyLogoSource(owner: string, value?: string | null) {
  if (companyLogoKey(owner, value)) return "/settings/company/logo";
  if (!value || value.includes(oldLogoPath)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
