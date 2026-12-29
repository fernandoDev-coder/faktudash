import { parseContact } from "@/lib/contact";
import { mailSettings, sendContact } from "@/lib/contact-server";

function failure(status: number) {
  return Response.json({ accepted: false }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const local = host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && !process.env.VERCEL;
  if (!host || origin !== (local ? "http://" : "https://") + host) return failure(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return failure(415);
  if (!request.body) return failure(400);

  let data;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let text = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        return failure(413);
      }
      text += decoder.decode(value, { stream: true });
    }
    data = parseContact(JSON.parse(text + decoder.decode()));
  } catch {
    return failure(400);
  }
  if (!data) return failure(400);
  const config = mailSettings();
  if (!config) return failure(503);
  try {
    return await sendContact(data, config);
  } catch {
    return failure(502);
  }
}
