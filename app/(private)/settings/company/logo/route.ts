import { createClient, requireUser } from "@/lib/supabase/server";
import { companyLogoKey } from "@/lib/account-files";
import { getPlanLimits, getProfileForLimits } from "@/lib/plan-limits";

const headers = {
  "Cache-Control": "private, no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  const user = await requireUser();
  const client = await createClient();
  const profile = await getProfileForLimits(client, user.id);
  if (!getPlanLimits(profile).companyLogo) return new Response(null, { status: 403, headers });
  const { data } = await client.from("company_settings").select("logo_url").eq("owner_id", user.id).maybeSingle();
  const key = companyLogoKey(user.id, data?.logo_url);
  if (!key) return new Response(null, { status: 404, headers });
  const { data: file } = await client.storage.from("company-logos").download(key);
  if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    return new Response(null, { status: 404, headers });
  }
  return new Response(file, { headers: { ...headers, "Content-Type": file.type } });
}
