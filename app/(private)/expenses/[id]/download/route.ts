import { createClient, requireUser } from "@/lib/supabase/server";
import { ownedFile } from "@/lib/account-files";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
const missing = () => new Response(null, { status: 404, headers });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return missing();
  const supabase = await createClient();
  const { data: row } = await supabase.from("expense_documents").select("file_url")
    .eq("owner_id", user.id).eq("id", id).maybeSingle();
  if (!row?.file_url || !ownedFile(user.id, row.file_url)) return missing();
  const { data } = await supabase.storage.from("expense-documents").createSignedUrl(row.file_url, 60, { download: true });
  if (!data?.signedUrl) return missing();
  return new Response(null, { status: 303, headers: { ...headers, Location: data.signedUrl } });
}
